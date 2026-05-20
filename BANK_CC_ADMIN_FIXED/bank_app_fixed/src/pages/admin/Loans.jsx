// src/pages/admin/Loans.jsx
import React, { useEffect, useState } from "react";
import { collection, getDocs, doc, updateDoc } from "firebase/firestore";
import { db, auth } from "../../firebase";
import "../../styles/admin.css";

export default function Loans() {
  const [loans, setLoans] = useState([]);
  const [cards, setCards] = useState([]);
  const [users, setUsers] = useState({});
  const [loading, setLoading] = useState(true);

  // Credit Limit Edit Values
  const [assignedLimits, setAssignedLimits] = useState({});

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch Users to map names
      const usersSnap = await getDocs(collection(db, "users"));
      const userMap = {};
      usersSnap.forEach((doc) => {
        userMap[doc.id] = doc.data().fullName || doc.data().email;
      });
      setUsers(userMap);

      // Fetch Loans
      const loansSnap = await getDocs(collection(db, "loans"));
      const loansList = [];
      loansSnap.forEach((doc) => {
        loansList.push({ id: doc.id, ...doc.data() });
      });
      setLoans(loansList);

      // Fetch Credit Cards
      const cardsSnap = await getDocs(collection(db, "cards"));
      const cardsList = [];
      cardsSnap.forEach((doc) => {
        cardsList.push({ id: doc.id, ...doc.data() });
      });
      setCards(cardsList);
    } catch (err) {
      console.error("Error fetching approvals data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleLoanAction = async (loanId, newStatus) => {
    try {
      const loanRef = doc(db, "loans", loanId);
      await updateDoc(loanRef, {
        status: newStatus,
        approvedBy: auth.currentUser?.email || "ADMIN"
      });

      setLoans((prev) =>
        prev.map((l) => (l.id === loanId ? { ...l, status: newStatus, approvedBy: auth.currentUser?.email || "ADMIN" } : l))
      );
      alert(`Loan application ${newStatus}`);
    } catch (err) {
      console.error("Error updating loan", err);
      alert("Failed to update loan status.");
    }
  };

  const handleCardAction = async (cardId, newStatus) => {
    const limit = Number(assignedLimits[cardId] || 50000);
    
    try {
      const cardRef = doc(db, "cards", cardId);
      const updates = {
        status: newStatus,
        approvedBy: auth.currentUser?.email || "ADMIN"
      };
      
      if (newStatus === "approved") {
        updates.creditLimit = limit;
        // Also generate standard 16 digit card number, expiry, cvv
        const cardNumber = Array.from({ length: 4 }, () => Math.floor(1000 + Math.random() * 9000)).join(" ");
        updates.cardNumber = cardNumber;
        updates.expiryDate = "05/31";
        updates.cvv = String(Math.floor(100 + Math.random() * 900));
      }

      await updateDoc(cardRef, updates);

      setCards((prev) =>
        prev.map((c) => (c.id === cardId ? { ...c, ...updates } : c))
      );
      alert(`Credit card application ${newStatus}`);
    } catch (err) {
      console.error("Error updating card status", err);
      alert("Failed to update credit card application.");
    }
  };

  const handleLimitChange = (cardId, val) => {
    setAssignedLimits((prev) => ({
      ...prev,
      [cardId]: val
    }));
  };

  if (loading) {
    return <div className="loading-spinner">Loading Loan & Card approvals...</div>;
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Loan & Card Approvals</h1>
        <p className="page-subtitle">Review credit applications and assign borrowing limits</p>
      </div>

      {/* Loans Table */}
      <div className="dashboard-panel">
        <h2 className="panel-title">Loan Applications</h2>
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Application ID</th>
                <th>Customer</th>
                <th>Loan Type</th>
                <th>Amount Requested</th>
                <th>Interest Rate</th>
                <th>Duration</th>
                <th>Status</th>
                <th>Processed By</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loans.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: "center" }}>No loan applications found.</td>
                </tr>
              ) : (
                loans.map((l) => (
                  <tr key={l.id}>
                    <td><code>{l.loanId || l.id}</code></td>
                    <td><strong>{users[l.userId] || l.userId}</strong></td>
                    <td>{l.loanType}</td>
                    <td>₹{Number(l.amount || 0).toLocaleString()}</td>
                    <td>{l.interestRate}%</td>
                    <td>{l.durationMonths} Months</td>
                    <td>
                      <span className={`status-badge status-${l.status || "pending"}`}>
                        {l.status || "pending"}
                      </span>
                    </td>
                    <td>{l.approvedBy || <span style={{ color: "var(--text-muted)" }}>None</span>}</td>
                    <td>
                      {l.status === "pending" ? (
                        <div className="action-btn-group">
                          <button
                            className="action-btn btn-approve"
                            onClick={() => handleLoanAction(l.id, "approved")}
                          >
                            Approve
                          </button>
                          <button
                            className="action-btn btn-reject"
                            onClick={() => handleLoanAction(l.id, "rejected")}
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>Closed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Credit Cards Table */}
      <div className="dashboard-panel">
        <h2 className="panel-title">Credit Card Applications</h2>
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Application ID</th>
                <th>Customer</th>
                <th>Card Provider / Type</th>
                <th>Status</th>
                <th>Assigned Limit (₹)</th>
                <th>Card Details</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {cards.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: "center" }}>No credit card applications found.</td>
                </tr>
              ) : (
                cards.map((c) => (
                  <tr key={c.id}>
                    <td><code>{c.id}</code></td>
                    <td><strong>{users[c.userId] || c.userId}</strong></td>
                    <td>{c.cardType || "Gold Visa"}</td>
                    <td>
                      <span className={`status-badge status-${c.status || "pending"}`}>
                        {c.status || "pending"}
                      </span>
                    </td>
                    <td>
                      {c.status === "pending" ? (
                        <input
                          className="limit-input"
                          type="number"
                          style={{ width: 120 }}
                          value={assignedLimits[c.id] || "50000"}
                          onChange={(e) => handleLimitChange(c.id, e.target.value)}
                        />
                      ) : (
                        <span>₹{Number(c.creditLimit || 0).toLocaleString()}</span>
                      )}
                    </td>
                    <td>
                      {c.status === "approved" ? (
                        <span style={{ fontSize: "0.85rem" }}>
                          No: <code>{c.cardNumber}</code><br/>
                          CVV: {c.cvv} | Exp: {c.expiryDate}
                        </span>
                      ) : (
                        <span style={{ color: "var(--text-muted)" }}>N/A</span>
                      )}
                    </td>
                    <td>
                      {c.status === "pending" ? (
                        <div className="action-btn-group">
                          <button
                            className="action-btn btn-approve"
                            onClick={() => handleCardAction(c.id, "approved")}
                          >
                            Approve
                          </button>
                          <button
                            className="action-btn btn-reject"
                            onClick={() => handleCardAction(c.id, "rejected")}
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>Closed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
