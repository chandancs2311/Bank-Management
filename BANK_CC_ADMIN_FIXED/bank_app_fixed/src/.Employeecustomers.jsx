// src/pages/employee/EmployeeCustomers.jsx
import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase";

export default function EmployeeCustomers() {
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const snap = await getDocs(collection(db, "users"));
        setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(u => u.role === "customer"));
      } catch (e) {
        console.error(e.message);
      }
      setLoading(false);
    }
    load();
  }, []);

  return (
    <div className="page-body">
      <div className="page-title">Customer Accounts</div>
      <div className="page-subtitle">View customer information</div>

      <div className="tbl-card">
        <div className="card-header">
          <span className="card-title">Customers</span>
          <span className="card-badge">{users.length} accounts</span>
        </div>

        {loading ? (
          <div className="loading-wrap"><div className="cc-spinner" /></div>
        ) : (
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th>Email</th><th>Account No.</th><th>KYC</th><th>Status</th></tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>{u.fullName || "—"}</td>
                    <td className="mono">{u.email}</td>
                    <td className="mono">{u.accountNumber || "—"}</td>
                    <td><span className={`badge ${u.kycVerified ? "approved" : "pending"}`}>{u.kycVerified ? "Verified" : "Pending"}</span></td>
                    <td><span className={`badge ${u.status || "pending"}`}>{u.status || "pending"}</span></td>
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