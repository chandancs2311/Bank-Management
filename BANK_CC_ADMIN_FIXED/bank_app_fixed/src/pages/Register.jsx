// src/pages/Register.jsx
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import "../styles/login.css";

export default function Register() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [aadhaar, setAadhaar] = useState("");
  const [pan, setPan] = useState("");
  const [address, setAddress] = useState("");
  const [initialDeposit, setInitialDeposit] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!fullName || !email || !password || !phone || !aadhaar || !pan || !address || !initialDeposit) {
      setError("Please fill in all fields.");
      setLoading(false);
      return;
    }

    const depositNum = Number(initialDeposit);
    if (isNaN(depositNum) || depositNum < 1000) {
      setError("Initial deposit must be a number and at least ₹1,000.");
      setLoading(false);
      return;
    }

    try {
      // 1. Create auth user
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const uid = userCredential.user.uid;

      // 2. Save user information
      await setDoc(doc(db, "users", uid), {
        uid: uid,
        fullName,
        email,
        phone,
        aadhaar,
        pan,
        address,
        role: "customer",
        status: "pending",
        initialDeposit: depositNum,
        createdAt: new Date().toISOString()
      });

      // 3. Create a pending bank account
      const accNum = "ACC" + Math.floor(10000 + Math.random() * 90000);
      await setDoc(doc(db, "accounts", accNum), {
        accountNumber: accNum,
        userId: uid,
        bankName: "CC Bank",
        ifsc: "CCBK0001",
        branch: "Chennai Main Branch",
        accountType: "savings",
        balance: depositNum,
        transferLimit: 25000,
        status: "pending",
        createdAt: new Date().toISOString()
      });

      // 4. Create default documents object
      await setDoc(doc(db, "documents", "DOC_" + uid), {
        userId: uid,
        aadhaarUrl: "https://dummyurl.com/aadhaar.pdf",
        panUrl: "https://dummyurl.com/pan.pdf",
        photoUrl: "https://dummyurl.com/photo.jpg",
        status: "uploaded",
        createdAt: new Date().toISOString()
      });

      alert("Registration successful! Your account is pending administrator approval.");
      navigate("/");
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to create account. Please check inputs.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container" style={{ minHeight: "120vh" }}>
      <div className="login-card" style={{ maxWidth: "600px", marginTop: "40px", marginBottom: "40px" }}>
        <h1 className="login-title">🏛️ CLIENT PORTAL</h1>
        <p className="login-subtitle">Register a New Savings Account</p>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleRegister}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                className="form-input"
                placeholder="Ramesh Kumar"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                className="form-input"
                type="email"
                placeholder="ramesh@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                className="form-input"
                type="password"
                placeholder="Min 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Mobile Number</label>
              <input
                className="form-input"
                placeholder="e.g. 9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Aadhaar Card Number</label>
              <input
                className="form-input"
                placeholder="12 digit number"
                value={aadhaar}
                onChange={(e) => setAadhaar(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label className="form-label">PAN Card Number</label>
              <input
                className="form-input"
                placeholder="10 digit alphanumeric"
                value={pan}
                onChange={(e) => setPan(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="form-group" style={{ gridColumn: "span 2" }}>
              <label className="form-label">Initial Opening Deposit (₹)</label>
              <input
                className="form-input"
                type="number"
                placeholder="Minimum ₹1,000"
                value={initialDeposit}
                onChange={(e) => setInitialDeposit(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="form-group" style={{ gridColumn: "span 2" }}>
              <label className="form-label">Residential Address</label>
              <input
                className="form-input"
                placeholder="House no, Street Name, City, PIN"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>

          <button className="login-btn" type="submit" disabled={loading}>
            {loading ? "Registering account..." : "Submit Registration"}
          </button>
        </form>

        <p className="auth-redirect">
          Already registered? <Link to="/">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
