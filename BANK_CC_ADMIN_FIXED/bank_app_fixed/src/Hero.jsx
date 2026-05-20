// src/components/Hero.jsx
import "./Hero.css";

function Hero() {
  return (
    <section className="hero">
      <div className="hero-accent-bar" />

      <div className="hero-inner">
        {/* ── Left Content ── */}
        <div className="hero-content">
          <div className="hero-badge">
            <span className="hero-badge-dot" />
            Trusted by 2 Crore+ Customers
          </div>

          <h1>
            Banking That Puts <span className="highlight">Your Future</span> First
          </h1>

          <p>
            Open savings accounts, apply for loans, transfer funds instantly
            and manage your entire financial portfolio — all in one secure place
            with CC Bank.
          </p>

          <div className="hero-buttons">
            <button className="open-btn">Open Account</button>
            <button className="learn-btn">Learn More</button>
          </div>

          <div className="hero-trust">
            <div className="trust-item">
              <span className="trust-value">₹2L Cr+</span>
              <span className="trust-label">Assets Under Management</span>
            </div>
            <div className="trust-divider" />
            <div className="trust-item">
              <span className="trust-value">99.9%</span>
              <span className="trust-label">Uptime Guaranteed</span>
            </div>
            <div className="trust-divider" />
            <div className="trust-item">
              <span className="trust-value">256-bit</span>
              <span className="trust-label">SSL Encryption</span>
            </div>
          </div>
        </div>

        {/* ── Right Floating Card Preview ── */}
        <div className="hero-card-preview">
          <div className="card-preview-label">CC Bank — Credit Card</div>
          <div className="card-visual">
            <div className="card-visual-chip" />
            <div className="card-visual-logo">CC Bank</div>
            <div className="card-visual-number">•••• •••• •••• 4291</div>
          </div>
          <ul className="card-feature-list">
            <li><span className="feature-dot" />Instant NEFT / IMPS / RTGS transfers</li>
            <li><span className="feature-dot" />Zero-balance savings account</li>
            <li><span className="feature-dot" />Low-interest personal &amp; home loans</li>
            <li><span className="feature-dot" />24×7 customer banking portal</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

export default Hero;