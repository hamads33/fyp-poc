import React, { useState } from "react";
import { sendEmail, getJobStatus } from "../api/email";

export default function SendTestEmail() {
  const [email, setEmail] = useState("");
  const [jobId, setJobId] = useState(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSend() {
    setStatus("");
    setJobId(null);
    if (!email) {
      setStatus("Enter recipient email.");
      return;
    }
    setLoading(true);
    try {
      const resp = await sendEmail({
        template: "invoice.created", // make sure template exists in backend
        to: email,
        to_name: "Demo User",
        payload: { client_name: "Demo User", invoice_id: "INV-POC-001", amount: "$5.00" },
        priority: "high"
      });
      // resp should contain jobId (or jobId property)
      const jid = resp.jobId || resp.id || resp.job; // tolerate different shapes
      setJobId(jid);
      setStatus("Queued — polling status...");
      // poll
      let attempts = 0;
      const interval = setInterval(async () => {
        attempts++;
        try {
          const job = await getJobStatus(jid);
          // backend returns { success: true, job } or job directly
          const j = job.job || job;
          if (j.status === "sent") {
            setStatus("✅ Sent");
            clearInterval(interval);
          } else if (j.status === "failed") {
            setStatus(`❌ Failed: ${j.lastError || "unknown error"}`);
            clearInterval(interval);
          } else {
            setStatus(`⏳ ${j.status} (attempts: ${j.attempts || 0})`);
          }
        } catch (err) {
          // ignore transient errors
          if (attempts > 8) {
            setStatus("No status — try checking logs.");
            clearInterval(interval);
          }
        }
      }, 2000);
    } catch (err) {
      setStatus("Error enqueueing: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h3>Send test email</h3>
      <label>
        Recipient email
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="test@example.com" />
      </label>
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <button onClick={handleSend} disabled={loading}>Send Test Email</button>
        <button onClick={() => { setEmail("test@example.com"); setStatus(""); }}>Fill demo</button>
      </div>
      {jobId && <p><strong>Job ID:</strong> {jobId}</p>}
      {status && <p><strong>Status:</strong> {status}</p>}
    </div>
  );
}
