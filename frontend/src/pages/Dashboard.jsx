import React from "react";
import SendTestEmail from "../ui/SendTestEmail";

export default function Dashboard() {
  return (
    <div>
      <h2>Dashboard</h2>
      <p>Proof-of-concept: email module integration</p>
      <SendTestEmail />
    </div>
  );
}
