// src/pages/user/Loans.jsx
import React, { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { collection, query, where, getDocs, addDoc } from "firebase/firestore";
import { db } from "../../firebase";
import "../../styles/user.css";

const LOAN_TYPES = [
  { type: "Home Loan", rate: 8.5 },
  { type: "Car Loan", rate: 9.2 },
  { type: "Personal Loan", rate: 11.5 },
  { type: "Education Loan", rate: 7.8 },
];

export default function Loans() {
  const { status, userData } = useOutletContext();
  const [loanList, setLoanList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [loanType, setLoanType] = useState("Home Loan");
  const [amount, setAmount] = useState("");
  const [months, setMonths] = useState("36");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchLoans = async () => {
    if (!userData?.uid) return;
    try {
      setLoading(true);
      const q = query(collection(db, "loans"), where("userId", "==", userData.uid));
      const snap = await getDocs(q);
      const list = [];
      snap.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() });
      });
      setLoanList(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLoans();
  }, [userData]);

  const getRate = () => {
    const found = LOAN_TYPES.find((l) => l.type === loanType);
    return found ? found.rate : 8.5;
  };

  // EMI Calculator
  const calculateEMI = (p, r, n) => {
    if (!p || isNaN(p) || p <= 0) return 0;
    // Flat Rate formula: Total = P + (P * (r/100) * (n/12))
    const principal = Number(p);
    const yearlyRate = Number(r) / 100;
    const durationYears = Number(n) / 12;
    const totalInterest = principal * yearlyRate * durationYears;
    const totalPayable = principal + totalInterest;
    return Math.round(totalPayable / Number(n));
  };

  const handleApply = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);

    if (!amount || isNaN(amount) || Number(amount) <= 0) {
      setError("Please enter a valid loan amount.");
      setSubmitting(false);
      return;
    }

    try {
      const selectedRate = getRate();
      const newLoan = {
        loanId: "LOAN" + Date.now().toString().slice(-5),
        userId: userData.uid,
        loanType,
        amount: Number(amount),
        interestRate: selectedRate,
        durationMonths: Number(months),
        status: "pending",
        approvedBy: "",
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, "loans"), newLoan);
      setSuccess("Loan application submitted successfully!");
      setAmount("");
      fetchLoans();
    } catch (err) {
      console.error(err);
      setError("Failed to apply for loan.");
    } finally {
      setSubmitting(false);
    }
  };

  if (status !== "active") {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">CC Bank Loan Center</h1>
        </div>
        <div className="dashboard-panel" style={{ textAlign: "center", padding: "40px 20px" }}>
          <div style={{ fontSize: "2rem", marginBottom: 16 }}>🔒</div>
          <h3>Services Locked</h3>
          <p style={{ color: "var(--text-light)", maxWidth: 500, margin: "0 auto" }}>
            Loan application services are currently locked. Your account status is <strong>{status}</strong>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Personal Credit & Loans</h1>
        <p className="page-subtitle">Apply for low-interest financing and track current applications</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32, alignItems: "start" }}>
        {/* Application Form */}
        <div className="dashboard-panel" style={{ margin: 0 }}>
          <h2 className="panel-title">Apply for a Loan</h2>
          <form onSubmit={handleApply}>
            <div className="form-group">
              <label className="form-label">Select Loan Type</label>
              <select
                className="form-select"
                value={loanType}
                onChange={(e) => setLoanType(e.target.value)}
              >
                {LOAN_TYPES.map((l) => (
                  <option key={l.type} value={l.type}>
                    {l.type} (@ {l.rate}% p.a.)
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Principal Amount (₹)</label>
              <input
                className="form-input"
                type="number"
                placeholder="e.g. 100000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={submitting}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Duration (Months)</label>
              <select
                className="form-select"
                value={months}
                onChange={(e) => setMonths(e.target.value)}
              >
                <option value="12">12 Months</option>
                <option value="24">24 Months</option>
                <option value="36">36 Months</option>
                <option value="48">48 Months</option>
                <option value="60">60 Months</option>
              </select>
            </div>

            {/* Live EMI preview */}
            <div style={{ backgroundColor: "#131d31", padding: 16, borderRadius: 8, marginBottom: 20 }}>
              <span style={{ fontSize: "0.85rem", color: "var(--text-light)" }}>Estimated Monthly Instalment (EMI)</span>
              <div style={{ fontSize: "1.5rem", fontWeight: "bold", color: "var(--accent)", marginTop: 6 }}>
                ₹{calculateEMI(amount, getRate(), months).toLocaleString()} / month
              </div>
            </div>

            {error && <div className="error-message">{error}</div>}
            {success && <div style={{ color: "var(--success)", padding: 10, textAlign: "center", marginBottom: 20 }}>{success}</div>}

            <button className="transfer-btn" type="submit" disabled={submitting}>
              {submitting ? "Submitting Application..." : "Apply Loan"}
            </button>
          </form>
        </div>

        {/* Existing Applications list */}
        <div className="dashboard-panel" style={{ margin: 0 }}>
          <h2 className="panel-title">My Loan Applications</h2>
          {loading ? (
            <div style={{ color: "var(--text-light)" }}>Loading loans history...</div>
          ) : loanList.length === 0 ? (
            <div style={{ color: "var(--text-muted)", padding: 20, textAlign: "center" }}>
              No loan applications found on file.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {loanList.map((loan) => {
                const emi = calculateEMI(loan.amount, loan.interestRate, loan.durationMonths);
                return (
                  <div
                    key={loan.id}
                    style={{ backgroundColor: "#131d31", padding: 16, borderRadius: 10, border: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}
                  >
                    <div>
                      <h4 style={{ margin: "0 0 4px 0", color: "white" }}>{loan.loanType}</h4>
                      <div style={{ fontSize: "0.85rem", color: "var(--text-light)" }}>
                        Amount: <strong>₹{loan.amount.toLocaleString()}</strong> @ {loan.interestRate}%<br />
                        Duration: {loan.durationMonths} Months | EMI: ₹{emi.toLocaleString()}/mo
                      </div>
                    </div>
                    <div>
                      <span className={`status-badge status-${loan.status}`}>
                        {loan.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
