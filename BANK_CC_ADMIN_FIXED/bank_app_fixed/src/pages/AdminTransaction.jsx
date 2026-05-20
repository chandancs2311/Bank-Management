// src/pages/admin/AdminTransactions.jsx
import { useEffect, useState } from "react";
import { collection, getDocs, orderBy, query, limit } from "firebase/firestore";
import { db } from "../firebase";
import "../styles/admin.css";

export default function AdminTransactions() {
  const [txns, setTxns]     = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        // Admin reads all transactions - ensure Firestore rules allow admin
        const snap = await getDocs(query(collection(db, "transactions"), limit(100)));
        setTxns(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (e) {
        console.error("Transactions load:", e.message);
      }
      setLoading(false);
    }
    load();
  }, []);

  const fmt = (ts) => {
    if (!ts) return "—";
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="page-body">
      <div className="page-title">Transactions</div>
      <div className="page-subtitle">All bank transactions overview</div>

      <div className="tbl-card">
        <div className="card-header">
          <span className="card-title">Transaction Ledger</span>
          <span className="card-badge">{txns.length} records</span>
        </div>

        {loading ? (
          <div className="loading-wrap"><div className="cc-spinner" /></div>
        ) : txns.length === 0 ? (
          <div className="empty-wrap">
            <div className="empty-icon">↔</div>
            <div className="empty-text">No transactions yet</div>
          </div>
        ) : (
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>From Account</th>
                  <th>To Account</th>
                  <th>Amount</th>
                  <th>Type</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {txns.map(t => (
                  <tr key={t.id}>
                    <td className="mono" style={{ fontSize: 12 }}>{fmt(t.createdAt)}</td>
                    <td className="mono">{t.fromAccountNumber || t.fromAccountUserId?.slice(0, 8) || "—"}</td>
                    <td className="mono">{t.toAccountNumber || t.toAccountUserId?.slice(0, 8) || "—"}</td>
                    <td className="mono cr">₹{(t.amount || 0).toLocaleString("en-IN")}</td>
                    <td><span className="badge approved">{t.type || "transfer"}</span></td>
                    <td style={{ color: "var(--text-muted)", fontSize: 13 }}>{t.note || "—"}</td>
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