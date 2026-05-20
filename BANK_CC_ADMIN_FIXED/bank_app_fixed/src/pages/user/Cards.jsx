// src/pages/user/Cards.jsx
import React, { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { collection, query, where, getDocs, addDoc } from "firebase/firestore";
import { db } from "../../firebase";
import "../../styles/user.css";

const CARD_TYPES = [
  { type: "Visa Gold", desc: "Access standard cashback benefits, ₹50,000 credit limit." },
  { type: "MasterCard Platinum", desc: "Enjoy luxury dining rewards, global lounge access, ₹1,50,000 credit limit." },
  { type: "Visa Signature", desc: "Premium travel privileges, fuel charge waivers, ₹3,00,000+ credit limit." },
];

export default function Cards() {
  const { status, userData } = useOutletContext();
  const [cardsList, setCardsList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [cardType, setCardType] = useState("Visa Gold");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchCards = async () => {
    if (!userData?.uid) return;
    try {
      setLoading(true);
      const q = query(collection(db, "cards"), where("userId", "==", userData.uid));
      const snap = await getDocs(q);
      const list = [];
      snap.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() });
      });
      setCardsList(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCards();
  }, [userData]);

  const handleApply = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      const newCard = {
        userId: userData.uid,
        cardType,
        status: "pending",
        creditLimit: 0,
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, "cards"), newCard);
      setSuccess("Credit card application submitted successfully!");
      fetchCards();
    } catch (err) {
      console.error(err);
      setError("Failed to apply for card.");
    } finally {
      setSubmitting(false);
    }
  };

  if (status !== "active") {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">CC Bank Cards Center</h1>
        </div>
        <div className="dashboard-panel" style={{ textAlign: "center", padding: "40px 20px" }}>
          <div style={{ fontSize: "2rem", marginBottom: 16 }}>🔒</div>
          <h3>Services Locked</h3>
          <p style={{ color: "var(--text-light)", maxWidth: 500, margin: "0 auto" }}>
            Credit card issuance is disabled. Your account status is <strong>{status}</strong>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Credit Cards</h1>
        <p className="page-subtitle">Apply for card limits, earn cashback, and manage credit lines</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32, alignItems: "start" }}>
        {/* Apply for card */}
        <div className="dashboard-panel" style={{ margin: 0 }}>
          <h2 className="panel-title">Apply for a New Card</h2>
          <form onSubmit={handleApply}>
            <div className="form-group">
              <label className="form-label">Select Card Product</label>
              <select
                className="form-select"
                value={cardType}
                onChange={(e) => setCardType(e.target.value)}
              >
                {CARD_TYPES.map((c) => (
                  <option key={c.type} value={c.type}>
                    {c.type}
                  </option>
                ))}
              </select>
            </div>
            
            <div style={{ backgroundColor: "#131d31", padding: 16, borderRadius: 8, marginBottom: 20 }}>
              <span style={{ fontSize: "0.85rem", color: "var(--text-light)" }}>Product Benefit Summary</span>
              <p style={{ fontSize: "0.9rem", color: "white", margin: "6px 0 0 0" }}>
                {CARD_TYPES.find((c) => c.type === cardType)?.desc}
              </p>
            </div>

            {error && <div className="error-message">{error}</div>}
            {success && <div style={{ color: "var(--success)", padding: 10, textAlign: "center", marginBottom: 20 }}>{success}</div>}

            <button className="transfer-btn" type="submit" disabled={submitting}>
              {submitting ? "Submitting Application..." : "Request Card"}
            </button>
          </form>
        </div>

        {/* Existing cards list */}
        <div className="dashboard-panel" style={{ margin: 0 }}>
          <h2 className="panel-title">My Cards Portfolio</h2>
          {loading ? (
            <div style={{ color: "var(--text-light)" }}>Loading card data...</div>
          ) : cardsList.length === 0 ? (
            <div style={{ color: "var(--text-muted)", padding: 20, textAlign: "center" }}>
              No cards are currently issued to your account.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              {cardsList.map((card) => (
                <div key={card.id}>
                  {card.status === "approved" ? (
                    <div>
                      {/* Premium Visual Card */}
                      <div className="credit-card-preview">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontWeight: "bold", fontSize: "0.9rem" }}>{card.cardType}</span>
                          <span style={{ fontSize: "0.8rem", color: "var(--accent)" }}>NFC Pay</span>
                        </div>
                        <div className="card-chip"></div>
                        <div className="card-number">{card.cardNumber || "4000 1234 5678 9010"}</div>
                        <div className="card-footer">
                          <div>
                            <div className="card-holder">Cardholder</div>
                            <div style={{ fontSize: "0.95rem" }}>{userData?.fullName || "Valued User"}</div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div className="card-holder" style={{ textAlign: "right" }}>Exp / CVV</div>
                            <div style={{ fontSize: "0.95rem" }}>{card.expiryDate} / {card.cvv}</div>
                          </div>
                        </div>
                      </div>
                      <div style={{ paddingLeft: 8, fontSize: "0.9rem", color: "var(--text-light)" }}>
                        Card status: <strong style={{ color: "var(--success)" }}>Active</strong> | Limit: <strong>₹{card.creditLimit.toLocaleString()}</strong>
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{ backgroundColor: "#131d31", padding: 16, borderRadius: 10, border: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}
                    >
                      <div>
                        <h4 style={{ margin: "0 0 4px 0", color: "white" }}>{card.cardType}</h4>
                        <div style={{ fontSize: "0.85rem", color: "var(--text-light)" }}>
                          Application status: <span className={`status-badge status-${card.status}`}>{card.status}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
