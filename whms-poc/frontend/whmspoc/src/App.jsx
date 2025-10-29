import React, { useEffect, useState } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API || 'http://localhost:4000';

export default function App(){
  const [name, setName] = useState(`tenant${Math.floor(Math.random()*9000)+100}`);
  const [stack, setStack] = useState('');
  const [stacks, setStacks] = useState([]);
  const [cpus, setCpus] = useState(0.25);
  const [memory, setMemory] = useState(128);
  const [containers, setContainers] = useState([]);
  const [logs, setLogs] = useState('');
  const [loading, setLoading] = useState(false);

  async function loadStacks(){
    try {
      const res = await axios.get(`${API}/stacks`);
      setStacks(res.data || []);
      if(res.data && res.data.length && !stack) setStack(res.data[0].key);
    } catch (e) {
      console.error(e);
      alert('Failed to load stacks. Is the backend running on http://localhost:4000 ?');
    }
  }

  async function loadContainers(){
    try {
      const res = await axios.get(`${API}/containers`);
      setContainers(res.data.containers || []);
    } catch (e) {
      console.error(e);
    }
  }

  async function deploy(){
    if(!name) return alert('Enter tenant name');
    setLoading(true);
    try {
      const res = await axios.post(`${API}/deploy`, { name, stack, cpus, memory });
      if(res.data && res.data.ok) {
        alert(`Deployed ${name}${res.data.hostPort ? ` — host port: ${res.data.hostPort}` : ''}`);
        await loadContainers();
      } else {
        alert('Deploy failed: ' + JSON.stringify(res.data));
      }
    } catch (e) {
      console.error(e);
      alert('Deploy error: ' + (e.response?.data?.error || e.message));
    } finally { setLoading(false); }
  }

  async function remove(n){
    if(!confirm(`Remove container ${n}?`)) return;
    try {
      await axios.post(`${API}/remove`, { name: n });
      await loadContainers();
    } catch (e) {
      console.error(e);
      alert('Remove error: ' + (e.response?.data?.error || e.message));
    }
  }

  async function viewLogs(n){
    try {
      const res = await axios.get(`${API}/logs/${n}`);
      setLogs(res.data.logs || res.data.error || '');
    } catch (e) {
      console.error(e);
      setLogs(e.response?.data?.error || String(e));
    }
  }

  useEffect(()=> {
    loadStacks();
    loadContainers();
    const t = setInterval(loadContainers, 3000);
    return ()=>clearInterval(t);
  }, []);

  return (
    <div className="container">
      <h1>POC — Select Stack & Deploy</h1>

      <div style={{display:'flex', gap:40}}>
        <div style={{minWidth:340}}>
          <label>Tenant name</label>
          <input value={name} onChange={e=>setName(e.target.value)} />

          <label>Stack</label>
          <select value={stack} onChange={e=>setStack(e.target.value)}>
            {stacks.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>

          <label>CPUs</label>
          <input type="number" step="0.25" value={cpus} onChange={e=>setCpus(Number(e.target.value))} />

          <label>Memory (MB)</label>
          <input type="number" value={memory} onChange={e=>setMemory(Number(e.target.value))} />

          <div style={{marginTop:12}}>
            <button onClick={deploy} disabled={loading}>{loading ? 'Deploying…' : 'Deploy'}</button>
          </div>
        </div>

        <div style={{flex:1}}>
          <h3>Managed containers</h3>
          <table>
            <thead><tr><th>Name(s)</th><th>Image</th><th>Status</th><th>HostPort</th><th>Actions</th></tr></thead>
            <tbody>
              {containers.map(c => {
                const rawName = (c.names && c.names[0]) ? c.names[0].replace('/','') : '';
                const shortName = rawName.replace(/^app_/, '');
                const hostPort = (c.ports && c.ports.length && c.ports[0].PublicPort) ? c.ports[0].PublicPort : '';
                return (
                  <tr key={c.id}>
                    <td>{rawName}</td>
                    <td>{c.image}</td>
                    <td>{c.status}</td>
                    <td>{hostPort ? <a href={`http://localhost:${hostPort}`} target="_blank" rel="noreferrer">{hostPort}</a> : '—'}</td>
                    <td className="actions">
                      <button onClick={()=>viewLogs(shortName)}>Logs</button>
                      <button onClick={()=>remove(shortName)} style={{marginLeft:8}}>Remove</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <h3 style={{marginTop:12}}>Logs</h3>
          <pre>{logs || 'No logs selected'}</pre>
        </div>
      </div>
    </div>
  );
}
