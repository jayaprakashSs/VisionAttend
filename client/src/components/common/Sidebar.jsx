import { useNavigate } from 'react-router-dom';
import Icon from './Icon';
import Avatar from './Avatar';
import useAuthStore from '../../store/authStore';
import { PERMISSIONS } from '../../constants/roles';
import { authAPI } from '../../api/services';

const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', path: '/' },
    { id: 'live', label: 'Live Detection', icon: 'camera', path: '/live' },
    { id: 'history', label: 'Attendance', icon: 'history', path: '/attendance' },
    { id: 'users', label: 'Users', icon: 'users', path: '/users' },
    { id: 'enroll', label: 'Enroll Face', icon: 'enroll', path: '/enroll' },
    { id: 'reports', label: 'Reports', icon: 'reports', path: '/reports' },
    { id: 'settings', label: 'Settings', icon: 'settings', path: '/settings' },
    { id: 'audit', label: 'Audit Log', icon: 'audit', path: '/audit' },
    { id: 'superadmin', label: 'Super Admin', icon: 'settings', path: '/superadmin' },
    { id: 'my_attendance', label: 'My Attendance', icon: 'my_attendance', path: '/my-attendance' },
];

const Sidebar = ({ activePage }) => {
    const navigate = useNavigate();
    const { user, logout: logoutStore } = useAuthStore();

    const allowed = PERMISSIONS[user?.role] || [];
    const filtered = navItems.filter((n) => allowed.includes(n.id));

    const handleLogout = async () => {
        try {
            await authAPI.logout();
        } catch {
            // ignore
        }
        logoutStore();
        navigate('/login');
    };

    return (
        <div className="sidebar">
            {/* Logo */}
            <div className="sidebar-logo">
                <div className="sidebar-logo-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0A0C12" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18" />
                    </svg>
                </div>
                <div>
                    <div style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: 14, letterSpacing: '-0.01em' }}>
                        VisionAttend
                    </div>
                    <div style={{ color: 'var(--text-ghost)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                        Attendance AI
                    </div>
                </div>
            </div>

            {/* Role Badge */}
            <div className="sidebar-role">
                <div className="sidebar-role-badge">
                    <div className="sidebar-role-dot" />
                    <span className="sidebar-role-text">{user?.role?.replace('_', ' ')}</span>
                </div>
            </div>

            {/* Nav */}
            <nav className="sidebar-nav">
                {filtered.map((item) => {
                    const isActive = activePage === item.id;
                    return (
                        <button
                            key={item.id}
                            className={`sidebar-nav-btn ${isActive ? 'active' : ''}`}
                            onClick={() => navigate(item.path)}
                        >
                            <Icon name={item.icon} size={17} />
                            <span>{item.label}</span>
                            {isActive && (
                                <div style={{
                                    marginLeft: 'auto', width: 3, height: 3, borderRadius: '50%', background: 'var(--cyan)',
                                }} />
                            )}
                        </button>
                    );
                })}
            </nav>

            {/* User Footer */}
            <div className="sidebar-footer">
                <div className="sidebar-user">
                    <Avatar name={user?.name || 'U'} size={34} />
                    <div className="sidebar-user-info">
                        <div className="sidebar-user-name">{user?.name}</div>
                        <div className="sidebar-user-dept">{user?.department?.name || user?.role}</div>
                    </div>
                    <button onClick={handleLogout} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-ghost)', padding: 4 }}>
                        <Icon name="logout" size={15} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Sidebar;
