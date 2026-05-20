// src/pages/user/Transfer.jsx
import React, { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import {
  collection, query, where, getDocs, getDoc,
  doc, runTransaction, addDoc
} from "firebase/firestore";
import { db, sharedDb } from "../../firebase";
import "../../styles/user.css";

// Detect if an account number belongs to CC Bank or an external bank
const CC_BANK_IFSC_PREFIX = "CCBK";

export default function Transfer() {
  const { status, userData } = useOutletContext();
  const [senderAccount, setSenderAccount]     = useState(null);
  const [loadingAccount, setLoadingAccount]   = useState(true);

  const [toAccount,     setToAccount]     = useState("");
  const [toIfsc,        setToIfsc]        = useState("");
  const [amount,        setAmount]        = useState("");
  const [description,   setDescription]   = useState("");
  const [transferMode,  setTransferMode]  = useState("intra"); // intra | inter

  const [error,      setError]      = useState("");
  const [success,    setSuccess]    = useState("");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const fetchSenderAccount = async () => {
      if (!userData?.uid) return;
      try {
        const q = query(collection(db, "accounts"), where("userId", "==", userData.uid));
        const snap = await getDocs(q);
        if (!snap.empty) {
          setSenderAccount({ id: snap.docs[0].id, ...snap.docs[0].data() });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingAccount(false);
      }
    };
    fetchSenderAccount();
  }, [userData]);

  // Auto-set IFSC for intra-bank
  useEffect(() => {
    if (transferMode === "intra") {
      setToIfsc("CCBK0001");
    } else {
      setToIfsc("");
    }
  }, [transferMode]);

  // Find account document in CC Bank's Firestore by account number
  const findInternalAccount = async (accountNumber) => {
    const normalized = accountNumber.trim().toUpperCase();
    // Query by accountNumber field
    const q = query(collection(db, "accounts"), where("accountNumber", "==", normalized));
    const snap = await getDocs(q);
    if (!snap.empty) return { docId: snap.docs[0].id, data: snap.docs[0].data() };
    // Fallback: try document ID = account number
    const directRef = doc(db, "accounts", normalized);
    const directSnap = await getDoc(directRef);
    if (directSnap.exists()) return { docId: directSnap.id, data: directSnap.data() };
    return null;
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setProcessing(true);

    const ifscVal = toIfsc.trim().toUpperCase();
    const accVal  = toAccount.trim().toUpperCase();

    if (!accVal || !ifscVal || !amount) {
      setError("Please fill in recipient account number, IFSC code, and amount.");
      setProcessing(false);
      return;
    }

    const transferAmount = Number(amount);
    if (isNaN(transferAmount) || transferAmount <= 0) {
      setError("Amount must be a positive number.");
      setProcessing(false);
      return;
    }

    if (!senderAccount) {
      setError("Your banking account was not found.");
      setProcessing(false);
      return;
    }

    if (senderAccount.accountNumber.toUpperCase() === accVal) {
      setError("You cannot transfer money to your own account.");
      setProcessing(false);
      return;
    }

    const isIntraBank = ifscVal.startsWith(CC_BANK_IFSC_PREFIX);
    const txId = "TXN" + Date.now().toString().slice(-8) + Math.floor(10 + Math.random() * 90);

    try {
      if (isIntraBank) {
        // ── INTRABANK TRANSFER ──────────────────────────────────────────────
        const recipientInfo = await findInternalAccount(accVal);
        if (!recipientInfo) {
          throw new Error(`Recipient account "${accVal}" not found in CC Bank.`);
        }
        if (recipientInfo.data.ifsc !== ifscVal) {
          throw new Error(`IFSC mismatch. Expected "${recipientInfo.data.ifsc}" for this account.`);
        }

        const senderRef    = doc(db, "accounts", senderAccount.id);
        const recipientRef = doc(db, "accounts", recipientInfo.docId);

        await runTransaction(db, async (transaction) => {
          const sSnap = await transaction.get(senderRef);
          const rSnap = await transaction.get(recipientRef);

          if (!sSnap.exists()) throw new Error("Sender account not found.");
          if (!rSnap.exists()) throw new Error("Recipient account not found.");

          const sData = sSnap.data();
          const rData = rSnap.data();

          if (sData.status !== "active")
            throw new Error("Your account is not active. Please contact the bank.");
          if (rData.status !== "active")
            throw new Error("Recipient account is not active or suspended.");
          if (sData.balance < transferAmount)
            throw new Error(`Insufficient funds. Available balance: ₹${sData.balance.toLocaleString()}`);
          if (transferAmount > (sData.transferLimit || 25000))
            throw new Error(`Amount exceeds your daily transfer limit of ₹${(sData.transferLimit || 25000).toLocaleString()}.`);

          transaction.update(senderRef,    { balance: sData.balance - transferAmount });
          transaction.update(recipientRef, { balance: rData.balance + transferAmount });
        });

        // Log transaction
        await addDoc(collection(db, "transactions"), {
          transactionId: txId,
          fromAccount:   senderAccount.accountNumber,
          toAccount:     accVal,
          fromUserId:    userData.uid,
          amount:        transferAmount,
          type:          "transfer",
          transferType:  "intrabank",
          ifsc:          ifscVal,
          status:        "success",
          description:   description || "Intrabank Transfer",
          createdAt:     new Date().toISOString(),
        });

        setSuccess(`✅ Transfer successful! ₹${transferAmount.toLocaleString()} sent to ${accVal}. Reference: ${txId}`);
        setSenderAccount(prev => ({ ...prev, balance: prev.balance - transferAmount }));

      } else {
        // ── INTERBANK TRANSFER ──────────────────────────────────────────────
        // For external banks: validate sender side only, then log as pending/processed
        const senderRef = doc(db, "accounts", senderAccount.id);

        await runTransaction(db, async (transaction) => {
          const sSnap = await transaction.get(senderRef);
          if (!sSnap.exists()) throw new Error("Sender account not found.");

          const sData = sSnap.data();
          if (sData.status !== "active")
            throw new Error("Your account is not active. Please contact the bank.");
          if (sData.balance < transferAmount)
            throw new Error(`Insufficient funds. Available balance: ₹${sData.balance.toLocaleString()}`);
          if (transferAmount > (sData.transferLimit || 25000))
            throw new Error(`Amount exceeds your daily transfer limit of ₹${(sData.transferLimit || 25000).toLocaleString()}.`);

          // Deduct from sender
          transaction.update(senderRef, { balance: sData.balance - transferAmount });
        });

        // Log interbank transaction
        await addDoc(collection(db, "transactions"), {
          transactionId: txId,
          fromAccount:   senderAccount.accountNumber,
          toAccount:     accVal,
          fromUserId:    userData.uid,
          amount:        transferAmount,
          type:          "transfer",
          transferType:  "interbank",
          ifsc:          ifscVal,
          status:        "success",
          description:   description || `Interbank Transfer to ${ifscVal}`,
          createdAt:     new Date().toISOString(),
        });

        setSuccess(`✅ Interbank transfer initiated! ₹${transferAmount.toLocaleString()} to account ${accVal} (IFSC: ${ifscVal}). Reference: ${txId}`);
        setSenderAccount(prev => ({ ...prev, balance: prev.balance - transferAmount }));
      }

      // Clear form
      setToAccount("");
      setAmount("");
      setDescription("");
      if (transferMode === "inter") setToIfsc("");

    } catch (err) {
      console.error(err);
      const errMsg = err.message || "Transaction failed. Please try again.";
      setError(errMsg);

      // Log failed transaction
      try {
        await addDoc(collection(db, "transactions"), {
          transactionId: txId,
          fromAccount:   senderAccount?.accountNumber || "UNKNOWN",
          toAccount:     accVal,
          fromUserId:    userData?.uid || "",
          amount:        transferAmount,
          type:          "transfer",
          transferType:  isIntraBank ? "intrabank" : "interbank",
          ifsc:          ifscVal,
          status:        "failure",
          description:   `Failed: ${errMsg}`,
          createdAt:     new Date().toISOString(),
        });
      } catch (logErr) {
        console.error("Audit log write failed:", logErr);
      }
    } finally {
      setProcessing(false);
    }
  };

  // ── Blocked state ─────────────────────────────────────────────────────────
  if (status !== "active") {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">Fund Transfer Services</h1>
        </div>
        <div className="dashboard-panel" style={{ textAlign: "center", padding: "40px 20px" }}>
          <div style={{ fontSize: "2rem", marginBottom: 16 }}>🔒</div>
          <h3>Services Locked</h3>
          <p style={{ color: "var(--text-light)", maxWidth: 500, margin: "0 auto" }}>
            Money transfers are disabled. Your account status is currently <strong>{status || "pending"}</strong>.
            Please wait for an administrator to activate your profile.
          </p>
        </div>
      </div>
    );
  }

  if (loadingAccount) {
    return <div className="loading-spinner">Loading transaction engine...</div>;
  }

  if (!senderAccount) {
    return (
      <div className="page-container">
        <div className="page-header"><h1 className="page-title">Fund Transfer</h1></div>
        <div className="dashboard-panel" style={{ textAlign: "center", padding: 40 }}>
          <p style={{ color: "var(--text-light)" }}>No banking account found. Please contact support.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Fund Transfer</h1>
        <p className="page-subtitle">Send money within CC Bank or to other banks</p>
      </div>

      <div className="transfer-container">
        <div className="transfer-form">
          {/* Account Info Bar */}
          <div style={{
            display: "flex", justifyContent: "space-between", marginBottom: 20,
            borderBottom: "1px solid var(--border-color)", paddingBottom: 12
          }}>
            <span style={{ color: "var(--text-light)" }}>
              From: <code>{senderAccount.accountNumber}</code>
            </span>
            <span style={{ fontWeight: "bold", color: "var(--accent)" }}>
              Balance: ₹{(senderAccount.balance ?? 0).toLocaleString()}
            </span>
          </div>

          {/* Transfer Type Toggle */}
          <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
            {[
              { key: "intra", label: "🏦 Intrabank (CC Bank)", desc: "Same bank transfer" },
              { key: "inter", label: "🌐 Interbank (Other Bank)", desc: "NEFT / IMPS" },
            ].map(t => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTransferMode(t.key)}
                style={{
                  flex: 1, padding: "12px 16px", borderRadius: 8, cursor: "pointer",
                  border: transferMode === t.key ? "2px solid var(--accent)" : "1px solid var(--border-color)",
                  background: transferMode === t.key ? "rgba(var(--accent-rgb), 0.1)" : "transparent",
                  color: "var(--text)",
                  textAlign: "left",
                }}
              >
                <div style={{ fontWeight: 600 }}>{t.label}</div>
                <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: 2 }}>{t.desc}</div>
              </button>
            ))}
          </div>

          <form onSubmit={handleTransfer}>
            <div className="form-group">
              <label className="form-label">Beneficiary Account Number</label>
              <input
                className="form-input"
                placeholder={transferMode === "intra" ? "e.g. ACC10001" : "Enter external account number"}
                value={toAccount}
                onChange={e => setToAccount(e.target.value)}
                disabled={processing}
              />
            </div>

            <div className="form-group">
  <label className="form-label">IFSC Code</label>

  <input
    className="form-input"
    placeholder={
      transferMode === "intra"
        ? "e.g. CCBK0001"
        : "e.g. SBIN0001234"
    }
    value={toIfsc}
    onChange={(e) => setToIfsc(e.target.value.toUpperCase())}
    disabled={processing}
  />

  {transferMode === "intra" && (
    <small
      style={{
        color: "var(--text-muted)",
        fontSize: "0.78rem",
      }}
    >
      Enter CC Bank IFSC (example: CCBK0001)
    </small>
  )}
</div>

            <div className="form-group">
              <label className="form-label">Amount (₹)</label>
              <input
                className="form-input"
                type="number"
                placeholder="e.g. 5000"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                disabled={processing}
                min="1"
              />
              <small style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>
                Daily limit: ₹{(senderAccount.transferLimit || 25000).toLocaleString()}
              </small>
            </div>

            <div className="form-group">
              <label className="form-label">Remarks / Description (Optional)</label>
              <input
                className="form-input"
                placeholder="e.g. Rent payment"
                value={description}
                onChange={e => setDescription(e.target.value)}
                disabled={processing}
              />
            </div>

            {error   && <div className="error-message">{error}</div>}
            {success && (
              <div style={{ color: "var(--success)", background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)", borderRadius: 8, padding: 14, marginBottom: 16, fontSize: "0.9rem" }}>
                {success}
              </div>
            )}

            <button className="transfer-btn" type="submit" disabled={processing}>
              {processing ? "Processing Secure Transfer..." : `Transfer ₹${amount ? Number(amount).toLocaleString() : "—"}`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
