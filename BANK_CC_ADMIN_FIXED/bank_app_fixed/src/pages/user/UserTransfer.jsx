// src/pages/user/UserTransfer.jsx
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  collection, getDocs, doc, getDoc,
  runTransaction, addDoc, serverTimestamp, query, where,
} from "firebase/firestore";
import { db, sharedDb } from "../../firebase";

/*
  TRANSFER ARCHITECTURE
  ─────────────────────
  INTRA-BANK  (CC Bank → CC Bank)
    • Look up recipient by accountNumber in private `db` ("users" collection)
    • runTransaction on private `db`:  debit sender, credit recipient
    • Write one doc to private `db/transactions`
    • Write a mirror doc to sharedDb/transactions  (so shared ledger stays current)

  INTER-BANK  (CC Bank → Other Bank)
    • Look up recipient accountNumber in sharedDb ("accounts" collection)
    • If found: debit sender in private db, credit recipient balance in sharedDb,
      write transaction to both private db and sharedDb
    • If NOT found: show "Account not found in any bank"
*/

const TRANSFER_TYPES = [
  { id: "NEFT",  label: "NEFT",  desc: "2–4 hours",   icon: "🔁" },
  { id: "IMPS",  label: "IMPS",  desc: "Instant",     icon: "⚡" },
  { id: "RTGS",  label: "RTGS",  desc: "Same day",    icon: "🏛" },
];

export default function UserTransfer() {
  const { user, userData } = useAuth();

  // Form state
  const [toAccount, setToAccount]   = useState("");
  const [amount, setAmount]         = useState("");
  const [remark, setRemark]         = useState("");
  const [txType, setTxType]         = useState("IMPS");

  // Lookup state
  const [recipient, setRecipient]   = useState(null); // { name, accountNumber, bankName, uid/docId, bankType }
  const [looking, setLooking]       = useState(false);
  const [lookErr, setLookErr]       = useState("");

  // Transfer state
  const [transferring, setTransferring] = useState(false);
  const [success, setSuccess]           = useState(null); // { txId, amount, recipient }
  const [error, setError]               = useState("");

  // ── Lookup recipient ────────────────────────────────────────────────────
  const handleLookup = async () => {
    if (!toAccount.trim()) return;
    setLooking(true);
    setLookErr("");
    setRecipient(null);
    setError("");

    const accNum = toAccount.trim().toUpperCase();

    try {
      // 1️⃣ First: check own bank (private db)
      const intraQ = query(
        collection(db, "users"),
        where("accountNumber", "==", accNum)
      );
      const intraSnap = await getDocs(intraQ);

      if (!intraSnap.empty) {
        const r = intraSnap.docs[0];
        const d = r.data();

        // Block transferring to yourself
        if (r.id === user.uid) {
          setLookErr("You cannot transfer to your own account.");
          setLooking(false);
          return;
        }

        setRecipient({
          docId:         r.id,
          name:          d.fullName || d.email,
          accountNumber: d.accountNumber,
          bankName:      "CC Bank",
          bankType:      "intra",
          status:        d.status,
        });
        setLooking(false);
        return;
      }

      // 2️⃣ Second: check SharedHub (inter-bank)
      const interQ = query(
        collection(sharedDb, "accounts"),
        where("accountNumber", "==", accNum)
      );
      const interSnap = await getDocs(interQ);

      if (!interSnap.empty) {
        const r = interSnap.docs[0];
        const d = r.data();

        setRecipient({
          docId:         r.id,
          name:          d.holderName || d.fullName || d.ownerName || "Account Holder",
          accountNumber: d.accountNumber,
          bankName:      d.bankName || "Other Bank",
          bankType:      "inter",
          status:        d.status || "active",
        });
        setLooking(false);
        return;
      }

      // Not found anywhere
      setLookErr("Account number not found in CC Bank or any linked bank.");
    } catch (e) {
      console.error("Lookup error:", e);
      setLookErr("Lookup failed: " + e.message);
    }
    setLooking(false);
  };

  // ── Execute transfer ────────────────────────────────────────────────────
  const handleTransfer = async () => {
    setError("");
    if (!recipient) return;
    if (!amount || isNaN(amount) || Number(amount) <= 0) {
      setError("Enter a valid amount.");
      return;
    }

    const amt = Number(amount);
    const senderData = userData;

    if (!senderData) { setError("Session expired. Please refresh."); return; }
    if (senderData.status !== "approved" && senderData.status !== "active") {
      setError("Your account is not active. Contact support.");
      return;
    }
    if (amt > (senderData.transferLimit || 50000)) {
      setError(`Amount exceeds your transfer limit of ₹${(senderData.transferLimit || 50000).toLocaleString("en-IN")}.`);
      return;
    }
    if (amt > senderData.balance) {
      setError("Insufficient balance.");
      return;
    }
    if (recipient.status && recipient.status !== "approved" && recipient.status !== "active") {
      setError("Recipient account is not active.");
      return;
    }

    setTransferring(true);

    try {
      if (recipient.bankType === "intra") {
        await doIntraTransfer(amt, senderData);
      } else {
        await doInterTransfer(amt, senderData);
      }
    } catch (e) {
      console.error("Transfer error:", e);
      setError("Transfer failed: " + e.message);
    }

    setTransferring(false);
  };

  // ── INTRA-BANK TRANSFER ──────────────────────────────────────────────────
  const doIntraTransfer = async (amt, senderData) => {
    const senderRef    = doc(db, "users", user.uid);
    const recipientRef = doc(db, "users", recipient.docId);

    // Atomic transaction on private db
    await runTransaction(db, async (tx) => {
      const sSnap = await tx.get(senderRef);
      const rSnap = await tx.get(recipientRef);

      if (!sSnap.exists()) throw new Error("Sender account not found.");
      if (!rSnap.exists()) throw new Error("Recipient account not found.");

      const sBalance = sSnap.data().balance || 0;
      const rBalance = rSnap.data().balance || 0;

      if (sBalance < amt) throw new Error("Insufficient balance.");

      tx.update(senderRef,    { balance: sBalance - amt });
      tx.update(recipientRef, { balance: rBalance + amt });
    });

    // Write transaction record to private db
    const txRef = await addDoc(collection(db, "transactions"), {
      type:             txType,
      transferType:     "intra",
      fromUid:          user.uid,
      fromAccount:      senderData.accountNumber,
      fromName:         senderData.fullName || senderData.email,
      toAccount:        recipient.accountNumber,
      toName:           recipient.name,
      toBankName:       "CC Bank",
      amount:           amt,
      remark:           remark || "Fund Transfer",
      status:           "success",
      createdAt:        serverTimestamp(),
    });

    // Mirror in SharedHub so other banks can see outgoing
    await addDoc(collection(sharedDb, "transactions"), {
      txId:             txRef.id,
      type:             txType,
      transferType:     "intra",
      fromAccount:      senderData.accountNumber,
      fromBank:         "CC Bank",
      toAccount:        recipient.accountNumber,
      toBank:           "CC Bank",
      amount:           amt,
      remark:           remark || "Fund Transfer",
      status:           "success",
      createdAt:        serverTimestamp(),
    });

    setSuccess({ txId: txRef.id, amount: amt, recipient: recipient.name, bankName: "CC Bank" });
    resetForm();
  };

  // ── INTER-BANK TRANSFER ──────────────────────────────────────────────────
  const doInterTransfer = async (amt, senderData) => {
    // 1. Debit sender atomically in private db
    const senderRef = doc(db, "users", user.uid);

    await runTransaction(db, async (tx) => {
      const sSnap = await tx.get(senderRef);
      if (!sSnap.exists()) throw new Error("Sender account not found.");
      const sBalance = sSnap.data().balance || 0;
      if (sBalance < amt) throw new Error("Insufficient balance.");
      tx.update(senderRef, { balance: sBalance - amt });
    });

    // 2. Credit recipient in SharedHub atomically
    const recipientRef = doc(sharedDb, "accounts", recipient.docId);

    await runTransaction(sharedDb, async (tx) => {
      const rSnap = await tx.get(recipientRef);
      if (!rSnap.exists()) throw new Error("Recipient account not found in shared hub.");
      const rBalance = rSnap.data().balance || 0;
      tx.update(recipientRef, { balance: rBalance + amt });
    });

    // 3. Write to private db transactions
    const txRef = await addDoc(collection(db, "transactions"), {
      type:             txType,
      transferType:     "inter",
      fromUid:          user.uid,
      fromAccount:      senderData.accountNumber,
      fromName:         senderData.fullName || senderData.email,
      toAccount:        recipient.accountNumber,
      toName:           recipient.name,
      toBankName:       recipient.bankName,
      amount:           amt,
      remark:           remark || "Fund Transfer",
      status:           "success",
      createdAt:        serverTimestamp(),
    });

    // 4. Write to SharedHub transactions (shared ledger)
    await addDoc(collection(sharedDb, "transactions"), {
      txId:             txRef.id,
      type:             txType,
      transferType:     "inter",
      fromAccount:      senderData.accountNumber,
      fromBank:         "CC Bank",
      toAccount:        recipient.accountNumber,
      toBank:           recipient.bankName,
      amount:           amt,
      remark:           remark || "Fund Transfer",
      status:           "success",
      createdAt:        serverTimestamp(),
    });

    setSuccess({ txId: txRef.id, amount: amt, recipient: recipient.name, bankName: recipient.bankName });
    resetForm();
  };

  // ── Helpers ──────────────────────────────────────────────────────────────
  const resetForm = () => {
    setToAccount("");
    setAmount("");
    setRemark("");
    setRecipient(null);
    setTxType("IMPS");
  };

  const handleNewTransfer = () => {
    setSuccess(null);
    setError("");
  };

  // ── Success screen ────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="page-body">
        <div style={styles.successCard}>
          <div style={styles.successIcon}>✅</div>
          <div style={styles.successTitle}>Transfer Successful!</div>
          <div style={styles.successAmt}>₹{Number(success.amount).toLocaleString("en-IN")}</div>
          <div style={styles.successTo}>
            To <strong>{success.recipient}</strong> · {success.bankName}
          </div>
          <div style={styles.txId}>Txn ID: {success.txId}</div>
          <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
            <button className="btn btn-primary" onClick={handleNewTransfer}>New Transfer</button>
            <button className="btn btn-ghost"   onClick={() => window.history.back()}>Back</button>
          </div>
        </div>
      </div>
    );
  }

  // ── Transfer form ──────────────────────────────────────────────────────────
  return (
    <div className="page-body">
      <div className="page-title">Fund Transfer</div>
      <div className="page-subtitle">Send money via NEFT, IMPS or RTGS — within CC Bank or to any linked bank</div>

      {/* Balance chip */}
      <div style={styles.balanceChip}>
        Available Balance:&nbsp;
        <strong>₹{(userData?.balance || 0).toLocaleString("en-IN")}</strong>
        &nbsp;·&nbsp;Limit: ₹{(userData?.transferLimit || 50000).toLocaleString("en-IN")}
      </div>

      <div style={styles.formCard}>

        {/* Transfer type selector */}
        <div style={styles.fieldGroup}>
          <label style={styles.label}>Transfer Mode</label>
          <div style={{ display: "flex", gap: 10 }}>
            {TRANSFER_TYPES.map(t => (
              <button
                key={t.id}
                type="button"
                style={{
                  ...styles.typeBtn,
                  ...(txType === t.id ? styles.typeBtnActive : {}),
                }}
                onClick={() => setTxType(t.id)}
              >
                <span style={{ fontSize: 18 }}>{t.icon}</span>
                <span style={{ fontWeight: 700, fontSize: 13 }}>{t.label}</span>
                <span style={{ fontSize: 11, color: txType === t.id ? "#fff" : "#9ca3af" }}>{t.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Account number lookup */}
        <div style={styles.fieldGroup}>
          <label style={styles.label}>Recipient Account Number</label>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              className="form-input"
              placeholder="e.g. CC123456789 or account number"
              value={toAccount}
              onChange={e => { setToAccount(e.target.value.toUpperCase()); setRecipient(null); setLookErr(""); }}
              onKeyDown={e => e.key === "Enter" && handleLookup()}
              style={{ flex: 1 }}
            />
            <button
              className="btn btn-primary"
              onClick={handleLookup}
              disabled={looking || !toAccount.trim()}
              style={{ whiteSpace: "nowrap" }}
            >
              {looking ? "..." : "Verify"}
            </button>
          </div>

          {lookErr && <div style={styles.errText}>{lookErr}</div>}

          {recipient && (
            <div style={styles.recipientCard}>
              <div style={styles.recipientAvatar}>
                {(recipient.name || "?")[0].toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: 700, color: "#1a0505" }}>{recipient.name}</div>
                <div style={{ fontSize: 12, color: "#7a5a4a" }}>
                  {recipient.accountNumber} · {recipient.bankName}
                  &nbsp;
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: "2px 8px",
                    borderRadius: 99, background: recipient.bankType === "intra" ? "#dcfce7" : "#dbeafe",
                    color: recipient.bankType === "intra" ? "#15803d" : "#1d4ed8",
                  }}>
                    {recipient.bankType === "intra" ? "CC Bank" : "Inter-Bank"}
                  </span>
                </div>
              </div>
              <span style={{ marginLeft: "auto", color: "#22c55e", fontSize: 20 }}>✓</span>
            </div>
          )}
        </div>

        {/* Amount */}
        <div style={styles.fieldGroup}>
          <label style={styles.label}>Amount (₹)</label>
          <input
            className="form-input"
            type="number"
            placeholder="Enter amount"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            min={1}
            max={userData?.transferLimit || 50000}
          />
          {amount && Number(amount) > 0 && (
            <div style={{ fontSize: 12, color: "#7a5a4a", marginTop: 4 }}>
              ₹{Number(amount).toLocaleString("en-IN")} will be transferred
            </div>
          )}
        </div>

        {/* Remark */}
        <div style={styles.fieldGroup}>
          <label style={styles.label}>Remark (optional)</label>
          <input
            className="form-input"
            placeholder="e.g. Rent, Family support, Invoice #123"
            value={remark}
            onChange={e => setRemark(e.target.value)}
            maxLength={100}
          />
        </div>

        {error && <div style={styles.errBox}>{error}</div>}

        <button
          className="btn btn-primary"
          style={{ width: "100%", padding: "14px", fontSize: 15, marginTop: 8 }}
          onClick={handleTransfer}
          disabled={transferring || !recipient || !amount}
        >
          {transferring
            ? "Processing Transfer…"
            : `Send ₹${amount ? Number(amount).toLocaleString("en-IN") : "—"} via ${txType}`}
        </button>

        <p style={{ fontSize: 11, color: "#9ca3af", textAlign: "center", margin: "12px 0 0" }}>
          Transfers are irreversible. Verify recipient details before confirming.
        </p>
      </div>
    </div>
  );
}

// ── Inline styles ──────────────────────────────────────────────────────────
const styles = {
  balanceChip: {
    display: "inline-flex", alignItems: "center", gap: 4,
    background: "#fdf3f2", border: "1px solid #fde8e5",
    borderRadius: 99, padding: "6px 16px", fontSize: 13,
    color: "#7a5a4a", marginBottom: 20,
  },
  formCard: {
    background: "#fff", borderRadius: 16,
    border: "1px solid #f0e8e4", padding: "28px 24px",
    maxWidth: 560, boxShadow: "0 2px 16px rgba(200,25,15,0.06)",
  },
  fieldGroup: { marginBottom: 20 },
  label: {
    display: "block", marginBottom: 7,
    fontSize: 13, fontWeight: 700, color: "#5a3a2a",
  },
  typeBtn: {
    flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
    gap: 3, padding: "10px 6px", borderRadius: 10, cursor: "pointer",
    border: "2px solid #e5d5ce", background: "#fff", transition: "all 0.15s",
  },
  typeBtnActive: {
    background: "#c8190f", border: "2px solid #c8190f", color: "#fff",
  },
  recipientCard: {
    display: "flex", alignItems: "center", gap: 12, marginTop: 10,
    background: "#f0fdf4", border: "1px solid #bbf7d0",
    borderRadius: 10, padding: "10px 14px",
  },
  recipientAvatar: {
    width: 38, height: 38, borderRadius: "50%",
    background: "#c8190f", color: "#fff",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontWeight: 800, fontSize: 16, flexShrink: 0,
  },
  errText: { fontSize: 12, color: "#dc2626", marginTop: 6 },
  errBox: {
    background: "#fee2e2", border: "1px solid #fca5a5",
    borderRadius: 8, padding: "10px 14px", fontSize: 13,
    color: "#dc2626", marginBottom: 12,
  },
  successCard: {
    display: "flex", flexDirection: "column", alignItems: "center",
    background: "#fff", borderRadius: 20, padding: "48px 32px",
    maxWidth: 420, margin: "40px auto", textAlign: "center",
    boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
  },
  successIcon: { fontSize: 56, marginBottom: 16 },
  successTitle: { fontSize: 22, fontWeight: 800, color: "#15803d" },
  successAmt: { fontSize: 36, fontWeight: 900, color: "#1a0505", margin: "8px 0" },
  successTo: { fontSize: 14, color: "#7a5a4a" },
  txId: {
    fontSize: 11, color: "#9ca3af", fontFamily: "monospace",
    background: "#f9fafb", padding: "4px 12px", borderRadius: 6, marginTop: 8,
  },
};