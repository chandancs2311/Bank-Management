// src/pages/admin/Transactions.jsx
import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase";
import "../../styles/admin.css";
import "../../styles/dashboard.css";

export default function AdminTransactions() {
  const [txns,    setTxns]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState("all"); // all | success | failure | intrabank | interbank

  useEffect(() => {
    async function load() {
      try {
        const snap = await getDocs(collection(db, "transactions"));
        const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        // Sort newest first — handle both Firestore Timestamp and ISO string
        all.sort((a, b) => {
          const ta = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : new Date(a.createdAt || 0).getTime();
          const tb = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : new Date(b.createdAt || 0).getTime();
          return tb - ta;
        });
        setTxns(all);
      } catch (e) { console.error(e); }
      setLoading(false);
    }
    load();
  }, []);

  const filtered = txns.filter(t => {
    if (filter === "all")       return true;
    if (filter === "success")   return t.status === "success";
    if (filter === "failure")   return t.status === "failure";
    if (filter === "intrabank") return t.transferType === "intrabank";
    if (filter === "interbank") return t.transferType === "interbank";
    return true;
  });

  const formatDate = (val) => {
    if (!val) return "—";
    const d = val?.toDate ? val.toDate() : new Date(val);
    return d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="page-body">
      <div className="page-title">Transaction Ledger</div>
      <div className="page-subtitle">All bank transactions — intra and interbank</div>

      <div className="tbl-card">
        <div className="card-header" style={{ flexWrap: "wrap", gap: 8 }}>
          <span className="card-title">All Transactions</span>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {["all", "success", "failure", "intrabank", "interbank"].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                style={{
                  padding: "3px 10px", borderRadius: 6, border: "1px solid var(--border-color)",
                  background: filter === f ? "var(--accent)" : "transparent",
                  color: filter === f ? "#fff" : "var(--text-light)",
                  cursor: "pointer", fontSize: "0.78rem", textTransform: "capitalize"
                }}
              >
                {f === "all" ? `All (${txns.length})` : f}
              </button>
            ))}
          </div>
          <span className="card-badge">{filtered.length} records</span>
        </div>

        {loading ? (
          <div className="loading-wrap"><div className="cc-spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-wrap">
            <div className="empty-icon">⇄</div>
            <div className="empty-text">No transactions found</div>
          </div>
        ) : (
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Ref ID</th>
                  <th>From Account</th>
                  <th>To Account</th>
                  <th>IFSC</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Description</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id}>
                    <td className="mono" style={{ fontSize: "0.8rem" }}>{formatDate(t.createdAt)}</td>
                    <td className="mono" style={{ fontSize: "0.75rem" }}>{t.transactionId || t.id.slice(0, 10)}</td>
                    <td className="mono">{t.fromAccount || "—"}</td>
                    <td className="mono">{t.toAccount   || "—"}</td>
                    <td className="mono" style={{ fontSize: "0.8rem" }}>{t.ifsc || "—"}</td>
                    <td>
                      <span style={{
                        fontSize: "0.75rem", padding: "2px 8px", borderRadius: 99,
                        background: t.transferType === "interbank" ? "rgba(168,85,247,0.15)" : "rgba(59,130,246,0.15)",
                        color: t.transferType === "interbank" ? "#a855f7" : "#3b82f6",
                      }}>
                        {t.transferType || t.type || "transfer"}
                      </span>
                    </td>
                    <td className="mono" style={{ color: t.status === "failure" ? "#ef4444" : "#22c55e", fontWeight: 600 }}>
                      ₹{(t.amount || 0).toLocaleString()}
                    </td>
                    <td style={{ fontSize: "0.85rem", maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {t.description || "—"}
                    </td>
                    <td>
                      <span className={`badge ${t.status || "success"}`}>{t.status || "success"}</span>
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
