// src/pages/user/UserHistory.jsx
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  collection, query, where, orderBy, getDocs, limit,
} from "firebase/firestore";
import { db } from "../../firebase";

const TYPE_COLORS = {
  NEFT: { bg: "#dbeafe", color: "#1d4ed8" },
  IMPS: { bg: "#dcfce7", color: "#15803d" },
  RTGS: { bg: "#fef3c7", color: "#92400e" },
};

export default function UserHistory() {
  const { user, userData } = useAuth();
  const [txns, setTxns]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState("all"); // all | sent | received

  useEffect(() => {
    if (!user || !userData) return;
    loadHistory();
  }, [user, userData]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const accNum = userData?.accountNumber;

      // Fetch sent transactions
      const sentQ = query(
        collection(db, "transactions"),
        where("fromAccount", "==", accNum),
        orderBy("createdAt", "desc"),
        limit(100)
      );

      // Fetch received transactions (intra-bank only — inter-bank credits come from SharedHub)
      const recvQ = query(
        collection(db, "transactions"),
        where("toAccount", "==", accNum),
        orderBy("createdAt", "desc"),
        limit(100)
      );

      const [sentSnap, recvSnap] = await Promise.all([
        getDocs(sentQ),
        getDocs(recvQ),
      ]);

      const sent = sentSnap.docs.map(d => ({
        id: d.id, ...d.data(), direction: "sent",
      }));
      const recv = recvSnap.docs.map(d => ({
        id: d.id, ...d.data(), direction: "received",
      }));

      // Merge & de-dup (same txn appears in both if intra)
      const seen = new Set();
      const all = [...sent, ...recv]
        .filter(t => {
          if (seen.has(t.id + t.direction)) return false;
          seen.add(t.id + t.direction);
          return true;
        })
        .sort((a, b) => {
          const ta = a.createdAt?.toDate?.() || new Date(a.createdAt || 0);
          const tb = b.createdAt?.toDate?.() || new Date(b.createdAt || 0);
          return tb - ta;
        });

      setTxns(all);
    } catch (e) {
      console.error("History load error:", e);
    }
    setLoading(false);
  };

  const filtered = txns.filter(t =>
    filter === "all"      ? true :
    filter === "sent"     ? t.direction === "sent" :
    filter === "received" ? t.direction === "received" : true
  );

  const formatDate = (ts) => {
    if (!ts) return "—";
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleString("en-IN", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  };

  return (
    <div className="page-body">
      <div className="page-title">Transaction History</div>
      <div className="page-subtitle">All intra-bank and inter-bank transfers</div>

      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {[["all","All"], ["sent","Sent"], ["received","Received"]].map(([k, l]) => (
          <button
            key={k}
            className={`btn btn-sm ${filter === k ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setFilter(k)}
          >{l}</button>
        ))}
        <button className="btn btn-sm btn-ghost" style={{ marginLeft: "auto" }} onClick={loadHistory}>
          ↻ Refresh
        </button>
      </div>

      <div className="tbl-card">
        <div className="card-header">
          <span className="card-title">Transactions</span>
          <span className="card-badge">{filtered.length} records</span>
        </div>

        {loading ? (
          <div className="loading-wrap"><div className="cc-spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-wrap">
            <div className="empty-icon">📭</div>
            <div className="empty-text">No transactions yet</div>
          </div>
        ) : (
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Type</th>
                  <th>To / From</th>
                  <th>Bank</th>
                  <th>Remark</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => {
                  const isSent = t.direction === "sent";
                  const tColors = TYPE_COLORS[t.type] || { bg: "#f3f4f6", color: "#374151" };
                  return (
                    <tr key={t.id + t.direction}>
                      <td style={{ fontSize: 12, color: "#7a5a4a" }}>{formatDate(t.createdAt)}</td>
                      <td>
                        <span style={{
                          background: tColors.bg, color: tColors.color,
                          padding: "2px 10px", borderRadius: 99, fontSize: 11, fontWeight: 700,
                        }}>
                          {t.type || "TRANSFER"}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>
                          {isSent ? (t.toName || t.toAccount) : (t.fromName || t.fromAccount)}
                        </div>
                        <div className="mono" style={{ fontSize: 11, color: "#9ca3af" }}>
                          {isSent ? t.toAccount : t.fromAccount}
                        </div>
                      </td>
                      <td>
                        <span style={{
                          fontSize: 11, fontWeight: 600,
                          color: t.transferType === "inter" ? "#1d4ed8" : "#15803d",
                        }}>
                          {isSent ? (t.toBankName || "CC Bank") : "CC Bank"}
                          {t.transferType === "inter" && (
                            <span style={{ marginLeft: 4, opacity: 0.7 }}>(Inter)</span>
                          )}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: "#7a5a4a", maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis" }}>
                        {t.remark || "—"}
                      </td>
                      <td style={{
                        fontWeight: 800, fontSize: 15,
                        color: isSent ? "#dc2626" : "#16a34a",
                      }}>
                        {isSent ? "−" : "+"} ₹{Number(t.amount || 0).toLocaleString("en-IN")}
                      </td>
                      <td>
                        <span className={`badge ${t.status === "success" ? "approved" : t.status || "pending"}`}>
                          {t.status || "pending"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}