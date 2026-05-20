// src/pages/employee/Customers.jsx
import React, { useEffect, useState } from "react";
import { collection, getDocs, doc, setDoc, updateDoc, addDoc, query, where } from "firebase/firestore";
import { initializeApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";
import { db } from "../../firebase";
import "../../styles/admin.css";

// Firebase config for secondary app initialization
const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
};

export default function Customers() {
  const [activeTab, setActiveTab] = useState("kyc");
  const [customers, setCustomers] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loans, setLoans] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search transaction lookup state
  const [selectedAccountNum, setSelectedAccountNum] = useState("");
  const [searchedTransactions, setSearchedTransactions] = useState([]);

  // New Client Form State
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPassword, setClientPassword] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientAadhaar, setClientAadhaar] = useState("");
  const [clientPan, setClientPan] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [clientDeposit, setClientDeposit] = useState("");
  const [clientBranch, setClientBranch] = useState("Chennai Main Branch");
  const [clientIfsc, setClientIfsc] = useState("CCBK0001");

  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [registering, setRegistering] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch customers
      const usersSnap = await getDocs(query(collection(db, "users"), where("role", "==", "customer")));
      const custList = [];
      usersSnap.forEach((doc) => {
        custList.push({ id: doc.id, ...doc.data() });
      });
      setCustomers(custList);

      // Fetch documents (KYC files)
      const docsSnap = await getDocs(collection(db, "documents"));
      const docList = [];
      docsSnap.forEach((doc) => {
        docList.push({ id: doc.id, ...doc.data() });
      });
      setDocuments(docList);

      // Fetch loans
      const loansSnap = await getDocs(collection(db, "loans"));
      const loansList = [];
      loansSnap.forEach((doc) => {
        loansList.push({ id: doc.id, ...doc.data() });
      });
      setLoans(loansList);

      // Fetch accounts
      const accountsSnap = await getDocs(collection(db, "accounts"));
      const accList = [];
      accountsSnap.forEach((doc) => {
        accList.push({ id: doc.id, ...doc.data() });
      });
      setAccounts(accList);

      // Fetch transactions
      const txSnap = await getDocs(collection(db, "transactions"));
      const txList = [];
      txSnap.forEach((doc) => {
        txList.push({ id: doc.id, ...doc.data() });
      });
      setTransactions(txList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleVerifyKYC = async (docId, newStatus) => {
    try {
      const docRef = doc(db, "documents", docId);
      await updateDoc(docRef, { status: newStatus });
      setDocuments((prev) =>
        prev.map((d) => (d.id === docId ? { ...d, status: newStatus } : d))
      );
      alert(`KYC status updated to ${newStatus}`);
    } catch (err) {
      console.error(err);
      alert("Failed to update KYC status.");
    }
  };

  const handleVerifyLoan = async (loanId) => {
    try {
      const loanRef = doc(db, "loans", loanId);
      await updateDoc(loanRef, { verifiedByEmployee: true });
      setLoans((prev) =>
        prev.map((l) => (l.id === loanId ? { ...l, verifiedByEmployee: true } : l))
      );
      alert("Loan request verified and passed to Admin.");
    } catch (err) {
      console.error(err);
      alert("Failed to verify loan.");
    }
  };

  const handleLookupTransactions = () => {
    if (!selectedAccountNum) {
      alert("Enter an account number to lookup");
      return;
    }
    const filtered = transactions.filter(
      (tx) =>
        tx.fromAccount?.trim() === selectedAccountNum.trim() ||
        tx.toAccount?.trim() === selectedAccountNum.trim()
    );
    // Sort descending by date
    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    setSearchedTransactions(filtered);
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");
    setRegistering(true);

    if (!clientName || !clientEmail || !clientPassword || !clientPhone || !clientAadhaar || !clientPan || !clientAddress || !clientDeposit) {
      setFormError("All fields are required.");
      setRegistering(false);
      return;
    }

    let secondaryApp;
    try {
      // 1. Create Auth user via secondary app
      const appName = "TempClientCreator_" + Date.now();
      secondaryApp = initializeApp(firebaseConfig, appName);
      const secondaryAuth = getAuth(secondaryApp);

      const userCredential = await createUserWithEmailAndPassword(
        secondaryAuth,
        clientEmail,
        clientPassword
      );
      const uid = userCredential.user.uid;

      // 2. Write details to "users" collection
      await setDoc(doc(db, "users", uid), {
        uid: uid,
        fullName: clientName,
        email: clientEmail,
        phone: clientPhone,
        aadhaar: clientAadhaar,
        pan: clientPan,
        address: clientAddress,
        role: "customer",
        status: "pending",
        initialDeposit: Number(clientDeposit),
        createdAt: new Date().toISOString()
      });

      // 3. Create bank account in "accounts" collection
      const newAccNum = "ACC" + Math.floor(10000 + Math.random() * 90000);
      await setDoc(doc(db, "accounts", newAccNum), {
        accountNumber: newAccNum,
        userId: uid,
        bankName: "CC Bank",
        ifsc: clientIfsc,
        branch: clientBranch,
        accountType: "savings",
        balance: Number(clientDeposit),
        transferLimit: 25000,
        status: "pending",
        createdAt: new Date().toISOString()
      });

      // 4. Create default empty KYC document record
      await setDoc(doc(db, "documents", "DOC_" + uid), {
        userId: uid,
        aadhaarUrl: "https://dummyurl.com/aadhaar.pdf",
        panUrl: "https://dummyurl.com/pan.pdf",
        photoUrl: "https://dummyurl.com/photo.jpg",
        status: "uploaded", // ready for verify
        createdAt: new Date().toISOString()
      });

      setFormSuccess(`New customer registered successfully! Generated account: ${newAccNum}`);
      setClientName("");
      setClientEmail("");
      setClientPassword("");
      setClientPhone("");
      setClientAadhaar("");
      setClientPan("");
      setClientAddress("");
      setClientDeposit("");
      
      fetchData();
    } catch (err) {
      console.error(err);
      setFormError(err.message || "Failed to register customer.");
    } finally {
      if (secondaryApp) {
        try {
          await secondaryApp.delete();
        } catch (e) {
          console.error(e);
        }
      }
      setRegistering(false);
    }
  };

  const getCustomerName = (userId) => {
    const cust = customers.find((c) => c.id === userId);
    return cust ? cust.fullName : userId;
  };

  if (loading) {
    return <div className="loading-spinner">Loading staff tools...</div>;
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Assigned Customers & Verification</h1>
        <p className="page-subtitle">Process KYC approvals, register clients, and inspect user statements</p>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
        <button
          className={`action-btn ${activeTab === "kyc" ? "btn-approve" : ""}`}
          style={{ background: activeTab === "kyc" ? "var(--accent)" : "#1e293b", color: activeTab === "kyc" ? "#0f172a" : "white", padding: "10px 16px" }}
          onClick={() => setActiveTab("kyc")}
        >
          📂 KYC Queue ({documents.filter(d => d.status === 'uploaded').length})
        </button>
        <button
          className={`action-btn ${activeTab === "register" ? "btn-approve" : ""}`}
          style={{ background: activeTab === "register" ? "var(--accent)" : "#1e293b", color: activeTab === "register" ? "#0f172a" : "white", padding: "10px 16px" }}
          onClick={() => setActiveTab("register")}
        >
          ➕ Register Client
        </button>
        <button
          className={`action-btn ${activeTab === "loans" ? "btn-approve" : ""}`}
          style={{ background: activeTab === "loans" ? "var(--accent)" : "#1e293b", color: activeTab === "loans" ? "#0f172a" : "white", padding: "10px 16px" }}
          onClick={() => setActiveTab("loans")}
        >
          💰 Loan Reviews ({loans.filter(l => !l.verifiedByEmployee && l.status === 'pending').length})
        </button>
        <button
          className={`action-btn ${activeTab === "txns" ? "btn-approve" : ""}`}
          style={{ background: activeTab === "txns" ? "var(--accent)" : "#1e293b", color: activeTab === "txns" ? "#0f172a" : "white", padding: "10px 16px" }}
          onClick={() => setActiveTab("txns")}
        >
          🔍 Transaction Search
        </button>
      </div>

      {/* Tab 1: KYC Queue */}
      {activeTab === "kyc" && (
        <div className="dashboard-panel">
          <h2 className="panel-title">Verify KYC Documents</h2>
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Aadhaar File</th>
                  <th>PAN File</th>
                  <th>KYC Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {documents.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: "center" }}>No KYC files uploaded.</td>
                  </tr>
                ) : (
                  documents.map((doc) => (
                    <tr key={doc.id}>
                      <td><strong>{getCustomerName(doc.userId)}</strong></td>
                      <td>
                        <a href={doc.aadhaarUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)" }}>
                          View Aadhaar PDF
                        </a>
                      </td>
                      <td>
                        <a href={doc.panUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)" }}>
                          View PAN PDF
                        </a>
                      </td>
                      <td>
                        <span className={`status-badge status-${doc.status || "uploaded"}`}>
                          {doc.status || "uploaded"}
                        </span>
                      </td>
                      <td>
                        {doc.status === "uploaded" ? (
                          <div className="action-btn-group">
                            <button
                              className="action-btn btn-approve"
                              onClick={() => handleVerifyKYC(doc.id, "verified")}
                            >
                              Verify
                            </button>
                            <button
                              className="action-btn btn-reject"
                              onClick={() => handleVerifyKYC(doc.id, "rejected")}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>Completed</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: New Client Registration */}
      {activeTab === "register" && (
        <div className="dashboard-panel">
          <h2 className="panel-title">Assisted Account Onboarding</h2>
          <form className="admin-form" onSubmit={handleCreateCustomer}>
            <div className="form-group">
              <label className="form-label">Client Name</label>
              <input
                className="form-input"
                placeholder="Full Name"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Client Email</label>
              <input
                className="form-input"
                type="email"
                placeholder="email@gmail.com"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Temporary Password</label>
              <input
                className="form-input"
                type="password"
                placeholder="Min 6 characters"
                value={clientPassword}
                onChange={(e) => setClientPassword(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                className="form-input"
                placeholder="10 digit number"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Aadhaar Card No</label>
              <input
                className="form-input"
                placeholder="12 digit number"
                value={clientAadhaar}
                onChange={(e) => setClientAadhaar(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">PAN Card No</label>
              <input
                className="form-input"
                placeholder="10 digit alphanumeric"
                value={clientPan}
                onChange={(e) => setClientPan(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Branch</label>
              <select
                className="form-select"
                value={clientBranch}
                onChange={(e) => {
                  setClientBranch(e.target.value);
                  if (e.target.value === "Bangalore Branch") {
                    setClientIfsc("CCBK0002");
                  } else {
                    setClientIfsc("CCBK0001");
                  }
                }}
              >
                <option value="Chennai Main Branch">Chennai Main Branch</option>
                <option value="Bangalore Branch">Bangalore Branch</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Initial Deposit (₹)</label>
              <input
                className="form-input"
                type="number"
                placeholder="Min 1000"
                value={clientDeposit}
                onChange={(e) => setClientDeposit(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ gridColumn: "span 2" }}>
              <label className="form-label">Residential Address</label>
              <input
                className="form-input"
                placeholder="Complete Address"
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
              />
            </div>

            {formError && <div className="error-message" style={{ gridColumn: "1 / -1" }}>{formError}</div>}
            {formSuccess && <div style={{ color: "var(--success)", gridColumn: "1 / -1", marginBottom: 12 }}>{formSuccess}</div>}

            <div className="form-actions" style={{ gridColumn: "span 3" }}>
              <button className="btn-submit" type="submit" disabled={registering}>
                {registering ? "Registering Client..." : "Onboard Customer"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 3: Loan Verification */}
      {activeTab === "loans" && (
        <div className="dashboard-panel">
          <h2 className="panel-title">Loan Review Queue</h2>
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Loan ID</th>
                  <th>Client</th>
                  <th>Loan Type</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Verification</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loans.filter(l => l.status === 'pending').length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: "center" }}>No pending loans to verify.</td>
                  </tr>
                ) : (
                  loans.filter(l => l.status === 'pending').map((loan) => (
                    <tr key={loan.id}>
                      <td><code>{loan.loanId || loan.id}</code></td>
                      <td><strong>{getCustomerName(loan.userId)}</strong></td>
                      <td>{loan.loanType}</td>
                      <td>₹{Number(loan.amount || 0).toLocaleString()}</td>
                      <td>
                        <span className={`status-badge status-${loan.status}`}>
                          {loan.status}
                        </span>
                      </td>
                      <td>
                        {loan.verifiedByEmployee ? (
                          <span style={{ color: "var(--success)" }}>✓ Checked</span>
                        ) : (
                          <span style={{ color: "var(--warning)" }}>Pending Staff Check</span>
                        )}
                      </td>
                      <td>
                        {!loan.verifiedByEmployee ? (
                          <button
                            className="action-btn btn-approve"
                            onClick={() => handleVerifyLoan(loan.id)}
                          >
                            Verify Details
                          </button>
                        ) : (
                          <span style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>Sent to Admin</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Customer Transactions Lookup */}
      {activeTab === "txns" && (
        <div className="dashboard-panel">
          <h2 className="panel-title">Customer Statement Query</h2>
          <div style={{ display: "flex", gap: 12, marginBottom: 24, maxWidth: 500 }}>
            <input
              className="admin-search-input"
              style={{ flex: 1 }}
              placeholder="Enter Account Number (e.g. ACC10001)"
              value={selectedAccountNum}
              onChange={(e) => setSelectedAccountNum(e.target.value)}
            />
            <button className="btn-submit" style={{ padding: "0 24px" }} onClick={handleLookupTransactions}>
              Search
            </button>
          </div>

          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Txn ID</th>
                  <th>Sender</th>
                  <th>Receiver</th>
                  <th>Amount</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {searchedTransactions.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: "center" }}>Enter an account number above to inspect statements.</td>
                  </tr>
                ) : (
                  searchedTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td><code>{tx.transactionId || tx.id}</code></td>
                      <td><code>{tx.fromAccount || "N/A"}</code></td>
                      <td><code>{tx.toAccount || "N/A"}</code></td>
                      <td>₹{Number(tx.amount || 0).toLocaleString()}</td>
                      <td>{tx.type}</td>
                      <td>
                        <span className={`status-badge status-${tx.status || "success"}`}>
                          {tx.status || "success"}
                        </span>
                      </td>
                      <td>{tx.createdAt ? new Date(tx.createdAt).toLocaleString() : "N/A"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
