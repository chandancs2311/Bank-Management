// src/pages/Register.jsx
import { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { useNavigate, Link } from "react-router-dom";
import { auth, db, sharedDb } from "./firebase";

function genAcct() { return "CC" + Math.floor(100000000 + Math.random() * 900000000); }

export default function Register() {
  const [form, setForm] = useState({ fullName:"", email:"", phone:"", password:"", confirm:"" });
  const [showP, setShowP]     = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const navigate = useNavigate();

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) { setError("Passwords do not match."); return; }
    if (form.password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, form.email, form.password);
      const accountNumber = genAcct();

      // ── 1. Write to private db (your bank's own record) ─────────────────
      await setDoc(doc(db, "users", cred.user.uid), {
        uid:           cred.user.uid,
        fullName:      form.fullName,
        email:         form.email,
        phone:         form.phone,
        role:          "customer",
        status:        "pending",
        accountNumber: accountNumber,
        balance:       1000,
        transferLimit: 50000,
        kycVerified:   false,
        createdAt:     serverTimestamp(),
      });

      // ── 2. Register account in SharedHub ────────────────────────────────
      //    This is CRITICAL for inter-bank transfers to work.
      //    Other banks query sharedDb/"accounts" by accountNumber to find recipients.
      await setDoc(doc(sharedDb, "accounts", accountNumber), {
        accountNumber: accountNumber,
        holderName:    form.fullName,
        bankName:      "CC Bank",
        bankCode:      "CCBK",
        // We store balance here too so inter-bank credits can update it
        balance:       1000,
        status:        "pending",  // admin must approve before transfers work
        uid:           cred.user.uid,
        createdAt:     serverTimestamp(),
      });

      navigate("/user");
    } catch (err) {
      const code = err.code || "";
      if (code.includes("email-already-in-use")) setError("This email is already registered.");
      else if (code.includes("weak-password"))   setError("Password is too weak.");
      else setError(err.message.replace("Firebase: ", ""));
    }
    setLoading(false);
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-left-inner">
          <div className="auth-brand">
            <div className="auth-logo-box">CC</div>
            <span className="auth-brand-name">CC Bank</span>
          </div>
          <h2 className="auth-tagline">Open Your Account<br />In Minutes</h2>
          <p className="auth-subtext">Zero paperwork. Instant KYC. Go digital.</p>
          <div style={{ marginTop: 32 }}>
            <div className="auth-trust-items">
              {["No minimum balance required", "Admin-verified secure onboarding", "Loans & credit cards from day one", "Full IMPS / NEFT / RTGS support"].map(t => (
                <div className="auth-trust-item" key={t}>
                  <span className="auth-trust-dot" />
                  <span>{t}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="auth-deco1" />
          <div className="auth-deco2" />
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-box">
          <h1 className="auth-box-title">Create Account</h1>
          <p className="auth-box-subtitle">Join millions of CC Bank customers</p>

          {error && <div className="auth-err">{error}</div>}

          <form className="auth-form" onSubmit={handleRegister}>
            <div className="auth-field">
              <label className="auth-lbl">Full Name</label>
              <div className="auth-inp-wrap">
                <span className="auth-inp-icon">👤</span>
                <input className="auth-inp" placeholder="As per Aadhaar / PAN"
                  value={form.fullName} onChange={set("fullName")} required disabled={loading} />
              </div>
            </div>
            <div className="auth-field">
              <label className="auth-lbl">Email Address</label>
              <div className="auth-inp-wrap">
                <span className="auth-inp-icon">✉</span>
                <input className="auth-inp" type="email" placeholder="name@example.com"
                  value={form.email} onChange={set("email")} required disabled={loading} />
              </div>
            </div>
            <div className="auth-field">
              <label className="auth-lbl">Mobile Number</label>
              <div className="auth-inp-wrap">
                <span className="auth-inp-icon">📱</span>
                <input className="auth-inp" type="tel" placeholder="+91 98765 43210"
                  value={form.phone} onChange={set("phone")} disabled={loading} />
              </div>
            </div>
            <div className="auth-field">
              <label className="auth-lbl">Password</label>
              <div className="auth-inp-wrap">
                <span className="auth-inp-icon">🔒</span>
                <input className="auth-inp" type={showP ? "text" : "password"} placeholder="Min. 6 characters"
                  value={form.password} onChange={set("password")} required disabled={loading} />
                <button type="button" className="auth-eye-btn" onClick={() => setShowP(!showP)} tabIndex={-1}>
                  {showP ? "🙈" : "👁"}
                </button>
              </div>
            </div>
            <div className="auth-field">
              <label className="auth-lbl">Confirm Password</label>
              <div className="auth-inp-wrap">
                <span className="auth-inp-icon">🔒</span>
                <input className="auth-inp" type="password" placeholder="Repeat password"
                  value={form.confirm} onChange={set("confirm")} required disabled={loading} />
              </div>
            </div>

            <p className="auth-disclaimer">
              By registering, you agree to our Terms of Service and Privacy Policy.
              Your account will be activated after admin review.
            </p>

            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? <span className="auth-spinner" /> : "Open My Account →"}
            </button>
          </form>

          <div className="auth-footer-link">
            Already have an account?{" "}
            <Link to="/login" className="auth-link">Sign In</Link>
          </div>
        </div>
      </div>
    </div>
  );
}