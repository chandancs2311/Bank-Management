
// src/pages/admin/AdminEmployees.jsx
import { useEffect, useState } from "react";
import { collection, getDocs, doc, updateDoc } from "firebase/firestore";
import "../styles/admin.css";
import { db } from "../firebase";

export default function AdminEmployees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const snap = await getDocs(collection(db, "users"));
        setEmployees(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(u => u.role === "employee"));
      } catch (e) {
        console.error(e.message);
      }
      setLoading(false);
    }
    load();
  }, []);

  const setStatus = async (uid, status) => {
    await updateDoc(doc(db, "users", uid), { status });
    setEmployees(es => es.map(e => e.id === uid ? { ...e, status } : e));
  };

  return (
    <div className="page-body">
      <div className="page-title">Employee Management</div>
      <div className="page-subtitle">Manage bank employee accounts</div>

      <div className="tbl-card">
        <div className="card-header">
          <span className="card-title">Employees</span>
          <span className="card-badge">{employees.length} staff</span>
        </div>

        {loading ? (
          <div className="loading-wrap"><div className="cc-spinner" /></div>
        ) : employees.length === 0 ? (
          <div className="empty-wrap">
            <div className="empty-icon">🧑‍💼</div>
            <div className="empty-text">No employees found</div>
            <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 8 }}>
              Create employee accounts by registering with role "employee" in Firestore.
            </p>
          </div>
        ) : (
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th>Email</th><th>Phone</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {employees.map(e => (
                  <tr key={e.id}>
                    <td style={{ fontWeight: 600 }}>{e.fullName || "—"}</td>
                    <td className="mono">{e.email}</td>
                    <td>{e.phone || "—"}</td>
                    <td><span className={`badge ${e.status || "pending"}`}>{e.status || "pending"}</span></td>
                    <td>
                      <div className="action-row">
                        {e.status !== "approved" && <button className="btn btn-green btn-sm" onClick={() => setStatus(e.id, "approved")}>Activate</button>}
                        {e.status !== "hold"     && <button className="btn btn-amber btn-sm" onClick={() => setStatus(e.id, "hold")}>Suspend</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}