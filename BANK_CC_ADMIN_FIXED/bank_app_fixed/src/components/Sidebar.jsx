// src/components/Sidebar.jsx
import { NavLink, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import { useAuth } from "../context/AuthContext";

const ADMIN_LINKS = [
  { to: "/admin",              label: "Dashboard",     icon: "🏠", end: true },
  { to: "/admin/users",        label: "Customers",     icon: "👥" },
  { to: "/admin/employees",    label: "Employees",     icon: "🧑‍💼" },
  { to: "/admin/transactions", label: "Transactions",  icon: "↔" },
  { to: "/admin/loans",        label: "Loan Requests", icon: "📋" },
  { to: "/admin/branches",     label: "Branches",      icon: "🏢" },
];

const EMPLOYEE_LINKS = [
  { to: "/employee",           label: "Dashboard",     icon: "🏠", end: true },
  { to: "/employee/customers", label: "Customers",     icon: "👥" },
];

const USER_LINKS = [
  { to: "/user",          label: "Dashboard",  icon: "🏠", end: true },
  { to: "/user/transfer", label: "Transfer",   icon: "↔" },
  { to: "/user/history",  label: "History",    icon: "📜" },
  { to: "/user/loans",    label: "Loans",      icon: "🏦" },
  { to: "/user/cards",    label: "Cards",      icon: "💳" },
  { to: "/user/portfolio",label: "Portfolio",  icon: "📊" },
];

export default function Sidebar({ isOpen, onClose }) {
  const { userData } = useAuth();
  const navigate     = useNavigate();
  const role         = userData?.role;

  const links = role === "admin" ? ADMIN_LINKS
              : role === "employee" ? EMPLOYEE_LINKS
              : USER_LINKS;

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/");
  };

  const initial = (userData?.fullName || userData?.email || "U")[0].toUpperCase();
  const roleBadgeClass = role === "admin" ? "drb-admin" : role === "employee" ? "drb-employee" : "drb-customer";
  const roleLabel      = role === "admin" ? "ADMIN"     : role === "employee" ? "EMPLOYEE"     : "CUSTOMER";

  return (
    <aside className={`dash-sidebar ${isOpen ? "open" : "closed"}`}>
      {/* Brand */}
      <div className="ds-brand">
        <div className="ds-logo-box">CC</div>
        <span className="ds-name">CC <span>Bank</span></span>
      </div>

      {/* Role badge */}
      <div className={`ds-role-badge ${roleBadgeClass}`}>{roleLabel}</div>

      {/* User info */}
      <div className="ds-user-info">
        <div className="ds-avatar">{initial}</div>
        <div style={{ minWidth: 0 }}>
          <div className="ds-uname">{userData?.fullName || userData?.email?.split("@")[0] || "User"}</div>
          <div className="ds-uemail">{userData?.email}</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="ds-nav">
        <div className="ds-sec-lbl">Navigation</div>
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) => `ds-nav-link ${isActive ? "active" : ""}`}
            onClick={onClose}
          >
            <span className="ds-nav-icon">{link.icon}</span>
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <button className="ds-logout" onClick={handleLogout}>
        🚪 <span>Sign Out</span>
      </button>
    </aside>
  );
}