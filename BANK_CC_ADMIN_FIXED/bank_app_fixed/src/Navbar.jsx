// src/components/Navbar.jsx
import "./Navbar.css";

function Navbar() {
  return (
    <nav className="navbar">

      <div className="logo">
        <div className="logo-icon">CC</div>
        <h1>CC <span>Bank</span></h1>
      </div>

      <ul className="nav-links">
        <li>Home</li>
        <li>Accounts</li>
        <li>Transactions</li>
        <li>Profile</li>
      </ul>

      <div className="auth-buttons">
        <button className="login-btn">Login</button>
        <button className="register-btn">Register</button>
      </div>

    </nav>
  );
}

export default Navbar;