import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import useAuthStore from './store/authStore';
import Sidebar from './components/common/Sidebar';
import Topbar from './components/common/Topbar';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import LivePage from './pages/LivePage';
import AttendancePage from './pages/AttendancePage';
import UsersPage from './pages/UsersPage';
import EnrollPage from './pages/EnrollPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';
import AuditPage from './pages/AuditPage';
import MyAttendancePage from './pages/MyAttendancePage';
import SuperAdminPage from './pages/SuperAdminPage';
import { PERMISSIONS } from './constants/roles';
import './index.css';

// Protected route wrapper
const ProtectedRoute = ({ children, requiredPermission }) => {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (requiredPermission) {
    const allowed = PERMISSIONS[user?.role] || [];
    if (!allowed.includes(requiredPermission)) {
      return <Navigate to="/" replace />;
    }
  }

  return children;
};

// Page title mapping
const PAGE_MAP = {
  '/': { title: 'Dashboard', page: 'dashboard' },
  '/live': { title: 'Live Detection', page: 'live' },
  '/attendance': { title: 'Attendance History', page: 'history' },
  '/users': { title: 'User Management', page: 'users' },
  '/enroll': { title: 'Face Enrollment', page: 'enroll' },
  '/reports': { title: 'Reports & Analytics', page: 'reports' },
  '/settings': { title: 'Settings', page: 'settings' },
  '/audit': { title: 'Audit Log', page: 'audit' },
  '/superadmin': { title: 'Super Admin Console', page: 'superadmin' },
  '/my-attendance': { title: 'My Attendance', page: 'my_attendance' },
};

const AppLayout = () => {
  const location = useLocation();
  const { title, page } = PAGE_MAP[location.pathname] || { title: 'Dashboard', page: 'dashboard' };

  return (
    <div className="app-layout">
      <Sidebar activePage={page} />
      <div className="main-content">
        <Topbar title={title} />
        <div className="page-content animate-fade-in">
          <Routes>
            <Route path="/" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
            <Route path="/live" element={<ProtectedRoute requiredPermission="live"><LivePage /></ProtectedRoute>} />
            <Route path="/attendance" element={<ProtectedRoute requiredPermission="history"><AttendancePage /></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute requiredPermission="users"><UsersPage /></ProtectedRoute>} />
            <Route path="/enroll" element={<ProtectedRoute requiredPermission="enroll"><EnrollPage /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute requiredPermission="reports"><ReportsPage /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute requiredPermission="settings"><SettingsPage /></ProtectedRoute>} />
            <Route path="/audit" element={<ProtectedRoute requiredPermission="audit"><AuditPage /></ProtectedRoute>} />
            <Route path="/superadmin" element={<ProtectedRoute requiredPermission="superadmin"><SuperAdminPage /></ProtectedRoute>} />
            <Route path="/my-attendance" element={<ProtectedRoute requiredPermission="my_attendance"><MyAttendancePage /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#111318',
            color: '#E5E7EB',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '12px',
            fontSize: '13px',
          },
        }}
      />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/*" element={<AppLayout />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
