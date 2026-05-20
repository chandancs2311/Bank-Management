// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

// Auth Pages
import Login    from "./pages/Login";
import Register from "./pages/Register";

// Landing
import Home from "./Home";

// Admin Pages
import AdminDashboard    from "./pages/admin/AdminDashboard";
import AdminUsers        from "./pages/admin/Users";
import AdminTransactions from "./pages/admin/Transactions";
import AdminLoans        from "./pages/admin/Loans";
import AdminEmployees    from "./pages/Adminemployees";
import AdminBranches     from "./pages/Adminbranches";

// Employee Pages
import EmployeeDashboard from "./pages/employee/EmployeeDashboard";
import EmployeeCustomers from "./pages/employee/Customers";

// User Pages
import UserDashboard from "./pages/user/UserDashboard";
import UserTransfer  from "./pages/user/Transfer";
import UserLoans     from "./pages/user/Loans";
import UserCards     from "./pages/user/Cards";
import UserHistory   from "./pages/user/History";
import UserPortfolio from "./pages/user/UserDashboard";

// Layout + Guards
import DashboardLayout from "./components/DashboardLayout";
import { ProtectedRoute, AdminRoute, EmployeeRoute, UserRoute } from "./components/ProtectedRoute";

// Global styles
import "./styles/index.css";
import "./styles/theme.css";
import "./styles/auth.css";
import "./styles/dashboard.css";

function LoadingScreen() {
  return (
    <div className="app-loader">
      <div className="loader-logo">CC</div>
      <div className="loader-spinner" />
      <p>Loading CC Bank…</p>
    </div>
  );
}

function RoleRedirect() {
  const { userData } = useAuth();
  if (userData?.role === "admin")    return <Navigate to="/admin"    replace />;
  if (userData?.role === "employee") return <Navigate to="/employee" replace />;
  return <Navigate to="/user" replace />;
}

export default function App() {
  const { loading } = useAuth();
  if (loading) return <LoadingScreen />;

  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/"         element={<Home />} />
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected shell */}
        <Route element={<ProtectedRoute />}>

          {/* Admin */}
          <Route path="/admin" element={<AdminRoute><DashboardLayout role="admin" /></AdminRoute>}>
            <Route index           element={<AdminDashboard />} />
            <Route path="users"        element={<AdminUsers />} />
            <Route path="employees"    element={<AdminEmployees />} />
            <Route path="transactions" element={<AdminTransactions />} />
            <Route path="loans"        element={<AdminLoans />} />
            <Route path="branches"     element={<AdminBranches />} />
          </Route>

          {/* Employee */}
          <Route path="/employee" element={<EmployeeRoute><DashboardLayout role="employee" /></EmployeeRoute>}>
            <Route index             element={<EmployeeDashboard />} />
            <Route path="customers"  element={<EmployeeCustomers />} />
          </Route>

          {/* Customer */}
          <Route path="/user" element={<UserRoute><DashboardLayout role="customer" /></UserRoute>}>
            <Route index             element={<UserDashboard />} />
            <Route path="transfer"   element={<UserTransfer />} />
            <Route path="history"    element={<UserHistory />} />
            <Route path="loans"      element={<UserLoans />} />
            <Route path="cards"      element={<UserCards />} />
            <Route path="portfolio"  element={<UserPortfolio />} />
          </Route>

          {/* Role-based catch-all */}
          <Route path="/dashboard" element={<RoleRedirect />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}