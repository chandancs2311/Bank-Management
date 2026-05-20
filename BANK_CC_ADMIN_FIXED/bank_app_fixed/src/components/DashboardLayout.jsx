// src/components/DashboardLayout.jsx
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Sidebar from "./Sidebar";
import DashTopbar from "./DashTopbar";

export default function DashboardLayout({ role }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { userData } = useAuth();

  return (
    <div className="dash-root">
      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="dash-main">
        <DashTopbar onToggle={() => setSidebarOpen(o => !o)} />
        <Outlet context={{ role, userData, status: userData?.status || "pending" }} />
      </div>
    </div>
  );
}