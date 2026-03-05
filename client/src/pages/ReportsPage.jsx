import { useState, useEffect } from 'react';
import Icon from '../components/common/Icon';
import Loader from '../components/common/Loader';
import { reportsAPI } from '../api/services';

const REPORT_TYPES = [
    { title: 'Daily Attendance Report', desc: 'Per-student attendance for any single date', icon: 'history', color: '#6EE7F7' },
    { title: 'Monthly Summary', desc: 'Month-wise attendance percentage by department', icon: 'reports', color: '#A78BFA' },
    { title: 'Absentee Report', desc: 'Students absent for 3+ consecutive days', icon: 'bell', color: '#FCD34D' },
    { title: 'Late Arrivals Log', desc: 'All late check-ins with timestamps', icon: 'history', color: '#34D399' },
    { title: 'Department Analytics', desc: 'Comparative analysis across departments', icon: 'dashboard', color: '#F87171' },
    { title: 'Individual Student Report', desc: 'Full attendance history for one student', icon: 'enroll', color: '#60A5FA' },
];

const ReportsPage = () => {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [dateRange, setDateRange] = useState({
        startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
    });

    useEffect(() => {
        fetchAnalytics();
    }, [dateRange]);

    const fetchAnalytics = async () => {
        try {
            const { data } = await reportsAPI.getAnalytics(dateRange);
            setAnalytics(data.data);
        } catch (err) {
            console.error('Report analytics error:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleExport = async (format) => {
        try {
            const { data } = await reportsAPI.exportReport({ ...dateRange, format });
            const url = URL.createObjectURL(data);
            const a = document.createElement('a');
            a.href = url;
            a.download = `report_${dateRange.startDate}_${dateRange.endDate}.${format}`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            alert('Export failed');
        }
    };

    if (loading) return <Loader text="Loading reports..." />;

    return (
        <div className="flex-col" style={{ gap: 20 }}>
            {/* Date Range */}
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <input type="date" className="input" style={{ width: 160 }} value={dateRange.startDate}
                    onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })} />
                <span style={{ color: 'var(--text-ghost)' }}>to</span>
                <input type="date" className="input" style={{ width: 160 }} value={dateRange.endDate}
                    onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })} />
                <div style={{ flex: 1 }} />
                <button className="btn btn-sm btn-cyan" onClick={() => handleExport('csv')}>
                    <Icon name="download" size={14} /> Export CSV
                </button>
            </div>

            {/* Summary Stats */}
            {analytics && (
                <div className="grid-4">
                    <div className="stat-card">
                        <div className="stat-card-glow" style={{ background: 'linear-gradient(90deg, transparent, var(--cyan), transparent)' }} />
                        <div className="stat-card-label">Overall Attendance</div>
                        <div className="stat-card-value">{analytics.overallAttendance || 0}%</div>
                        <div className="stat-card-sub">{analytics.totalRecords || 0} total records</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-card-glow" style={{ background: 'linear-gradient(90deg, transparent, var(--green), transparent)' }} />
                        <div className="stat-card-label">Present</div>
                        <div className="stat-card-value" style={{ color: 'var(--green)' }}>{analytics.present || 0}</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-card-glow" style={{ background: 'linear-gradient(90deg, transparent, var(--yellow), transparent)' }} />
                        <div className="stat-card-label">Late</div>
                        <div className="stat-card-value" style={{ color: 'var(--yellow)' }}>{analytics.late || 0}</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-card-glow" style={{ background: 'linear-gradient(90deg, transparent, var(--red), transparent)' }} />
                        <div className="stat-card-label">Absent</div>
                        <div className="stat-card-value" style={{ color: 'var(--red)' }}>{analytics.absent || 0}</div>
                    </div>
                </div>
            )}

            {/* Top Absentees */}
            {analytics?.topAbsentees?.length > 0 && (
                <div className="data-table-container">
                    <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
                        <div className="chart-title" style={{ marginBottom: 0 }}>Top Absentees</div>
                    </div>
                    <table className="data-table">
                        <thead><tr>
                            {['Name', 'Roll', 'Absent Days'].map((h) => <th key={h}>{h}</th>)}
                        </tr></thead>
                        <tbody>
                            {analytics.topAbsentees.map((a) => (
                                <tr key={a._id}>
                                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{a.name}</td>
                                    <td style={{ color: 'var(--text-dim)', fontSize: 12, fontFamily: 'monospace' }}>{a.rollNumber || '-'}</td>
                                    <td><span className="badge badge-absent">{a.count} days</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Report Types */}
            <div className="grid-2">
                {REPORT_TYPES.map((r) => (
                    <div key={r.title} className="chart-card" style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                        <div style={{
                            width: 44, height: 44, borderRadius: 12, background: r.color + '18',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', color: r.color, flexShrink: 0,
                        }}>
                            <Icon name={r.icon} size={20} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <div style={{ color: 'var(--text-secondary)', fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{r.title}</div>
                            <div style={{ color: 'var(--text-dim)', fontSize: 12, marginBottom: 12 }}>{r.desc}</div>
                            <div style={{ display: 'flex', gap: 8 }}>
                                {['CSV', 'PDF', 'Excel'].map((fmt) => (
                                    <button key={fmt} className="btn btn-sm" onClick={() => handleExport(fmt.toLowerCase())} style={{
                                        border: `1px solid ${r.color}33`, background: r.color + '0D', color: r.color,
                                    }}>{fmt}</button>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default ReportsPage;
