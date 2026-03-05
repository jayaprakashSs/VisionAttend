import { useState, useEffect } from 'react';
import {
    AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
    ResponsiveContainer, Cell, PieChart, Pie,
} from 'recharts';
import Icon from '../components/common/Icon';
import Avatar from '../components/common/Avatar';
import Loader from '../components/common/Loader';
import { attendanceAPI } from '../api/services';

const StatCard = ({ label, value, sub, color, icon }) => (
    <div className="stat-card">
        <div className="stat-card-glow" style={{ background: `linear-gradient(90deg, ${color}00, ${color}, ${color}00)` }} />
        <div className="stat-card-body">
            <div>
                <div className="stat-card-label">{label}</div>
                <div className="stat-card-value">{value}</div>
                {sub && <div className="stat-card-sub">{sub}</div>}
            </div>
            <div className="stat-card-icon" style={{ background: color + '18', color }}>
                <Icon name={icon} size={20} />
            </div>
        </div>
    </div>
);

const DashboardPage = () => {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchAnalytics();
    }, []);

    const fetchAnalytics = async () => {
        try {
            const { data } = await attendanceAPI.getAnalytics();
            setAnalytics(data.data);
        } catch (err) {
            console.error('Analytics fetch error:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <Loader text="Loading dashboard..." />;

    const today = analytics?.today || {};
    const weeklyData = analytics?.weeklyData || [];
    const trendData = analytics?.trendData || [];
    const deptData = analytics?.deptData || [];
    const recentDetections = analytics?.recentDetections || [];

    return (
        <div className="flex-col" style={{ gap: 20 }}>
            {/* Stats */}
            <div className="grid-4">
                <StatCard label="Today Present" value={today.present || 0} sub={`of ${today.totalEnrolled || 0} enrolled`} color="#6EE7F7" icon="check" />
                <StatCard label="Absent Today" value={today.absent || 0} sub={`${today.totalEnrolled > 0 ? Math.round((today.absent / today.totalEnrolled) * 100) : 0}% absence rate`} color="#F87171" icon="x" />
                <StatCard label="Late Arrivals" value={today.late || 0} sub={`avg ${today.avgLateMinutes || 0}min late`} color="#FCD34D" icon="history" />
                <StatCard label="Overall Rate" value={`${analytics?.overallRate || 0}%`} sub="last 30 days" color="#34D399" icon="reports" />
            </div>

            {/* Charts */}
            <div className="grid-3">
                {/* Weekly */}
                <div className="chart-card">
                    <div className="chart-title">Weekly Overview</div>
                    <div className="chart-subtitle">Present / Absent / Late</div>
                    <ResponsiveContainer width="100%" height={180}>
                        <BarChart data={weeklyData} barCategoryGap="30%">
                            <XAxis dataKey="day" tick={{ fill: '#4B5563', fontSize: 11 }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fill: '#4B5563', fontSize: 10 }} axisLine={false} tickLine={false} />
                            <Tooltip contentStyle={{ background: '#111318', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#E5E7EB', fontSize: 12 }} />
                            <Bar dataKey="present" fill="#6EE7F7" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="absent" fill="#F87171" opacity={0.6} radius={[4, 4, 0, 0]} />
                            <Bar dataKey="late" fill="#FCD34D" opacity={0.6} radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Trend */}
                <div className="chart-card">
                    <div className="chart-title">Attendance Trend</div>
                    <div className="chart-subtitle">6-month rolling rate %</div>
                    <ResponsiveContainer width="100%" height={180}>
                        <AreaChart data={trendData}>
                            <defs>
                                <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#6EE7F7" stopOpacity={0.25} />
                                    <stop offset="95%" stopColor="#6EE7F7" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <XAxis dataKey="month" tick={{ fill: '#4B5563', fontSize: 11 }} axisLine={false} tickLine={false} />
                            <YAxis domain={[0, 100]} tick={{ fill: '#4B5563', fontSize: 10 }} axisLine={false} tickLine={false} />
                            <Tooltip contentStyle={{ background: '#111318', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#E5E7EB', fontSize: 12 }} />
                            <Area type="monotone" dataKey="rate" stroke="#6EE7F7" strokeWidth={2} fill="url(#trendGrad)" dot={{ fill: '#6EE7F7', strokeWidth: 0, r: 4 }} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* Department Pie */}
                <div className="chart-card">
                    <div className="chart-title">By Department</div>
                    <div className="chart-subtitle">Attendance %</div>
                    {deptData.length > 0 ? (
                        <>
                            <div style={{ display: 'flex', justifyContent: 'center' }}>
                                <PieChart width={140} height={140}>
                                    <Pie data={deptData} cx={65} cy={65} innerRadius={40} outerRadius={65} dataKey="value" paddingAngle={3}>
                                        {deptData.map((d, i) => <Cell key={i} fill={d.color} opacity={0.85} />)}
                                    </Pie>
                                    <Tooltip contentStyle={{ background: '#111318', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 12 }} />
                                </PieChart>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                                {deptData.map((d) => (
                                    <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <div style={{ width: 8, height: 8, borderRadius: 2, background: d.color, flexShrink: 0 }} />
                                        <span style={{ color: '#9CA3AF', fontSize: 12, flex: 1 }}>{d.name}</span>
                                        <span style={{ color: '#E5E7EB', fontSize: 12, fontWeight: 700 }}>{d.value}%</span>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div style={{ color: 'var(--text-ghost)', fontSize: 13, textAlign: 'center', padding: 40 }}>No data yet</div>
                    )}
                </div>
            </div>

            {/* Recent Detections */}
            <div className="data-table-container">
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div className="chart-title" style={{ marginBottom: 0 }}>Today&apos;s Attendance</div>
                    <button className="btn btn-sm btn-cyan" onClick={() => window.location.href = '/attendance'}>View All →</button>
                </div>
                <table className="data-table">
                    <thead>
                        <tr>
                            {['Student', 'Roll', 'Time', 'Status', 'Confidence'].map((h) => (
                                <th key={h}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {recentDetections.length === 0 && (
                            <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-ghost)', padding: 32 }}>No attendance recorded today</td></tr>
                        )}
                        {recentDetections.map((d) => (
                            <tr key={d._id}>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <Avatar name={d.user?.name || 'U'} size={28} />
                                        <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{d.user?.name}</span>
                                    </div>
                                </td>
                                <td style={{ color: 'var(--text-ghost)', fontSize: 12, fontFamily: 'monospace' }}>{d.user?.rollNumber || '-'}</td>
                                <td style={{ color: 'var(--text-dim)', fontSize: 12 }}>{d.checkIn || '-'}</td>
                                <td>
                                    <span className={`badge badge-${d.status}`}>{d.status}</span>
                                </td>
                                <td style={{ color: 'var(--text-dim)', fontSize: 12, fontFamily: 'monospace' }}>
                                    {d.confidence ? `${d.confidence}%` : '-'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default DashboardPage;
