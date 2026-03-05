import { useState, useEffect } from 'react';
import Icon from '../components/common/Icon';
import Avatar from '../components/common/Avatar';
import Loader from '../components/common/Loader';
import { usersAPI } from '../api/services';

const UsersPage = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all');
    const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({
        name: '', email: '', password: '', role: 'student', rollNumber: '', phone: '',
    });

    useEffect(() => {
        fetchUsers();
    }, [search, filter, pagination.page]);

    const fetchUsers = async () => {
        try {
            const params = { page: pagination.page, limit: 20 };
            if (search) params.search = search;
            if (filter !== 'all') params.role = filter;

            const { data } = await usersAPI.getAll(params);
            setUsers(data.data || []);
            setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
        } catch (err) {
            console.error('Users fetch error:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        try {
            await usersAPI.create({ ...formData, password: formData.password || 'VisionAttend@2026' });
            setShowModal(false);
            setFormData({ name: '', email: '', password: '', role: 'student', rollNumber: '', phone: '' });
            fetchUsers();
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to create user');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Deactivate this user?')) return;
        try {
            await usersAPI.delete(id);
            fetchUsers();
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to delete user');
        }
    };

    if (loading) return <Loader text="Loading users..." />;

    return (
        <div>
            {/* Toolbar */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 20, alignItems: 'center' }}>
                <div className="input-with-icon" style={{ flex: 1 }}>
                    <div className="input-icon"><Icon name="search" size={16} /></div>
                    <input
                        className="input"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search users..."
                        style={{ paddingLeft: 38 }}
                    />
                </div>
                {['all', 'student', 'teacher', 'admin'].map((r) => (
                    <button key={r} className={`btn btn-sm ${filter === r ? 'btn-cyan' : 'btn-ghost'}`} onClick={() => setFilter(r)} style={{ textTransform: 'capitalize' }}>
                        {r}
                    </button>
                ))}
                <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                    <Icon name="plus" size={15} /> Add User
                </button>
            </div>

            {/* Table */}
            <div className="data-table-container">
                <table className="data-table">
                    <thead>
                        <tr>
                            {['User', 'Roll / ID', 'Department', 'Role', 'Attendance', 'Face', 'Actions'].map((h) => (
                                <th key={h}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((u) => (
                            <tr key={u._id}>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <Avatar name={u.name} size={32} />
                                        <div>
                                            <div style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600 }}>{u.name}</div>
                                            <div style={{ color: 'var(--text-ghost)', fontSize: 11 }}>{u.email}</div>
                                        </div>
                                    </div>
                                </td>
                                <td style={{ color: 'var(--text-dim)', fontSize: 12, fontFamily: 'monospace' }}>{u.rollNumber || u.employeeId || '-'}</td>
                                <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{u.department?.name || '-'}</td>
                                <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <div style={{ flex: 1, height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 4, overflow: 'hidden', maxWidth: 80 }}>
                                            <div style={{
                                                height: '100%',
                                                width: `${u.attendanceStats?.percentage || 0}%`,
                                                background: (u.attendanceStats?.percentage || 0) >= 85 ? 'var(--green)' : (u.attendanceStats?.percentage || 0) >= 70 ? 'var(--yellow)' : 'var(--red)',
                                                borderRadius: 4,
                                            }} />
                                        </div>
                                        <span style={{ color: 'var(--text-muted)', fontSize: 12, fontFamily: 'monospace' }}>{u.attendanceStats?.percentage || 0}%</span>
                                    </div>
                                </td>
                                <td>
                                    <span style={{ color: u.faceEnrolled ? 'var(--green)' : 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                                        <Icon name={u.faceEnrolled ? 'check' : 'x'} size={14} />
                                        {u.faceEnrolled ? 'Enrolled' : 'Pending'}
                                    </span>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', gap: 6 }}>
                                        <button className="btn btn-sm btn-cyan">Edit</button>
                                        <button className="btn btn-sm btn-purple" onClick={() => window.location.href = `/enroll?userId=${u._id}`}>Enroll</button>
                                        <button className="btn btn-sm btn-danger" style={{ padding: '5px 8px' }} onClick={() => handleDelete(u._id)}>
                                            <Icon name="trash" size={12} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 20 }}>
                    {Array.from({ length: pagination.pages }, (_, i) => (
                        <button key={i} className={`btn btn-sm ${pagination.page === i + 1 ? 'btn-cyan' : 'btn-ghost'}`}
                            onClick={() => setPagination((p) => ({ ...p, page: i + 1 }))}>
                            {i + 1}
                        </button>
                    ))}
                </div>
            )}

            {/* Create User Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <div className="modal-title">Add New User</div>
                            <button className="modal-close" onClick={() => setShowModal(false)}>
                                <Icon name="x" size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                            <input className="input" placeholder="Full Name" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                            <input className="input" type="email" placeholder="Email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                            <input className="input" type="password" placeholder="Password (default: VisionAttend@2026)" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} />
                            <select className="select" style={{ width: '100%' }} value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })}>
                                <option value="student">Student</option>
                                <option value="teacher">Teacher</option>
                                <option value="admin">Admin</option>
                            </select>
                            <input className="input" placeholder="Roll Number / Employee ID" value={formData.rollNumber} onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })} />
                            <input className="input" placeholder="Phone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
                            <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                                <Icon name="plus" size={16} /> Create User
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UsersPage;
