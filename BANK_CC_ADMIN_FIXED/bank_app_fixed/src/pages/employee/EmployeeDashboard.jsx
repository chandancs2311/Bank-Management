// src/pages/employee/EmployeeDashboard.jsx
import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../../firebase";
import "../../styles/dashboard.css";
import "../../styles/admin.css";
import { useAuth } from "../../context/AuthContext";

export default function EmployeeDashboard() {
  const { userData } = useAuth();
  const [stats, setStats] = useState({ customers: 0, pending: 0, approved: 0, hold: 0 });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const snap = await getDocs(collection(db, "users"));
        const customers = snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .filter(u => u.role === "customer");
        setStats({
          customers: customers.length,
          pending:   customers.filter(u => u.status === "pending").length,
          approved:  customers.filter(u => u.status === "approved").length,
          hold:      customers.filter(u => u.status === "hold").length,
        });
        setRecent(customers.slice(0, 5));
      } catch (e) {
        console.error("Employee dashboard load error:", e.message);
      }
      setLoading(false);
    }
    load();
  }, []);

  const STAT_CARDS = [
    { label: "Total Customers", val: stats.customers, icon: "👥", color: "blue"   },
    { label: "Pending",         val: stats.pending,   icon: "⏳", color: "gold"   },
    { label: "Active",          val: stats.approved,  icon: "✅", color: "green"  },
    { label: "On Hold",         val: stats.hold,      icon: "🔒", color: "orange" },
  ];

  return (
    <div className="page-body">
      <div className="page-title">Employee Dashboard</div>
      <div className="page-subtitle">Welcome back, {userData?.fullName || "Employee"}</div>

      {loading ? (
        <div className="loading-wrap"><div className="cc-spinner" /></div>
      ) : (
        <>
          <div className="stats-grid">
            {STAT_CARDS.map(c => (
              <div className={`stat-card ${c.color}`} key={c.label}>
                <div className="stat-icon">{c.icon}</div>
                <div className="stat-val">{c.val}</div>
                <div className="stat-label">{c.label}</div>
              </div>
            ))}
          </div>

          <div className="tbl-card">
            <div className="card-header">
              <span className="card-title">Recent Customer Registrations</span>
              <span className="card-badge">{recent.length} accounts</span>
            </div>
            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Account No.</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map(u => (
                    <tr key={u.id}>
                      <td>{u.fullName || "—"}</td>
                      <td className="mono">{u.email}</td>
                      <td className="mono">{u.accountNumber || "—"}</td>
                      <td><span className={`badge ${u.status || "pending"}`}>{u.status || "pending"}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
