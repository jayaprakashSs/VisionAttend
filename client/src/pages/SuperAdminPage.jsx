import { useState, useEffect } from 'react';
import Icon from '../components/common/Icon';
import { superAdminAPI, departmentsAPI } from '../api/services';
import toast from 'react-hot-toast';

const SuperAdminPage = () => {
    const [activeTab, setActiveTab] = useState('orgs');
    const [orgs, setOrgs] = useState([]);
    const [sites, setSites] = useState([]);
    const [depts, setDepts] = useState([]);
    const [loading, setLoading] = useState(false);

    // Form states
    const [orgForm, setOrgForm] = useState({ name: '', code: '', address: '', contactEmail: '' });
    const [siteForm, setSiteForm] = useState({ name: '', code: '', organizationId: '', location: '' });
    const [userForm, setUserForm] = useState({
        name: '', email: '', password: '', role: 'admin',
        organization: '', site: '', department: '', rollNumber: '', employeeId: ''
    });

    useEffect(() => {
        loadOrgs();
        loadDepts();
    }, []);

    const loadOrgs = async () => {
        try {
            const { data } = await superAdminAPI.getOrgs();
            setOrgs(data.data || []);
        } catch {
            toast.error('Failed to load organizations');
        }
    };

    const loadDepts = async () => {
        try {
            const { data } = await departmentsAPI.getAll();
            setDepts(data.data || []);
        } catch {
            toast.error('Failed to load departments');
        }
    };

    const loadSites = async (orgId) => {
        if (!orgId) return;
        try {
            const { data } = await superAdminAPI.getSites(orgId);
            setSites(data.data || []);
        } catch {
            toast.error('Failed to load sites');
        }
    };

    const handleCreateOrg = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await superAdminAPI.createOrg(orgForm);
            toast.success('Organization created');
            setOrgForm({ name: '', code: '', address: '', contactEmail: '' });
            loadOrgs();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to create organization');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateSite = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await superAdminAPI.createSite(siteForm);
            toast.success('Site created');
            setSiteForm({ name: '', code: '', organizationId: siteForm.organizationId, location: '' });
            loadSites(siteForm.organizationId);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to create site');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await superAdminAPI.createUser(userForm);
            toast.success('User created successfully');
            setUserForm({
                name: '', email: '', password: '', role: 'admin',
                organization: '', site: '', department: '', rollNumber: '', employeeId: ''
            });
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to create user');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="animate-fade-in">
            <div style={{ marginBottom: 28 }}>
                <h1 style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: 24, marginBottom: 8 }}>Super Admin Console</h1>
                <p style={{ color: 'var(--text-ghost)' }}>Manage enterprise structure, locations, and global user access.</p>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 32, padding: 4, background: 'var(--bg-secondary)', borderRadius: 12, width: 'fit-content' }}>
                <button
                    className={`btn ${activeTab === 'orgs' ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setActiveTab('orgs')}
                    style={{ padding: '8px 20px', borderRadius: 10 }}
                >Organizations</button>
                <button
                    className={`btn ${activeTab === 'sites' ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setActiveTab('sites')}
                    style={{ padding: '8px 20px', borderRadius: 10 }}
                >Sites & Locations</button>
                <button
                    className={`btn ${activeTab === 'users' ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setActiveTab('users')}
                    style={{ padding: '8px 20px', borderRadius: 10 }}
                >Administrative Users</button>
            </div>

            <div className="grid-2">
                {/* Form Section */}
                <div className="chart-card">
                    {activeTab === 'orgs' && (
                        <form onSubmit={handleCreateOrg} className="login-form">
                            <h3 style={{ color: 'var(--text-primary)', marginBottom: 20 }}>Create New Organization</h3>
                            <div className="login-field"><label className="login-label">Name</label>
                                <input className="input" placeholder="e.g. Acme Corporation" required value={orgForm.name} onChange={e => setOrgForm({ ...orgForm, name: e.target.value })} />
                            </div>
                            <div className="login-field"><label className="login-label">Org Code (Unique)</label>
                                <input className="input" placeholder="e.g. ACME" required value={orgForm.code} onChange={e => setOrgForm({ ...orgForm, code: e.target.value })} />
                            </div>
                            <div className="login-field"><label className="login-label">Contact Email</label>
                                <input className="input" type="email" value={orgForm.contactEmail} onChange={e => setOrgForm({ ...orgForm, contactEmail: e.target.value })} />
                            </div>
                            <button className="btn btn-primary" type="submit" disabled={loading} style={{ marginTop: 12 }}>
                                {loading ? 'Creating...' : 'Register Organization'}
                            </button>
                        </form>
                    )}

                    {activeTab === 'sites' && (
                        <form onSubmit={handleCreateSite} className="login-form">
                            <h3 style={{ color: 'var(--text-primary)', marginBottom: 20 }}>Add Site/Branch</h3>
                            <div className="login-field"><label className="login-label">Parent Organization</label>
                                <select className="input" required value={siteForm.organizationId} onChange={e => {
                                    setSiteForm({ ...siteForm, organizationId: e.target.value });
                                    loadSites(e.target.value);
                                }}>
                                    <option value="">Select Organization...</option>
                                    {orgs.map(o => <option key={o._id} value={o._id}>{o.name}</option>)}
                                </select>
                            </div>
                            <div className="login-field"><label className="login-label">Site Name</label>
                                <input className="input" placeholder="e.g. Silicon Valley Branch" required value={siteForm.name} onChange={e => setSiteForm({ ...siteForm, name: e.target.value })} />
                            </div>
                            <div className="login-field"><label className="login-label">Site Code</label>
                                <input className="input" placeholder="e.g. SVLB" required value={siteForm.code} onChange={e => setSiteForm({ ...siteForm, code: e.target.value })} />
                            </div>
                            <button className="btn btn-primary" type="submit" disabled={loading} style={{ marginTop: 12 }}>
                                Add Location
                            </button>
                        </form>
                    )}

                    {activeTab === 'users' && (
                        <form onSubmit={handleCreateUser} className="login-form">
                            <h3 style={{ color: 'var(--text-primary)', marginBottom: 20 }}>Central User Creation</h3>
                            <div className="grid-2" style={{ gap: 12 }}>
                                <div className="login-field"><label className="login-label">Full Name</label>
                                    <input className="input" required value={userForm.name} onChange={e => setUserForm({ ...userForm, name: e.target.value })} />
                                </div>
                                <div className="login-field"><label className="login-label">Email Address</label>
                                    <input className="input" type="email" required value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} />
                                </div>
                            </div>
                            <div className="login-field"><label className="login-label">Temporary Password</label>
                                <input className="input" type="password" required value={userForm.password} onChange={e => setUserForm({ ...userForm, password: e.target.value })} />
                            </div>
                            <div className="grid-2" style={{ gap: 12 }}>
                                <div className="login-field"><label className="login-label">Role</label>
                                    <select className="input" value={userForm.role} onChange={e => setUserForm({ ...userForm, role: e.target.value })}>
                                        <option value="admin">Site Admin</option>
                                        <option value="teacher">Teacher/Manager</option>
                                        <option value="student">Student/Employee</option>
                                    </select>
                                </div>
                                <div className="login-field"><label className="login-label">Organization</label>
                                    <select className="input" required value={userForm.organization} onChange={e => {
                                        setUserForm({ ...userForm, organization: e.target.value });
                                        loadSites(e.target.value);
                                    }}>
                                        <option value="">Select...</option>
                                        {orgs.map(o => <option key={o._id} value={o._id}>{o.name}</option>)}
                                    </select>
                                </div>
                            </div>
                            {userForm.organization && (
                                <div className="grid-2" style={{ gap: 12 }}>
                                    <div className="login-field"><label className="login-label">Site</label>
                                        <select className="input" required value={userForm.site} onChange={e => setUserForm({ ...userForm, site: e.target.value })}>
                                            <option value="">Select Site...</option>
                                            {sites.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                                        </select>
                                    </div>
                                    <div className="login-field"><label className="login-label">Department</label>
                                        <select className="input" value={userForm.department} onChange={e => setUserForm({ ...userForm, department: e.target.value })}>
                                            <option value="">N/A</option>
                                            {depts.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                                        </select>
                                    </div>
                                </div>
                            )}
                            <button className="btn btn-primary" type="submit" disabled={loading} style={{ marginTop: 8 }}>
                                Create User Login
                            </button>
                        </form>
                    )}
                </div>

                {/* List Section */}
                <div className="chart-card">
                    {activeTab === 'orgs' && (
                        <div>
                            <h3 style={{ color: 'var(--text-primary)', marginBottom: 20 }}>Existing Organizations</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                {orgs.map(o => (
                                    <div key={o._id} style={{ background: 'rgba(255,255,255,0.03)', padding: 16, borderRadius: 12, border: '1px solid var(--border)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{o.name} <span style={{ color: 'var(--cyan)', fontSize: 10 }}>({o.code})</span></div>
                                            <div className="badge badge-admin">Active</div>
                                        </div>
                                        <div style={{ marginTop: 12, fontSize: 11, color: 'var(--text-ghost)', fontFamily: 'monospace', wordBreak: 'break-all', background: '#000', padding: 8, borderRadius: 6 }}>
                                            API KEY: {o.apiKey}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {activeTab === 'sites' && (
                        <div>
                            <h3 style={{ color: 'var(--text-primary)', marginBottom: 20 }}>Sites for Selected Org</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                {sites.length === 0 ? (
                                    <div style={{ color: 'var(--text-invisible)', textAlign: 'center', padding: 40 }}>Select an organization to view locations</div>
                                ) : (
                                    sites.map(s => (
                                        <div key={s._id} style={{ background: 'rgba(255,255,255,0.03)', padding: 16, borderRadius: 12, border: '1px solid var(--border)' }}>
                                            <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{s.name}</div>
                                            <div style={{ fontSize: 12, color: 'var(--text-ghost)' }}>Code: {s.code}</div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SuperAdminPage;
