// src/pages/admin/Users.jsx
import { useEffect, useState } from "react";
import { collection, getDocs, doc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
import Sidebar from "../../components/Sidebar";
import DashNavbar from "../../components/DashNavbar";

export default function AdminUsers() {
  const [users, setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [busy, setBusy]     = useState(null);

  async function load() {
    const snap = await getDocs(collection(db, "users"));
    setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(u => u.role === "customer"));
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const setStatus = async (uid, status) => {
    setBusy(uid);
    await updateDoc(doc(db, "users", uid), { status });
    setUsers(us => us.map(u => u.id === uid ? { ...u, status } : u));
    setBusy(null);
  };

  const setLimit = async (uid, val) => {
    await updateDoc(doc(db, "users", uid), { transferLimit: Number(val) });
  };

  const filtered = filter === "all" ? users : users.filter(u => u.status === filter);

  return (
    <div className="dash-layout">
      <Sidebar />
      <div className="dash-main">
        <DashNavbar title="Customer Management" />
        <div className="page-body">
          <div className="filter-row">
            {["all","pending","approved","hold","rejected"].map(f => (
              <button key={f} className={`btn btn-sm ${filter === f ? "btn-primary" : "btn-ghost"}`} onClick={() => setFilter(f)}>
                {f.charAt(0).toUpperCase()+f.slice(1)}
              </button>
            ))}
          </div>
          <div className="tbl-card">
            <div className="tbl-header">
              <span className="tbl-title">Customer Accounts</span>
              <span className="tbl-badge">{filtered.length} records</span>
            </div>
            {loading ? <div className="loading-wrap"><div className="cc-spinner"/></div>
            : filtered.length === 0 ? <div className="empty-wrap"><div className="empty-icon">👥</div><div className="empty-text">No users found</div></div>
            : (
              <table>
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Account No.</th><th>Balance</th><th>Transfer Limit</th><th>KYC</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {filtered.map(u => (
                    <tr key={u.id}>
                      <td>{u.fullName || "—"}</td>
                      <td className="mono">{u.email}</td>
                      <td className="mono">{u.accountNumber || "—"}</td>
                      <td className="mono cr">₹{(u.balance||0).toLocaleString()}</td>
                      <td>
                        <input type="number" defaultValue={u.transferLimit||50000}
                          style={{width:90,padding:"4px 7px",fontSize:12}}
                          onBlur={e => setLimit(u.id, e.target.value)} />
                      </td>
                      <td><span className={`badge ${u.kycVerified ? "approved" : "pending"}`}>{u.kycVerified ? "Verified" : "Pending"}</span></td>
                      <td><span className={`badge ${u.status}`}>{u.status}</span></td>
                      <td>
                        <div className="action-row">
                          {u.status !== "approved" && <button className="btn btn-green btn-sm" disabled={busy===u.id} onClick={() => setStatus(u.id,"approved")}>Approve</button>}
                          {u.status !== "hold"     && <button className="btn btn-amber btn-sm" disabled={busy===u.id} onClick={() => setStatus(u.id,"hold")}>Hold</button>}
                          {u.status !== "rejected" && <button className="btn btn-red btn-sm"   disabled={busy===u.id} onClick={() => setStatus(u.id,"rejected")}>Reject</button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}