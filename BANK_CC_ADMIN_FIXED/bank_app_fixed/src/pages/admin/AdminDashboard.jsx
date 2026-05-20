// src/pages/admin/AdminDashboard.jsx
import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase";
import "../../styles/admin.css";
import "../../styles/dashboard.css";

export default function AdminDashboard() {
  const [stats, setStats]   = useState({ total: 0, pending: 0, active: 0, hold: 0 });
  const [recent, setRecent] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        // Load users
        const snap = await getDocs(collection(db, "users"));
        const users = snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .filter(u => u.role === "customer" || u.role === "user");

        // Load accounts for account number display
        const accSnap = await getDocs(collection(db, "accounts"));
        const accList = accSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        setAccounts(accList);

        setStats({
          total:   users.length,
          pending: users.filter(u => !u.status || u.status === "pending").length,
          active:  users.filter(u => u.status === "active").length,
          hold:    users.filter(u => u.status === "hold").length,
        });

        // Sort: pending first, then by createdAt desc
        const sorted = [...users].sort((a, b) => {
          if (a.status === "pending" && b.status !== "pending") return -1;
          if (b.status === "pending" && a.status !== "pending") return 1;
          return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        });
        setRecent(sorted.slice(0, 10));
      } catch (e) {
        console.error("Dashboard load error:", e.message);
      }
      setLoading(false);
    }
    load();
  }, []);

  const getAccountNumber = (uid) => {
    const acc = accounts.find(a => a.userId === uid);
    return acc ? acc.accountNumber : "—";
  };

  const STAT_CARDS = [
    { label: "Total Customers",  val: stats.total,   icon: "👥", color: "red"    },
    { label: "Pending Approval", val: stats.pending,  icon: "⏳", color: "gold"   },
    { label: "Active Accounts",  val: stats.active,   icon: "✅", color: "green"  },
    { label: "On Hold",          val: stats.hold,     icon: "🔒", color: "orange" },
  ];

  return (
    <div className="page-body">
      <div className="page-title">Admin Dashboard</div>
      <div className="page-subtitle">CC Bank management overview</div>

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
              <span className="card-title">Recent Registrations</span>
              <span className="card-badge">{stats.pending} pending approval</span>
            </div>
            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Account No.</th>
                    <th>Status</th>
                    <th>KYC</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.length === 0 ? (
                    <tr><td colSpan="5" style={{ textAlign: "center", padding: 20 }}>No customers registered yet.</td></tr>
                  ) : (
                    recent.map(u => (
                      <tr key={u.id}>
                        <td>{u.fullName || "—"}</td>
                        <td className="mono">{u.email}</td>
                        <td className="mono">{getAccountNumber(u.id)}</td>
                        <td><span className={`badge ${u.status || "pending"}`}>{u.status || "pending"}</span></td>
                        <td><span className={`badge ${u.kycVerified ? "active" : "pending"}`}>{u.kycVerified ? "Verified" : "Pending"}</span></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
