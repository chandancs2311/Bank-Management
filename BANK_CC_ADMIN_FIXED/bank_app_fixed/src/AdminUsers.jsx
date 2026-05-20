// src/pages/admin/AdminUsers.jsx
import { useEffect, useState } from "react";
import { collection, getDocs, doc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

export default function AdminUsers() {
  const [users, setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [busy, setBusy]     = useState(null);
  const [search, setSearch] = useState("");

  async function load() {
    try {
      const snap = await getDocs(collection(db, "users"));
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(u => u.role === "customer"));
    } catch (e) {
      console.error(e.message);
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const setStatus = async (uid, status) => {
    setBusy(uid);
    await updateDoc(doc(db, "users", uid), { status });
    setUsers(us => us.map(u => u.id === uid ? { ...u, status } : u));
    setBusy(null);
  };

  const setKyc = async (uid, kycVerified) => {
    await updateDoc(doc(db, "users", uid), { kycVerified });
    setUsers(us => us.map(u => u.id === uid ? { ...u, kycVerified } : u));
  };

  const setLimit = async (uid, val) => {
    await updateDoc(doc(db, "users", uid), { transferLimit: Number(val) });
  };

  const filtered = users
    .filter(u => filter === "all" || u.status === filter)
    .filter(u =>
      search === "" ||
      u.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.accountNumber?.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div className="page-body">
      <div className="page-title">Customer Management</div>
      <div className="page-subtitle">Review, approve and manage customer accounts</div>

      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
        <input
          className="form-input"
          style={{ maxWidth: 280 }}
          placeholder="Search by name, email or account…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="filter-row" style={{ margin: 0 }}>
          {["all", "pending", "approved", "hold", "rejected"].map(f => (
            <button key={f} className={`btn btn-sm ${filter === f ? "btn-primary" : "btn-ghost"}`} onClick={() => setFilter(f)}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="tbl-card">
        <div className="card-header">
          <span className="card-title">Customer Accounts</span>
          <span className="card-badge">{filtered.length} records</span>
        </div>

        {loading ? (
          <div className="loading-wrap"><div className="cc-spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-wrap">
            <div className="empty-icon">👥</div>
            <div className="empty-text">No customers found</div>
          </div>
        ) : (
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Account No.</th>
                  <th>Balance</th>
                  <th>Transfer Limit</th>
                  <th>KYC</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(u => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 600 }}>{u.fullName || "—"}</td>
                    <td className="mono">{u.email}</td>
                    <td className="mono">{u.accountNumber || "—"}</td>
                    <td className="mono cr">₹{(u.balance || 0).toLocaleString("en-IN")}</td>
                    <td>
                      <input
                        type="number"
                        defaultValue={u.transferLimit || 50000}
                        style={{ width: 100, padding: "4px 8px", fontSize: 13, border: "1px solid #e0d4cc", borderRadius: 6 }}
                        onBlur={e => setLimit(u.id, e.target.value)}
                      />
                    </td>
                    <td>
                      <button
                        className={`badge ${u.kycVerified ? "approved" : "pending"}`}
                        style={{ cursor: "pointer", border: "none" }}
                        onClick={() => setKyc(u.id, !u.kycVerified)}
                        title="Click to toggle KYC"
                      >
                        {u.kycVerified ? "Verified" : "Pending"}
                      </button>
                    </td>
                    <td><span className={`badge ${u.status || "pending"}`}>{u.status || "pending"}</span></td>
                    <td>
                      <div className="action-row">
                        {u.status !== "approved"  && <button className="btn btn-green btn-sm" disabled={busy === u.id} onClick={() => setStatus(u.id, "approved")}>Approve</button>}
                        {u.status !== "hold"      && <button className="btn btn-amber btn-sm" disabled={busy === u.id} onClick={() => setStatus(u.id, "hold")}>Hold</button>}
                        {u.status !== "rejected"  && <button className="btn btn-red btn-sm"   disabled={busy === u.id} onClick={() => setStatus(u.id, "rejected")}>Reject</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}