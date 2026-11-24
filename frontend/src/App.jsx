
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

// Authentication
import Login from "./pages/auth/Login";

// Admin pages
import AdminDashboard from "./pages/admin/Dashboard";
import Assets from "./pages/admin/Assets";
import AddAsset from "./pages/admin/AddAsset";
import AssetDetails from "./pages/admin/AssetDetails";
import Licenses from "./pages/admin/Licenses";
import AddLicense from "./pages/admin/AddLicense";
import Employees from "./pages/admin/Employees";
import Alerts from "./pages/admin/Alerts";
import AuditLogs from "./pages/admin/AuditLogs";
import PendingRecovery from "./pages/admin/PendingRecovery";
import Issues from "./pages/admin/Issues";

// Employee pages
import EmployeeDashboard from "./pages/employee/Dashboard";
import MyAssets from "./pages/employee/MyAssets";
import MyLicenses from "./pages/employee/MyLicenses";
import ReportIssue from "./pages/employee/ReportIssue";

// Decide where the logged-in user should go.
function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return <p className="loading-message">Loading application...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === "ADMIN") {
    return <Navigate to="/admin" replace />;
  }

  if (user.role === "EMPLOYEE") {
    return <Navigate to="/employee" replace />;
  }

  return <Navigate to="/login" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Default route */}
        <Route path="/" element={<HomeRedirect />} />

        {/* Login route */}
        <Route path="/login" element={<Login />} />

        {/* Admin-only routes */}
        <Route element={<ProtectedRoute allowedRole="ADMIN" />}>
          <Route path="/admin" element={<AdminDashboard />} />

          <Route path="/admin/assets" element={<Assets />} />
          <Route path="/admin/assets/add" element={<AddAsset />} />
          <Route path="/admin/assets/:id" element={<AssetDetails />} />

          <Route path="/admin/licenses" element={<Licenses />} />
          <Route path="/admin/licenses/add" element={<AddLicense />} />

          <Route path="/admin/employees" element={<Employees />} />

          <Route path="/admin/alerts" element={<Alerts />} />

          <Route path="/admin/audit-logs" element={<AuditLogs />} />

          <Route path="/admin/recovery" element={<PendingRecovery />} />
          <Route path="/admin/issues" element={<Issues />}/>/
        </Route>

        {/* Employee-only routes */}
        <Route element={<ProtectedRoute allowedRole="EMPLOYEE" />}>
          <Route path="/employee" element={<EmployeeDashboard />} />

          <Route path="/employee/assets" element={<MyAssets />} />

          <Route path="/employee/licenses" element={<MyLicenses />} />

          <Route
            path="/employee/report-issue"
            element={<ReportIssue />}
          />
        </Route>

        {/* Unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
