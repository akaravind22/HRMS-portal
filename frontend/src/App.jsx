import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Layout
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import Loading from './components/Loading';

// Pages
import Login from './pages/Login';
import EmployeeDashboard from './pages/EmployeeDashboard';
import WorkLogForm from './pages/WorkLogForm';
import MyWorkLogs from './pages/MyWorkLogs';
import ManagerDashboard from './pages/ManagerDashboard';
import Approvals from './pages/Approvals';
import ApprovalHistory from './pages/ApprovalHistory';
import HRDashboard from './pages/HRDashboard';
import Employees from './pages/Employees';
import Projects from './pages/Projects';
import Reports from './pages/Reports';
import Profile from './pages/Profile';

export const App = () => {
  const { isAuthenticated, role, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loading text="Starting HRMS Portal..." />
      </div>
    );
  }

  // Helper to determine home dashboard based on role
  const getHomeRoute = () => {
    if (!isAuthenticated) return '/login';
    if (role === 'hr_admin') return '/hr/dashboard';
    if (role === 'manager') return '/manager/dashboard';
    return '/dashboard';
  };

  return (
    <Routes>
      {/* Public Route */}
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to={getHomeRoute()} replace /> : <Login />}
      />

      {/* Root Redirection */}
      <Route path="/" element={<Navigate to={getHomeRoute()} replace />} />

      {/* Protected Routes inside DashboardLayout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          {/* Universal Profile */}
          <Route path="/profile" element={<Profile />} />

          {/* Employee Routes (Accessible by employee & manager & hr_admin) */}
          <Route path="/dashboard" element={<EmployeeDashboard />} />
          <Route path="/worklogs" element={<MyWorkLogs />} />
          <Route path="/worklogs/new" element={<WorkLogForm />} />
          <Route path="/worklogs/edit/:id" element={<WorkLogForm />} />

          {/* Manager Specific Routes */}
          <Route element={<ProtectedRoute allowedRoles={['manager', 'hr_admin']} />}>
            <Route path="/manager/dashboard" element={<ManagerDashboard />} />
            <Route path="/manager/approvals" element={<Approvals />} />
            <Route path="/manager/approval-history" element={<ApprovalHistory />} />
            <Route path="/manager/team-logs" element={<MyWorkLogs />} />
            <Route path="/manager/team_logs" element={<MyWorkLogs />} />
            <Route path="/manager/team logs" element={<MyWorkLogs />} />
            <Route path="/manager/teamlogs" element={<MyWorkLogs />} />
            <Route path="/manager/reports" element={<Reports />} />
          </Route>

          {/* HR Admin Specific Routes */}
          <Route element={<ProtectedRoute allowedRoles={['hr_admin']} />}>
            <Route path="/hr/dashboard" element={<HRDashboard />} />
            <Route path="/hr/employees" element={<Employees />} />
            <Route path="/hr/worklogs" element={<MyWorkLogs />} />
            <Route path="/hr/approvals" element={<Approvals />} />
            <Route path="/hr/approval-history" element={<ApprovalHistory />} />
            <Route path="/hr/reports" element={<Reports />} />
            <Route path="/hr/projects" element={<Projects />} />
          </Route>
        </Route>
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to={getHomeRoute()} replace />} />
    </Routes>
  );
};

export default App;
