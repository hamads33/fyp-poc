import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import EmailLogs from "./pages/EmailLogs";
import "./index.css";

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <nav className="nav">
          <h1 className="brand">WHMS Dashboard (POC)</h1>
          <div className="links">
            <Link to="/">Dashboard</Link>
            <Link to="/email-logs">Email Logs</Link>
          </div>
        </nav>

        <main className="main">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/email-logs" element={<EmailLogs />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

createRoot(document.getElementById("root")).render(<App />);
