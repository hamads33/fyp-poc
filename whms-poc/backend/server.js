// server.js - control-plane (POC)
const express = require('express');
const bodyParser = require('body-parser');
const Docker = require('dockerode');
const morgan = require('morgan');
const cors = require('cors');

const app = express();
app.use(morgan('dev'));
app.use(bodyParser.json());
app.use(cors());

// Docker client detection: prefer UNIX socket, fallback to Windows named pipe if env set.
let docker;
if (process.env.DOCKER_NAMED_PIPE === 'true' && process.platform === 'win32') {
  // Windows named pipe (Docker Desktop)
  docker = new Docker({ socketPath: '//./pipe/docker_engine' });
} else {
  // default: unix socket (WSL / Linux)
  docker = new Docker({ socketPath: '/var/run/docker.sock' });
}

// POC stacks: node sample (dynamic server) and react (static served by nginx)
const STACKS = {
  node: { key: 'node', label: 'Node (sample server)', image: 'poc-sample-node:latest', port: 3000 },
  react: { key: 'react', label: 'React (static, nginx)', image: 'poc-sample-react:latest', port: 80 }
};

app.get('/stacks', (req, res) => res.json(Object.values(STACKS)));

app.get('/health', (req, res) => res.json({ ok: true }));

// List managed containers
app.get('/containers', async (req, res) => {
  try {
    const all = await docker.listContainers({ all: true });
    const managed = all
      .filter(c => c.Names.some(n => n.startsWith('/app_')))
      .map(c => ({
        id: c.Id,
        names: c.Names,
        image: c.Image,
        state: c.State,
        status: c.Status,
        ports: c.Ports
      }));
    res.json({ containers: managed });
  } catch (e) { res.status(500).json({ error: String(e) }); }
});

// Deploy endpoint: { name, stack, cpus, memory }
// memory = MB, cpus = fractional cores (0.25, 1, etc.)
app.post('/deploy', async (req, res) => {
  try {
    const { name, stack = 'node', cpus = 0.25, memory = 128 } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });
    if (!STACKS[stack]) return res.status(400).json({ error: 'invalid stack' });

    const netName = `net_${name}`;
    try { await docker.createNetwork({ Name: netName, Driver: 'bridge' }); } catch (_) {}

    const imageTag = STACKS[stack].image;
    // Pull official images if needed (skip for local poc-sample-* images)
    if (!imageTag.startsWith('poc-')) {
      const images = await docker.listImages({ filter: imageTag });
      const needsPull = !images.some(i => i.RepoTags && i.RepoTags.includes(imageTag));
      if (needsPull) {
        await new Promise((resolve, reject) => {
          docker.pull(imageTag, (err, stream) => {
            if (err) return reject(err);
            docker.modem.followProgress(stream, (err) => err ? reject(err) : resolve());
          });
        });
      }
    }

    const memoryBytes = Math.floor(Number(memory) * 1024 * 1024);
    const nanoCpus = Math.floor(Number(cpus) * 1e9);
    const containerName = `app_${name}`;

    try { const ex = docker.getContainer(containerName); await ex.remove({ force: true }); } catch (e) {}

    // Expose stack port on random host port for demo; for production you'd provide host routing
    const targetPort = STACKS[stack].port || 3000;
    const container = await docker.createContainer({
      name: containerName,
      Image: imageTag,
      ExposedPorts: { [`${targetPort}/tcp`]: {} },
      HostConfig: {
        NetworkMode: netName,
        PortBindings: { [`${targetPort}/tcp`]: [{ HostPort: '' }] },
        CpuShares: Math.max(2, Math.round(cpus * 1024)),
        NanoCpus: nanoCpus,
        Memory: memoryBytes,
        CapDrop: ['ALL'],
        CapAdd: ['NET_BIND_SERVICE']
      },
      Env: [`APP_NAME=${name}`]
    });

    await container.start();
    const info = await container.inspect();
    // get host port
    const ports = info.NetworkSettings.Ports || {};
    const binding = ports[`${targetPort}/tcp`];
    const hostPort = binding && binding[0] && binding[0].HostPort ? binding[0].HostPort : null;

    res.json({ ok: true, id: container.id, hostPort });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: String(e) });
  }
});

// Remove container + network
app.post('/remove', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'name required' });
    const c = docker.getContainer(`app_${name}`);
    await c.remove({ force: true });
    try { await docker.getNetwork(`net_${name}`).remove(); } catch (_) {}
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: String(e) }); }
});

// Fetch last logs (stdout/stderr) for a managed container
app.get('/logs/:name', async (req, res) => {
  try {
    const name = req.params.name;
    const container = docker.getContainer(`app_${name}`);
    const logs = await container.logs({ stdout: true, stderr: true, tail: 200 });
    // logs is a Buffer (may have docker multiplexing); convert to string and strip non-printables
    res.json({ logs: logs.toString('utf8') });
  } catch (e) { res.status(500).json({ error: String(e) }); }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Control-plane listening on ${PORT}`));
