const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

async function postJSON(url, body) {
  const res = await fetch(`${API}${url}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  return res.json();
}

async function getJSON(url) {
  const res = await fetch(`${API}${url}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  return res.json();
}

export async function sendEmail({ template, to, to_name, payload = {}, priority = "normal" }) {
  return postJSON("/api/v1/email/send", { template, to, to_name, payload, priority });
}

export async function getJobStatus(jobId) {
  return getJSON(`/api/v1/email/job/${jobId}`);
}

// admin endpoint - optional: implement in backend if you haven't.
// Returns array of jobs (latest first)
export async function fetchEmailLogs() {
  return getJSON("/api/v1/email/logs");
}
