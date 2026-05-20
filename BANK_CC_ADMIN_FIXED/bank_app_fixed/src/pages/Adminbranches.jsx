// src/pages/admin/AdminBranches.jsx
import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { sharedDb } from "../firebase";
import "../styles/admin.css";

export default function AdminBranches() {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState("");

  useEffect(() => {
    async function load() {
      try {
        const snap = await getDocs(collection(sharedDb, "branches"));
        setBranches(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (e) {
        console.error("Branches load:", e.message);
        // Provide sample data if sharedDb doesn't have branches yet
        setBranches([
          { id: "1", ifsc: "CCBK0001001", branch: "Chennai Main",   city: "Chennai",   state: "Tamil Nadu",  address: "No. 1, Anna Salai, Chennai - 600002" },
          { id: "2", ifsc: "CCBK0001002", branch: "Mumbai Central", city: "Mumbai",    state: "Maharashtra", address: "10, MG Road, Mumbai - 400001" },
          { id: "3", ifsc: "CCBK0001003", branch: "Delhi Connaught",city: "New Delhi", state: "Delhi",       address: "5, Connaught Place, New Delhi - 110001" },
        ]);
      }
      setLoading(false);
    }
    load();
  }, []);

  const filtered = branches.filter(b =>
    search === "" ||
    b.ifsc?.toLowerCase().includes(search.toLowerCase()) ||
    b.branch?.toLowerCase().includes(search.toLowerCase()) ||
    b.city?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page-body">
      <div className="page-title">Branch Management</div>
      <div className="page-subtitle">IFSC codes and branch information</div>

      <div style={{ marginBottom: 20 }}>
        <input
          className="form-input"
          style={{ maxWidth: 320 }}
          placeholder="Search by IFSC, branch or city…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="tbl-card">
        <div className="card-header">
          <span className="card-title">CC Bank Branches</span>
          <span className="card-badge">{filtered.length} branches</span>
        </div>

        {loading ? (
          <div className="loading-wrap"><div className="cc-spinner" /></div>
        ) : (
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr><th>IFSC Code</th><th>Branch Name</th><th>City</th><th>State</th><th>Address</th></tr>
              </thead>
              <tbody>
                {filtered.map(b => (
                  <tr key={b.id}>
                    <td className="mono" style={{ fontWeight: 700, color: "var(--brand-red)" }}>{b.ifsc}</td>
                    <td style={{ fontWeight: 600 }}>{b.branch}</td>
                    <td>{b.city}</td>
                    <td>{b.state}</td>
                    <td style={{ fontSize: 13, color: "var(--text-muted)" }}>{b.address}</td>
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