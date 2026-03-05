import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import { authAPI } from '../api/services';

const DEMO_ACCOUNTS = [
    { label: 'Super Admin', email: 'superadmin@visionattend.com', password: 'Admin@2026' },
    { label: 'Admin', email: 'priya@visionattend.com', password: 'Admin@2026' },
    { label: 'Teacher', email: 'amit.joshi@visionattend.com', password: 'Teacher@2026' },
    { label: 'Student', email: 'arjun@student.com', password: 'Student@2026' },
];

const LoginPage = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const { setAuth } = useAuthStore();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const { data } = await authAPI.login(email, password);
            setAuth(data.data.user, data.data.accessToken, data.data.refreshToken);
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
        } finally {
            setLoading(false);
        }
    };

    const fillDemo = (account) => {
        setEmail(account.email);
        setPassword(account.password);
        setError('');
    };

    return (
        <div className="login-page">
            <div className="login-card">
                <div className="login-logo">
                    <div className="login-logo-icon">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0A0C12" strokeWidth="2.5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18" />
                        </svg>
                    </div>
                    <div>
                        <div style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: 20, letterSpacing: '-0.02em' }}>
                            VisionAttend
                        </div>
                        <div style={{ color: 'var(--text-ghost)', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                            Face Recognition Attendance
                        </div>
                    </div>
                </div>

                <form className="login-form" onSubmit={handleLogin}>
                    {error && <div className="login-error">{error}</div>}

                    <div className="login-field">
                        <label className="login-label">Email Address</label>
                        <input
                            type="email"
                            className="login-input"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="login-field">
                        <label className="login-label">Password</label>
                        <input
                            type="password"
                            className="login-input"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button type="submit" className="login-btn" disabled={loading}>
                        {loading ? 'Signing in...' : 'Sign In'}
                    </button>
                </form>

                <div className="login-demo">
                    <div className="login-demo-title">Quick Demo Login</div>
                    <div className="login-demo-grid">
                        {DEMO_ACCOUNTS.map((acc) => (
                            <button key={acc.label} className="login-demo-btn" onClick={() => fillDemo(acc)}>
                                {acc.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
