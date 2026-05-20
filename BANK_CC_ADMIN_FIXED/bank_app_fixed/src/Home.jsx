// src/Home.jsx
import { useNavigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import "./Hero.css";
import "./styles/theme.css";

const FEATURES = [
  { icon: "🏦", title: "Zero-Balance Savings", desc: "Open a fully digital savings account with no minimum balance requirement and instant KYC." },
  { icon: "⚡", title: "Instant Transfers", desc: "Send money via NEFT, IMPS or RTGS in seconds to any bank account across India." },
  { icon: "💳", title: "Premium Credit Cards", desc: "Apply for Visa Gold, Platinum or Signature cards with cashback, rewards and travel perks." },
  { icon: "🏠", title: "Home & Car Loans", desc: "Competitive interest rates starting from 7.8% p.a. with flexible EMI tenures." },
  { icon: "🔒", title: "256-bit Encryption", desc: "Bank-grade security with multi-factor authentication and real-time fraud monitoring." },
  { icon: "📊", title: "Live Portfolio", desc: "Track every transaction, EMI schedule and credit limit in one smart dashboard." },
];

const RATES = [
  { type: "Savings A/C", val: "6.5%", label: "Interest p.a." },
  { type: "Home Loan",   val: "7.8%", label: "Starting rate p.a." },
  { type: "Car Loan",    val: "9.2%", label: "Starting rate p.a." },
  { type: "FD (1 Year)", val: "7.0%", label: "Interest p.a." },
  { type: "Personal",    val: "11.5%", label: "Starting rate p.a." },
];

export default function Home() {
  const navigate  = useNavigate();
  const { user, userData } = useAuth();

  const goToDash = () => {
    if (!user) { navigate("/login"); return; }
    if (userData?.role === "admin")    navigate("/admin");
    else if (userData?.role === "employee") navigate("/employee");
    else navigate("/user");
  };

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}>

      {/* ── HERO ─────────────────────────────────────────────── */}
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-content">
            <div className="hero-badge">
              <span className="hero-badge-dot" />
              Trusted by 20 Lakh+ Customers
            </div>

            <h1>
              Banking That Puts <span className="highlight">Your Future</span> First
            </h1>

            <p>
              Open savings accounts, apply for loans, transfer funds instantly
              and manage your entire financial portfolio — all in one secure,
              RBI-regulated digital platform.
            </p>

            <div className="hero-buttons">
              <button className="open-btn" onClick={() => navigate("/register")}>
                Open Free Account
              </button>
              <button className="learn-btn" onClick={goToDash}>
                {user ? "Go to Dashboard" : "Sign In"}
              </button>
            </div>

            <div className="hero-trust">
              <div className="trust-item">
                <span className="trust-value">₹2L Cr+</span>
                <span className="trust-label">Assets Under Management</span>
              </div>
              <div className="trust-divider" />
              <div className="trust-item">
                <span className="trust-value">99.9%</span>
                <span className="trust-label">System Uptime</span>
              </div>
              <div className="trust-divider" />
              <div className="trust-item">
                <span className="trust-value">256-bit</span>
                <span className="trust-label">SSL Encryption</span>
              </div>
              <div className="trust-divider" />
              <div className="trust-item">
                <span className="trust-value">24×7</span>
                <span className="trust-label">Customer Support</span>
              </div>
            </div>
          </div>

          {/* Floating card */}
          <div className="hero-card-preview">
            <p className="card-preview-label">CC Bank — Credit Card</p>
            <div className="card-visual">
              <div className="card-visual-chip" />
              <div className="card-visual-logo">CC Bank</div>
              <div className="card-visual-number">•••• •••• •••• 4291</div>
            </div>
            <ul className="card-feature-list">
              <li><span className="feature-dot" /> Instant NEFT / IMPS / RTGS</li>
              <li><span className="feature-dot" /> Zero-balance savings account</li>
              <li><span className="feature-dot" /> Low-interest home &amp; car loans</li>
              <li><span className="feature-dot" /> 24×7 secure banking portal</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ── FEATURES ─────────────────────────────────────────── */}
      <section className="features-section">
        <div className="section-header">
          <div className="section-tag">Why CC Bank</div>
          <h2>Everything You Need in One Place</h2>
        </div>
        <div className="features-grid">
          {FEATURES.map(f => (
            <div className="feat-card" key={f.title}>
              <div className="feat-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── INTEREST RATES ───────────────────────────────────── */}
      <section className="rates-section">
        <div className="section-header">
          <div className="section-tag rates-tag">Interest Rates</div>
          <h2>Competitive Rates, Transparent Terms</h2>
        </div>
        <div className="rates-grid">
          {RATES.map(r => (
            <div className="rate-card" key={r.type}>
              <div className="rate-type">{r.type}</div>
              <div className="rate-val">{r.val}</div>
              <div className="rate-label">{r.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────── */}
      <section className="cta-strip">
        <div>
          <h2>Start Banking Smarter Today</h2>
          <p>Join 20 lakh+ customers who trust CC Bank with their finances.</p>
        </div>
        <button className="open-btn cta-btn" onClick={() => navigate("/register")}>
          Open Your Account →
        </button>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────── */}
      <footer className="pub-footer">
        <div className="footer-logo">CC <span>Bank</span></div>
        <div>© 2024 CC Bank Ltd. All rights reserved. | RBI Regulated</div>
        <div>DICGC Insured | ISO 27001 Certified</div>
      </footer>
    </div>
  );
}
