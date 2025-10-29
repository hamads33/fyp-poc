import React, { useEffect, useState } from "react";
import { fetchEmailLogs } from "../api/email";

export default function EmailLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  useEffect(() => {
    let mounted = true;
    fetchEmailLogs().then(data => {
      if (!mounted) return;
      // if backend wraps data, flatten
      const list = data.jobs || data || [];
      setLogs(list);
      setLoading(false);
    }).catch(e => { setErr(e.message); setLoading(false); });
    return () => { mounted = false; };
  }, []);

  if (loading) return <div>Loading logs…</div>;
  if (err) return <div>Error: {err}</div>;

  return (
    <div>
      <h2>Email Logs</h2>
      <table className="logs">
        <thead>
          <tr>
            <th>Job ID</th>
            <th>To</th>
            <th>Template</th>
            <th>Status</th>
            <th>Attempts</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {logs.length === 0 && <tr><td colSpan="6">No logs</td></tr>}
          {logs.map(j => (
            <tr key={j.id}>
              <td style={{ fontFamily: "monospace" }}>{j.id}</td>
              <td>{j.toEmail || j.to}</td>
              <td>{j.templateName || j.template}</td>
              <td>{j.status}</td>
              <td>{j.attempts}</td>
              <td>{new Date(j.createdAt).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
