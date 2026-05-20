// src/Admin.jsx  — Full Admin Dashboard with user approval
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import {
  collection, getDocs, doc, updateDoc, query, orderBy
} from "firebase/firestore";
import { auth, db } from "./firebase";
import "./styles/admin.css";
import "./styles/dashboard.css";

export default function Admin() {
  const navigate = useNavigate();

  const [customers,  setCustomers]  = useState([]);
  const [accounts,   setAccounts]   = useState([]);
  const [stats,      setStats]      = useState({ total: 0, pending: 0, active: 0, hold: 0, rejected: 0 });
  const [loading,    setLoading]    = useState(true);
  const [filter,     setFilter]     = useState("pending"); // default to pending so admin sees what needs action
  const [search,     setSearch]     = useState("");
  const [actioningId, setActioningId] = useState(null);
  const [toast,      setToast]      = useState(null); // { msg, type }

  // ── Load data ─────────────────────────────────────────────────────────────
  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersSnap, accSnap] = await Promise.all([
        getDocs(collection(db, "users")),
        getDocs(collection(db, "accounts")),
      ]);

      const accList = accSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setAccounts(accList);

      const customerList = usersSnap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(u => u.role === "customer" || u.role === "user");

      // Sort: pending first, then newest
      customerList.sort((a, b) => {
        const aPending = !a.status || a.status === "pending";
        const bPending = !b.status || b.status === "pending";
        if (aPending && !bPending) return -1;
        if (!aPending && bPending) return 1;
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });

      setCustomers(customerList);
      setStats({
        total:    customerList.length,
        pending:  customerList.filter(u => !u.status || u.status === "pending").length,
        active:   customerList.filter(u => u.status === "active").length,
        hold:     customerList.filter(u => u.status === "hold").length,
        rejected: customerList.filter(u => u.status === "rejected").length,
      });
    } catch (err) {
      console.error("Admin fetch error:", err);
      showToast("Failed to load data: " + err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ── Toast helper ──────────────────────────────────────────────────────────
  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Approve / Hold / Reject ───────────────────────────────────────────────
  const handleUpdateStatus = async (userId, newStatus) => {
    setActioningId(userId);
    try {
      // Update users doc
      await updateDoc(doc(db, "users", userId), { status: newStatus });

      // Update all matching account docs
      const userAccounts = accounts.filter(a => a.userId === userId);
      await Promise.all(
        userAccounts.map(acc => updateDoc(doc(db, "accounts", acc.id), { status: newStatus }))
      );

      // Update local state instantly
      setCustomers(prev =>
        prev.map(c => c.id === userId ? { ...c, status: newStatus } : c)
      );
      setAccounts(prev =>
        prev.map(a => a.userId === userId ? { ...a, status: newStatus } : a)
      );
      setStats(prev => {
        const customer = customers.find(c => c.id === userId);
        const oldStatus = customer?.status || "pending";
        return {
          ...prev,
          [oldStatus === "pending" || !oldStatus ? "pending" : oldStatus]:
            Math.max(0, prev[oldStatus === "pending" || !oldStatus ? "pending" : oldStatus] - 1),
          [newStatus]: (prev[newStatus] || 0) + 1,
        };
      });

      const labels = { active: "Approved ✓", hold: "Put on Hold", rejected: "Rejected" };
      showToast(`Customer ${labels[newStatus] || newStatus} successfully.`, "success");
    } catch (err) {
      console.error("Status update error:", err);
      showToast("Failed to update: " + err.message, "error");
    } finally {
      setActioningId(null);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/login");
  };

  // ── Helpers ───────────────────────────────────────────────────────────────
  const getAccount = (userId) => accounts.find(a => a.userId === userId);

  const filteredCustomers = customers.filter(c => {
    const statusMatch =
      filter === "all"      ? true :
      filter === "pending"  ? (!c.status || c.status === "pending") :
      c.status === filter;

    const searchLower = search.toLowerCase();
    const searchMatch = !search ||
      (c.fullName  || "").toLowerCase().includes(searchLower) ||
      (c.email     || "").toLowerCase().includes(searchLower) ||
      (c.aadhaar   || "").includes(search) ||
      (c.pan       || "").toLowerCase().includes(searchLower);

    return statusMatch && searchMatch;
  });

  const STAT_CARDS = [
    { label: "Total Customers",  val: stats.total,    icon: "👥", color: "red"    },
    { label: "Pending Approval", val: stats.pending,  icon: "⏳", color: "gold"   },
    { label: "Active Accounts",  val: stats.active,   icon: "✅", color: "green"  },
    { label: "On Hold",          val: stats.hold,     icon: "🔒", color: "orange" },
    { label: "Rejected",         val: stats.rejected, icon: "❌", color: "blue"   },
  ];

  const FILTERS = [
    { key: "all",      label: `All (${stats.total})`           },
    { key: "pending",  label: `⏳ Pending (${stats.pending})`  },
    { key: "active",   label: `✅ Active (${stats.active})`    },
    { key: "hold",     label: `🔒 Hold (${stats.hold})`        },
    { key: "rejected", label: `❌ Rejected (${stats.rejected})` },
  ];

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", background: "#faf7f5", fontFamily: "DM Sans, sans-serif" }}>

      {/* ── Toast ─────────────────────────────────────────────────────────── */}
      {toast && (
        <div style={{
          position: "fixed", top: 20, right: 20, zIndex: 9999,
          background: toast.type === "error" ? "#fee2e2" : "#dcfce7",
          color: toast.type === "error" ? "#dc2626" : "#15803d",
          border: `1px solid ${toast.type === "error" ? "#fca5a5" : "#86efac"}`,
          borderRadius: 10, padding: "12px 20px", fontWeight: 600,
          boxShadow: "0 4px 20px rgba(0,0,0,0.12)", fontSize: "0.9rem",
          animation: "fadeIn 0.2s ease",
        }}>
          {toast.msg}
        </div>
      )}

      {/* ── Top bar ───────────────────────────────────────────────────────── */}
      <div style={{
        background: "#1a0505", color: "#fff", padding: "0 32px",
        height: 60, display: "flex", alignItems: "center", justifyContent: "space-between",
        boxShadow: "0 2px 12px rgba(0,0,0,0.2)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 36, height: 36, background: "linear-gradient(135deg,#f5a623,#c8a04a)",
            borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
            fontWeight: 900, color: "#1a0505", fontSize: 14,
          }}>CC</div>
          <span style={{ fontWeight: 700, fontSize: "1.1rem", letterSpacing: 0.5 }}>
            CC Bank <span style={{ color: "#f5a623", fontSize: "0.8rem", marginLeft: 6 }}>ADMIN PANEL</span>
          </span>
        </div>
        <button
          onClick={handleLogout}
          style={{
            background: "#c8190f", color: "#fff", border: "none",
            borderRadius: 8, padding: "8px 20px", fontWeight: 700,
            cursor: "pointer", fontSize: "0.85rem",
          }}
        >Sign Out</button>
      </div>

      {/* ── Page body ─────────────────────────────────────────────────────── */}
      <div style={{ maxWidth: 1300, margin: "0 auto", padding: "32px 24px" }}>

        <div style={{ marginBottom: 28 }}>
          <h1 style={{ margin: 0, fontSize: "1.8rem", fontWeight: 800, color: "#1a0505" }}>
            Admin Dashboard
          </h1>
          <p style={{ margin: "4px 0 0", color: "#7a5a4a" }}>
            Approve customer registrations and manage CC Bank operations
          </p>
        </div>

        {/* ── Stats ───────────────────────────────────────────────────────── */}
        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: 60 }}>
            <div className="cc-spinner" />
          </div>
        ) : (
          <>
            <div className="stats-grid" style={{ marginBottom: 32 }}>
              {STAT_CARDS.map(c => (
                <div className={`stat-card ${c.color}`} key={c.label}>
                  <div className="stat-icon">{c.icon}</div>
                  <div className="stat-val">{c.val}</div>
                  <div className="stat-label">{c.label}</div>
                </div>
              ))}
            </div>

            {/* ── Customer Approval Table ────────────────────────────────── */}
            <div className="tbl-card">
              <div className="card-header" style={{ flexDirection: "column", alignItems: "flex-start", gap: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "center" }}>
                  <span className="card-title">Customer Registrations</span>
                  {stats.pending > 0 && (
                    <span style={{
                      background: "#f59e0b", color: "#000",
                      padding: "3px 12px", borderRadius: 99,
                      fontSize: "0.78rem", fontWeight: 800,
                    }}>
                      {stats.pending} Need Approval
                    </span>
                  )}
                </div>

                {/* Filter tabs + Search */}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", width: "100%", alignItems: "center" }}>
                  {FILTERS.map(f => (
                    <button
                      key={f.key}
                      onClick={() => setFilter(f.key)}
                      style={{
                        padding: "5px 14px", borderRadius: 20, border: "1px solid #e5d5ce",
                        background: filter === f.key ? "#c8190f" : "#fff",
                        color: filter === f.key ? "#fff" : "#7a5a4a",
                        cursor: "pointer", fontSize: "0.8rem", fontWeight: 600,
                        transition: "all 0.15s",
                      }}
                    >{f.label}</button>
                  ))}
                  <input
                    placeholder="🔍 Search name, email, PAN, Aadhaar..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    style={{
                      marginLeft: "auto", padding: "6px 14px", borderRadius: 20,
                      border: "1px solid #e5d5ce", fontSize: "0.85rem",
                      outline: "none", width: 260, background: "#fff",
                    }}
                  />
                </div>
              </div>

              {/* Table */}
              <div className="tbl-wrap">
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
                  <thead>
                    <tr style={{ background: "rgba(200,25,15,0.05)" }}>
                      {["Customer Name","Email","Phone","Aadhaar / PAN","Account No.","Balance","Status","Actions"].map(h => (
                        <th key={h} style={{
                          padding: "13px 16px", textAlign: "left", fontWeight: 700,
                          fontSize: "0.75rem", letterSpacing: 0.5, textTransform: "uppercase",
                          color: "#c8190f", borderBottom: "2px solid #fde8e5",
                        }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCustomers.length === 0 ? (
                      <tr>
                        <td colSpan="8" style={{ textAlign: "center", padding: 40, color: "#9ca3af" }}>
                          {search ? `No results for "${search}"` : `No customers with status "${filter}"`}
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map(c => {
                        const acc = getAccount(c.id);
                        const isPending = !c.status || c.status === "pending";
                        const isActioning = actioningId === c.id;

                        return (
                          <tr
                            key={c.id}
                            style={{
                              borderBottom: "1px solid #fde8e5",
                              background: isPending ? "rgba(245,158,11,0.03)" : "transparent",
                              transition: "background 0.15s",
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = "#fdf8f7"}
                            onMouseLeave={e => e.currentTarget.style.background = isPending ? "rgba(245,158,11,0.03)" : "transparent"}
                          >
                            <td style={{ padding: "14px 16px" }}>
                              <div style={{ fontWeight: 700, color: "#1a0505" }}>{c.fullName || "N/A"}</div>
                              <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginTop: 2 }}>
                                {c.createdAt ? new Date(c.createdAt).toLocaleDateString("en-IN") : "—"}
                              </div>
                            </td>
                            <td style={{ padding: "14px 16px", color: "#5a3a2a", fontSize: "0.88rem" }}>
                              {c.email}
                            </td>
                            <td style={{ padding: "14px 16px", color: "#5a3a2a" }}>
                              {c.phone || "—"}
                            </td>
                            <td style={{ padding: "14px 16px" }}>
                              <div style={{ fontSize: "0.82rem", color: "#5a3a2a" }}>
                                <span style={{ color: "#9ca3af" }}>AD:</span> {c.aadhaar || "Not provided"}
                              </div>
                              <div style={{ fontSize: "0.82rem", color: "#5a3a2a", marginTop: 2 }}>
                                <span style={{ color: "#9ca3af" }}>PAN:</span> {c.pan || "Not provided"}
                              </div>
                            </td>
                            <td style={{ padding: "14px 16px" }}>
                              <code style={{
                                background: "#fdf3f2", padding: "3px 8px",
                                borderRadius: 6, fontSize: "0.82rem", color: "#c8190f",
                                fontFamily: "monospace",
                              }}>
                                {acc ? acc.accountNumber : "No Account"}
                              </code>
                            </td>
                            <td style={{ padding: "14px 16px", fontWeight: 600, color: "#1a0505" }}>
                              {acc ? `₹${Number(acc.balance || 0).toLocaleString()}` : "—"}
                            </td>
                            <td style={{ padding: "14px 16px" }}>
                              <span className={`status-badge status-${c.status || "pending"}`}>
                                {c.status || "pending"}
                              </span>
                            </td>
                            <td style={{ padding: "14px 16px" }}>
                              {isActioning ? (
                                <span style={{ color: "#9ca3af", fontSize: "0.85rem" }}>Updating...</span>
                              ) : (
                                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                  {c.status !== "active" && (
                                    <button
                                      className="action-btn btn-approve"
                                      onClick={() => handleUpdateStatus(c.id, "active")}
                                      title="Approve this customer"
                                    >✓ Approve</button>
                                  )}
                                  {c.status !== "hold" && (
                                    <button
                                      onClick={() => handleUpdateStatus(c.id, "hold")}
                                      style={{
                                        padding: "6px 12px", borderRadius: 6, fontSize: "0.82rem",
                                        fontWeight: 700, cursor: "pointer", border: "1.5px solid #fbbf24",
                                        background: "#fffbeb", color: "#92400e",
                                      }}
                                    >⏸ Hold</button>
                                  )}
                                  {c.status !== "rejected" && (
                                    <button
                                      className="action-btn btn-reject"
                                      onClick={() => handleUpdateStatus(c.id, "rejected")}
                                    >✗ Reject</button>
                                  )}
                                  {(c.status === "hold" || c.status === "rejected") && (
                                    <button
                                      className="action-btn btn-approve"
                                      onClick={() => handleUpdateStatus(c.id, "active")}
                                    >↩ Reactivate</button>
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{
                padding: "12px 20px", borderTop: "1px solid #fde8e5",
                fontSize: "0.8rem", color: "#9ca3af", display: "flex", justifyContent: "space-between"
              }}>
                <span>Showing {filteredCustomers.length} of {customers.length} customers</span>
                <button
                  onClick={fetchData}
                  style={{ background: "none", border: "none", color: "#c8190f", cursor: "pointer", fontWeight: 600, fontSize: "0.8rem" }}
                >↻ Refresh</button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
