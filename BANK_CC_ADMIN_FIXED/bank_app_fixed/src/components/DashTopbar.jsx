// src/components/DashTopbar.jsx
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const TITLES = {
  "/admin":              "Dashboard",
  "/admin/users":        "Customer Management",
  "/admin/employees":    "Employee Management",
  "/admin/transactions": "Transactions",
  "/admin/loans":        "Loan Requests",
  "/admin/branches":     "Branch Management",
  "/employee":           "Dashboard",
  "/employee/customers": "Customer Accounts",
  "/user":               "My Dashboard",
  "/user/transfer":      "Fund Transfer",
  "/user/history":       "Transaction History",
  "/user/loans":         "My Loans",
  "/user/cards":         "My Cards",
  "/user/portfolio":     "My Portfolio",
};

export default function DashTopbar({ onToggle }) {
  const { userData } = useAuth();
  const location = useLocation();
  const title = TITLES[location.pathname] || "CC Bank";
  const role  = userData?.role || "customer";
  const badgeClass = role === "admin" ? "tb-admin" : role === "employee" ? "tb-employee" : "tb-customer";
  const badgeLabel = role === "admin" ? "Admin Panel" : role === "employee" ? "Employee" : "Customer";
  const name  = userData?.fullName?.split(" ")[0] || "User";

  return (
    <div className="dash-topbar">
      <div className="topbar-left">
        <button className="topbar-menu-btn" onClick={onToggle} aria-label="Toggle Sidebar">
          ☰
        </button>
        <div className="topbar-title">{title}</div>
      </div>

      <div className="topbar-right">
        <div className="topbar-greeting">
          Welcome, <strong>{name}</strong>
        </div>
        <div className={`topbar-badge ${badgeClass}`}>{badgeLabel}</div>
      </div>
    </div>
  );
}