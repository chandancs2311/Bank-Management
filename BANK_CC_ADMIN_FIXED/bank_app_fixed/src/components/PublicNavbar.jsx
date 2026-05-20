// src/components/PublicNavbar.jsx
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";

export default function PublicNavbar() {
  const navigate = useNavigate();
  const { user, userData } = useAuth();

  const goDash = () => {
    if (!user) { navigate("/login"); return; }
    if (userData?.role === "admin")    navigate("/admin");
    else if (userData?.role === "employee") navigate("/employee");
    else navigate("/user");
  };

  const doLogout = async () => {
    await signOut(auth);
    navigate("/");
  };

  return (
    <nav className="pub-navbar">
      <div className="pub-logo" onClick={() => navigate("/")}>
        <div className="pub-logo-box">CC</div>
        <span className="pub-logo-text">CC <span>Bank</span></span>
      </div>

      <ul className="pub-nav-links">
        <li><button onClick={() => navigate("/")}>Home</button></li>
        <li><button onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}>Services</button></li>
        <li><button onClick={() => document.getElementById("rates")?.scrollIntoView({ behavior: "smooth" })}>Rates</button></li>
        <li><button onClick={() => document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" })}>Contact</button></li>
      </ul>

      <div className="pub-nav-auth">
        {user ? (
          <>
            <button className="pub-btn-login" onClick={goDash}>My Dashboard</button>
            <button className="pub-btn-register" onClick={doLogout}>Sign Out</button>
          </>
        ) : (
          <>
            <button className="pub-btn-login" onClick={() => navigate("/login")}>Sign In</button>
            <button className="pub-btn-register" onClick={() => navigate("/register")}>Open Account</button>
          </>
        )}
      </div>
    </nav>
  );
}