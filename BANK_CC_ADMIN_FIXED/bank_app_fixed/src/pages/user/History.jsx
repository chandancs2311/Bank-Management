// src/pages/user/History.jsx
import React, { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../../firebase";
import "../../styles/user.css";

export default function History() {
  const { userData } = useOutletContext();
  const [accountNum, setAccountNum] = useState("");
  const [txnList, setTxnList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTransactions = async () => {
      if (!userData?.uid) return;
      try {
        setLoading(true);
        // 1. Get user's account number
        const q = query(collection(db, "accounts"), where("userId", "==", userData.uid));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const accNumber = snap.docs[0].data().accountNumber;
          setAccountNum(accNumber);

          // 2. Fetch transactions matching this account number
          const txSnap = await getDocs(collection(db, "transactions"));
          const allTxns = [];
          txSnap.forEach((doc) => {
            const data = doc.data();
            if (data.fromAccount === accNumber || data.toAccount === accNumber) {
              allTxns.push({ id: doc.id, ...data });
            }
          });

          // Sort by date descending
          allTxns.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
          setTxnList(allTxns);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchTransactions();
  }, [userData]);

  if (loading) {
    return <div className="loading-spinner">Loading account transactions...</div>;
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Account Statements</h1>
        <p className="page-subtitle">Historical log of all processed payments and account activities</p>
      </div>

      <div className="dashboard-panel">
        <h2 className="panel-title">Transaction History</h2>
        {txnList.length === 0 ? (
          <div style={{ color: "var(--text-muted)", padding: 30, textAlign: "center" }}>
            No transaction records found for account <code>{accountNum}</code>.
          </div>
        ) : (
          <div className="txn-list">
            {txnList.map((tx) => {
              const isOutflow = tx.fromAccount === accountNum;
              const isTransfer = tx.type === "transfer";
              
              let title = "Transaction";
              if (tx.type === "deposit") {
                title = "Cash Deposit";
              } else if (tx.type === "withdrawal") {
                title = "Cash Withdrawal";
              } else if (isTransfer) {
                title = isOutflow ? `Transfer to ${tx.toAccount}` : `Transfer from ${tx.fromAccount}`;
              }

              return (
                <div className="txn-item" key={tx.id}>
                  <div className="txn-left">
                    <span className="txn-title">{title}</span>
                    <span className="txn-date">{tx.createdAt ? new Date(tx.createdAt).toLocaleString() : "N/A"}</span>
                    {tx.status === "failure" && (
                      <span className="status-badge status-rejected" style={{ width: "fit-content", marginTop: 4 }}>
                        Failed: {tx.description}
                      </span>
                    )}
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span className={`txn-amount ${isOutflow ? "outflow" : "inflow"}`}>
                      {isOutflow ? "-" : "+"}₹{Number(tx.amount || 0).toLocaleString()}
                    </span>
                    <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: 4 }}>
                      Ref: <code>{tx.transactionId || tx.id}</code>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
