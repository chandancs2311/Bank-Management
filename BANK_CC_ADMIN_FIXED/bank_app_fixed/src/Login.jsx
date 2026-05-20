// src/pages/Login.jsx
import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useNavigate, Link } from "react-router-dom";
import { auth, db } from "./firebase";

export default function Login() {
  const [email, setEmail]     = useState("");
  const [pass, setPass]       = useState("");
  const [showP, setShowP]     = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
  e.preventDefault();
  setError(""); setLoading(true);
  try {
    const cred = await signInWithEmailAndPassword(auth, email, pass);
    const uid = cred.user.uid;
 
    // Check admins collection first
    const adminSnap = await getDoc(doc(db, "admins", uid));
    if (adminSnap.exists()) {
      navigate("/admin");
      setLoading(false);
      return;
    }
 
    // Then check users collection
    const userSnap = await getDoc(doc(db, "users", uid));
    if (userSnap.exists()) {
      const d = userSnap.data();
      if (d.role === "employee") navigate("/employee");
      else                       navigate("/user");
    } else {
      navigate("/user");
    }
  } catch (err) {
    const code = err.code || "";
    if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) {
      setError("Invalid email or password. Please try again.");
    } else if (code.includes("too-many-requests")) {
      setError("Too many attempts. Please wait a moment before trying again.");
    } else {
      setError(err.message.replace("Firebase: ", ""));
    }
  }
  setLoading(false);
};

  return (
    <div className="auth-page">
      {/* LEFT PANEL */}
      <div className="auth-left">
        <div className="auth-left-inner">
          <div className="auth-brand">
            <div className="auth-logo-box">CC</div>
            <span className="auth-brand-name">CC Bank</span>
          </div>
          <h2 className="auth-tagline">Your Trusted<br />Financial Partner</h2>
          <p className="auth-subtext">Secure. Reliable. Always with you.</p>
          <div style={{ marginTop: 32 }}>
            <div className="auth-trust-items">
              {["RBI Regulated & DICGC Insured", "256-bit SSL Bank-grade Encryption", "24×7 Fraud Monitoring System", "20 Lakh+ Satisfied Customers"].map(t => (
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

      {/* RIGHT PANEL */}
      <div className="auth-right">
        <div className="auth-box">
          <h1 className="auth-box-title">Welcome Back</h1>
          <p className="auth-box-subtitle">Sign in to your CC Bank account</p>

          {error && <div className="auth-err">{error}</div>}

          <form className="auth-form" onSubmit={handleLogin}>
            <div className="auth-field">
              <label className="auth-lbl">Email Address</label>
              <div className="auth-inp-wrap">
                <span className="auth-inp-icon">✉</span>
                <input className="auth-inp" type="email" placeholder="name@example.com"
                  value={email} onChange={e => setEmail(e.target.value)} required disabled={loading} />
              </div>
            </div>

            <div className="auth-field">
              <label className="auth-lbl">Password</label>
              <div className="auth-inp-wrap">
                <span className="auth-inp-icon">🔒</span>
                <input className="auth-inp" type={showP ? "text" : "password"} placeholder="Enter your password"
                  value={pass} onChange={e => setPass(e.target.value)} required disabled={loading} />
                <button type="button" className="auth-eye-btn" onClick={() => setShowP(!showP)} tabIndex={-1}>
                  {showP ? "🙈" : "👁"}
                </button>
              </div>
            </div>

            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? <span className="auth-spinner" /> : "Sign In to Account"}
            </button>
          </form>

          <div className="auth-footer-link">
            Don't have an account?{" "}
            <Link to="/register" className="auth-link">Open Free Account</Link>
          </div>
          <div className="auth-footer-link" style={{ marginTop: 8 }}>
            <Link to="/" className="auth-link">← Back to Home</Link>
          </div>
        </div>
      </div>
    </div>
  );
}