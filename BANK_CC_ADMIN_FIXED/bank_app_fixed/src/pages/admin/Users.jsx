// src/pages/admin/Users.jsx
import React, { useEffect, useState } from "react";
import {
  collection, getDocs, doc, updateDoc, setDoc, deleteDoc
} from "firebase/firestore";
import { initializeApp, getApps, deleteApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";
import { db } from "../../firebase";
import "../../styles/admin.css";

const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
};

export default function Users() {
  const [customers, setCustomers]   = useState([]);
  const [employees, setEmployees]   = useState([]);
  const [accounts,  setAccounts]    = useState([]);
  const [loading,   setLoading]     = useState(true);
  const [filter,    setFilter]      = useState("all"); // all | pending | active | hold | rejected

  // Employee form
  const [empName,        setEmpName]        = useState("");
  const [empEmail,       setEmpEmail]       = useState("");
  const [empPassword,    setEmpPassword]    = useState("");
  const [empPhone,       setEmpPhone]       = useState("");
  const [empDesignation, setEmpDesignation] = useState("");
  const [empBranch,      setEmpBranch]      = useState("");
  const [empSalary,      setEmpSalary]      = useState("");
  const [formError,      setFormError]      = useState("");
  const [formSuccess,    setFormSuccess]    = useState("");
  const [actionLoading,  setActionLoading]  = useState(false);

  // Transfer limit edit
  const [editingLimitUserId, setEditingLimitUserId] = useState(null);
  const [newLimitVal,        setNewLimitVal]         = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);

      const usersSnap = await getDocs(collection(db, "users"));
      const customerList = [];
      usersSnap.forEach((d) => {
        const u = d.data();
        if (u.role === "customer" || u.role === "user") {
          customerList.push({ id: d.id, ...u });
        }
      });
      // Sort: pending first
      customerList.sort((a, b) => {
        if ((a.status === "pending" || !a.status) && b.status !== "pending") return -1;
        if ((b.status === "pending" || !b.status) && a.status !== "pending") return 1;
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });
      setCustomers(customerList);

      const accountsSnap = await getDocs(collection(db, "accounts"));
      const accountList = [];
      accountsSnap.forEach((d) => accountList.push({ id: d.id, ...d.data() }));
      setAccounts(accountList);

      const employeesSnap = await getDocs(collection(db, "employees"));
      const employeeList = [];
      employeesSnap.forEach((d) => employeeList.push({ id: d.id, ...d.data() }));
      setEmployees(employeeList);
    } catch (err) {
      console.error("Error loading admin users panel data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ── Approve / Hold / Reject ───────────────────────────────────────────────
  const handleUpdateStatus = async (userId, newStatus) => {
    try {
      // 1. Update users collection
      await updateDoc(doc(db, "users", userId), { status: newStatus });

      // 2. Update matching account document — search by userId field
      const matchingAccounts = accounts.filter(acc => acc.userId === userId);
      for (const acc of matchingAccounts) {
        await updateDoc(doc(db, "accounts", acc.id), { status: newStatus });
      }

      // 3. Update local state immediately so UI reflects change without refetch
      setCustomers(prev =>
        prev.map(c => c.id === userId ? { ...c, status: newStatus } : c)
      );
      setAccounts(prev =>
        prev.map(acc => acc.userId === userId ? { ...acc, status: newStatus } : acc)
      );

      alert(`Customer status updated to "${newStatus}" successfully.`);
    } catch (err) {
      console.error("Error updating user status", err);
      alert("Failed to update status: " + err.message);
    }
  };

  // ── Transfer Limit ────────────────────────────────────────────────────────
  const handleSaveTransferLimit = async (userId) => {
    const val = Number(newLimitVal);
    if (!newLimitVal || isNaN(val) || val <= 0) {
      alert("Please enter a valid positive number.");
      return;
    }
    try {
      const account = accounts.find(acc => acc.userId === userId);
      if (!account) {
        alert("No banking account found for this customer.");
        return;
      }
      await updateDoc(doc(db, "accounts", account.id), { transferLimit: val });
      setAccounts(prev =>
        prev.map(acc => acc.id === account.id ? { ...acc, transferLimit: val } : acc)
      );
      setEditingLimitUserId(null);
      setNewLimitVal("");
      alert("Transfer limit updated successfully!");
    } catch (err) {
      console.error("Error setting limit", err);
      alert("Failed to update limit.");
    }
  };

  // ── Add Employee ──────────────────────────────────────────────────────────
  const handleAddEmployee = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");
    setActionLoading(true);

    if (!empName || !empEmail || !empPassword || !empPhone || !empDesignation || !empBranch || !empSalary) {
      setFormError("All fields are required.");
      setActionLoading(false);
      return;
    }

    let secondaryApp = null;
    try {
      const appName = "TempStaffCreator_" + Date.now();
      secondaryApp = initializeApp(firebaseConfig, appName);
      const secondaryAuth = getAuth(secondaryApp);

      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, empEmail, empPassword);
      const uid = userCredential.user.uid;

      await setDoc(doc(db, "users", uid), {
        email: empEmail,
        fullName: empName,
        role: "employee",
        status: "active",
        createdAt: new Date().toISOString(),
      });

      const empId = "EMP" + Math.floor(100 + Math.random() * 900);
      await setDoc(doc(db, "employees", uid), {
        employeeId: empId,
        name: empName,
        email: empEmail,
        phone: empPhone,
        designation: empDesignation,
        branch: empBranch,
        salary: Number(empSalary),
        status: "active",
        createdAt: new Date().toISOString(),
      });

      setFormSuccess(`Employee ${empName} (${empId}) added successfully!`);
      setEmpName(""); setEmpEmail(""); setEmpPassword("");
      setEmpPhone(""); setEmpDesignation(""); setEmpBranch(""); setEmpSalary("");
      fetchData();
    } catch (err) {
      console.error(err);
      setFormError(err.message || "Failed to create employee.");
    } finally {
      if (secondaryApp) {
        try { await deleteApp(secondaryApp); } catch (_) {}
      }
      setActionLoading(false);
    }
  };

  const handleDeleteEmployee = async (uid) => {
    if (!window.confirm("Are you sure you want to remove this staff member?")) return;
    try {
      await deleteDoc(doc(db, "employees", uid));
      await deleteDoc(doc(db, "users", uid));
      setEmployees(prev => prev.filter(emp => emp.id !== uid));
      alert("Employee removed successfully.");
    } catch (err) {
      console.error(err);
      alert("Error deleting employee: " + err.message);
    }
  };

  const getCustomerAccount = (userId) => accounts.find(acc => acc.userId === userId);

  // ── Filter customers ──────────────────────────────────────────────────────
  const filteredCustomers = customers.filter(c => {
    if (filter === "all") return true;
    if (filter === "pending") return !c.status || c.status === "pending";
    return c.status === filter;
  });

  const pendingCount = customers.filter(c => !c.status || c.status === "pending").length;

  if (loading) {
    return <div className="loading-spinner">Loading users and staff management...</div>;
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Users & Staff Management</h1>
        <p className="page-subtitle">
          Approve customers and manage banking personnel
          {pendingCount > 0 && (
            <span style={{
              marginLeft: 12, background: "#f59e0b", color: "#000",
              padding: "2px 10px", borderRadius: 99, fontSize: "0.8rem", fontWeight: 700
            }}>
              {pendingCount} Pending Approval
            </span>
          )}
        </p>
      </div>

      {/* Customers Section */}
      <div className="dashboard-panel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2 className="panel-title" style={{ margin: 0 }}>Customers Directory</h2>
          <div style={{ display: "flex", gap: 8 }}>
            {["all", "pending", "active", "hold", "rejected"].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                style={{
                  padding: "4px 12px", borderRadius: 6, border: "1px solid var(--border-color)",
                  background: filter === f ? "var(--accent)" : "transparent",
                  color: filter === f ? "#fff" : "var(--text-light)",
                  cursor: "pointer", fontSize: "0.8rem", textTransform: "capitalize"
                }}
              >
                {f === "all" ? `All (${customers.length})` : f}
                {f === "pending" && pendingCount > 0 ? ` (${pendingCount})` : ""}
              </button>
            ))}
          </div>
        </div>

        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Email</th>
                <th>Aadhaar / PAN</th>
                <th>Account Number</th>
                <th>Status</th>
                <th>Daily Limit</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: "center", padding: 20, color: "var(--text-muted)" }}>
                    No customers found{filter !== "all" ? ` with status "${filter}"` : ""}.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((c) => {
                  const account = getCustomerAccount(c.id);
                  return (
                    <tr key={c.id}>
                      <td><strong>{c.fullName || "N/A"}</strong></td>
                      <td>{c.email}</td>
                      <td>
                        <span style={{ fontSize: "0.85rem" }}>
                          AD: {c.aadhaar || "Pending"}<br />
                          PAN: {c.pan || "Pending"}
                        </span>
                      </td>
                      <td>
                        <code style={{ color: "var(--accent)" }}>
                          {account ? account.accountNumber : "No Account"}
                        </code>
                      </td>
                      <td>
                        <span className={`status-badge status-${c.status || "pending"}`}>
                          {c.status || "pending"}
                        </span>
                      </td>
                      <td>
                        {editingLimitUserId === c.id ? (
                          <div className="limit-input-container">
                            <input
                              className="limit-input"
                              type="number"
                              defaultValue={account ? account.transferLimit : 25000}
                              onChange={(e) => setNewLimitVal(e.target.value)}
                            />
                            <button className="action-btn btn-approve" style={{ padding: "4px 8px" }}
                              onClick={() => handleSaveTransferLimit(c.id)}>✓</button>
                            <button className="action-btn btn-reject" style={{ padding: "4px 8px" }}
                              onClick={() => setEditingLimitUserId(null)}>✗</button>
                          </div>
                        ) : (
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span>₹{account ? (account.transferLimit || 25000).toLocaleString() : "25,000"}</span>
                            <button
                              style={{ background: "none", border: "none", color: "var(--accent)", cursor: "pointer", fontSize: "0.8rem" }}
                              onClick={() => { setEditingLimitUserId(c.id); setNewLimitVal(account ? String(account.transferLimit) : "25000"); }}
                            >✏️</button>
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="action-btn-group">
                          {c.status !== "active" && (
                            <button className="action-btn btn-approve"
                              onClick={() => handleUpdateStatus(c.id, "active")}>
                              Approve
                            </button>
                          )}
                          {c.status !== "hold" && (
                            <button className="action-btn btn-hold"
                              onClick={() => handleUpdateStatus(c.id, "hold")}>
                              Hold
                            </button>
                          )}
                          {c.status !== "rejected" && (
                            <button className="action-btn btn-reject"
                              onClick={() => handleUpdateStatus(c.id, "rejected")}>
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Staff Section */}
      <div className="dashboard-panel">
        <h2 className="panel-title">Manage Bank Employees</h2>

        <form className="admin-form" onSubmit={handleAddEmployee}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input className="form-input" placeholder="e.g. Ramesh Kumar"
              value={empName} onChange={e => setEmpName(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input className="form-input" type="email" placeholder="e.g. ramesh@ccbank.com"
              value={empEmail} onChange={e => setEmpEmail(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input className="form-input" type="password" placeholder="e.g. Temp@12345"
              value={empPassword} onChange={e => setEmpPassword(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input className="form-input" placeholder="e.g. 9876543210"
              value={empPhone} onChange={e => setEmpPhone(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Designation</label>
            <input className="form-input" placeholder="e.g. Loan Officer"
              value={empDesignation} onChange={e => setEmpDesignation(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Branch</label>
            <input className="form-input" placeholder="e.g. Chennai"
              value={empBranch} onChange={e => setEmpBranch(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Annual Salary (₹)</label>
            <input className="form-input" type="number" placeholder="e.g. 600000"
              value={empSalary} onChange={e => setEmpSalary(e.target.value)} />
          </div>

          {formError   && <div className="error-message" style={{ gridColumn: "1 / -1" }}>{formError}</div>}
          {formSuccess && <div style={{ color: "var(--success)", gridColumn: "1 / -1", marginBottom: 12 }}>{formSuccess}</div>}

          <div className="form-actions" style={{ gridColumn: "span 3" }}>
            <button className="btn-submit" type="submit" disabled={actionLoading}>
              {actionLoading ? "Registering Staff..." : "Add Employee"}
            </button>
          </div>
        </form>

        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th><th>Name</th><th>Email</th>
                <th>Designation</th><th>Branch</th><th>Salary (Annual)</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.length === 0 ? (
                <tr><td colSpan="7" style={{ textAlign: "center" }}>No employees found.</td></tr>
              ) : (
                employees.map(emp => (
                  <tr key={emp.id}>
                    <td><code>{emp.employeeId}</code></td>
                    <td><strong>{emp.name}</strong></td>
                    <td>{emp.email}</td>
                    <td>{emp.designation}</td>
                    <td>{emp.branch}</td>
                    <td>₹{Number(emp.salary || 0).toLocaleString()}</td>
                    <td>
                      <button className="action-btn btn-reject" onClick={() => handleDeleteEmployee(emp.id)}>
                        Remove
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
