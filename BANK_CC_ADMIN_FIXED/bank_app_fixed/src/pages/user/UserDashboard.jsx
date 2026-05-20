// src/pages/user/UserDashboard.jsx
import React, { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../../firebase";
import "../../styles/user.css";

export default function UserDashboard() {
  const { status, userData } = useOutletContext();
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAccountDetails = async () => {
      if (!userData?.uid) return;
      try {
        setLoading(true);
        const q = query(collection(db, "accounts"), where("userId", "==", userData.uid));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const docData = snap.docs[0].data();
          setAccount({ id: snap.docs[0].id, ...docData });
        }
      } catch (err) {
        console.error("Error fetching account details", err);
      } finally {
        setLoading(false);
      }
    };
    fetchAccountDetails();
  }, [userData]);

  if (loading) {
    return <div className="loading-spinner">Loading account overview...</div>;
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Welcome back, {userData?.fullName || "Valued Customer"}</h1>
        <p className="page-subtitle">Personal Portfolio Dashboard</p>
      </div>

      {status === "pending" && (
        <div className="pending-banner">
          <div style={{ fontSize: "1.5rem" }}>⏳</div>
          <div>
            <h3 className="pending-banner-title">Account Activation Pending</h3>
            <p className="pending-banner-desc">
              Your registration is currently under review by our branch administrators. Full banking operations
              (money transfers, loan applications, and credit cards) will remain locked until your details are approved.
            </p>
          </div>
        </div>
      )}

      {status === "hold" && (
        <div className="pending-banner" style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.2)", color: "#f87171" }}>
          <div style={{ fontSize: "1.5rem" }}>⚠️</div>
          <div>
            <h3 className="pending-banner-title" style={{ color: "#f87171" }}>Account Under Administrative Hold</h3>
            <p className="pending-banner-desc" style={{ color: "#94a3b8" }}>
              Transactions on your account have been temporarily suspended. Please visit your local branch or contact
              customer support at support@ccbank.com for assistance.
            </p>
          </div>
        </div>
      )}

      {/* Account Details Panel */}
      <div className="dashboard-panel">
        <h2 className="panel-title">Primary Savings Account Details</h2>
        {account ? (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 30 }}>
              <div>
                <span className="stat-label">Available Balance</span>
                <div className="stat-value" style={{ fontSize: "2.5rem", marginTop: 8 }}>
                  ₹{Number(account.balance || 0).toLocaleString()}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <span className="user-badge badge-customer" style={{ padding: "6px 16px", fontSize: "0.85rem" }}>
                  {account.status || "pending"}
                </span>
              </div>
            </div>

            <div className="account-details-grid">
              <div className="detail-item">
                <div className="detail-label">Account Number</div>
                <div className="detail-value">
                  <code>{account.accountNumber}</code>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">IFSC Code</div>
                <div className="detail-value">
                  <code>{account.ifsc}</code>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Branch Office</div>
                <div className="detail-value">{account.branch}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Daily Transfer Limit</div>
                <div className="detail-value">₹{Number(account.transferLimit || 25000).toLocaleString()}</div>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ padding: 20, textAlign: "center", color: "var(--text-light)" }}>
            No associated checking or savings account was found.
          </div>
        )}
      </div>
    </div>
  );
}
