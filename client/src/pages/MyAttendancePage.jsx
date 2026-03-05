import { useState, useEffect } from 'react';
import Avatar from '../components/common/Avatar';
import Loader from '../components/common/Loader';
import { attendanceAPI } from '../api/services';
import useAuthStore from '../store/authStore';

const MyAttendancePage = () => {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [summary, setSummary] = useState(null);
    const { user } = useAuthStore();

    useEffect(() => {
        fetchMyAttendance();
    }, []);

    const fetchMyAttendance = async () => {
        try {
            const { data } = await attendanceAPI.getMy({ limit: 100 });
            setRecords(data.data || []);

            // Calculate summary
            const all = data.data || [];
            const present = all.filter((r) => r.status === 'present').length;
            const late = all.filter((r) => r.status === 'late').length;
            const absent = all.filter((r) => r.status === 'absent').length;
            setSummary({
                total: all.length, present, late, absent,
                percentage: all.length > 0 ? Math.round(((present + late) / all.length) * 100) : 0,
            });
        } catch (err) {
            console.error('My attendance error:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <Loader text="Loading your attendance..." />;

    return (
        <div className="flex-col" style={{ gap: 20 }}>
            {/* Profile Summary */}
            <div className="chart-card" style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                <Avatar name={user?.name || 'U'} size={64} />
                <div>
                    <div style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: 20 }}>{user?.name}</div>
                    <div style={{ color: 'var(--text-dim)', fontSize: 13 }}>{user?.rollNumber || user?.email}</div>
                </div>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 20 }}>
                    {summary && <>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ color: 'var(--green)', fontSize: 24, fontWeight: 800 }}>{summary.present}</div>
                            <div style={{ color: 'var(--text-ghost)', fontSize: 11 }}>Present</div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ color: 'var(--yellow)', fontSize: 24, fontWeight: 800 }}>{summary.late}</div>
                            <div style={{ color: 'var(--text-ghost)', fontSize: 11 }}>Late</div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ color: 'var(--red)', fontSize: 24, fontWeight: 800 }}>{summary.absent}</div>
                            <div style={{ color: 'var(--text-ghost)', fontSize: 11 }}>Absent</div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ color: 'var(--cyan)', fontSize: 24, fontWeight: 800 }}>{summary.percentage}%</div>
                            <div style={{ color: 'var(--text-ghost)', fontSize: 11 }}>Rate</div>
                        </div>
                    </>}
                </div>
            </div>

            {/* Records */}
            <div className="data-table-container">
                <table className="data-table">
                    <thead>
                        <tr>
                            {['Date', 'Check In', 'Check Out', 'Status', 'Confidence'].map((h) => (
                                <th key={h}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {records.length === 0 && (
                            <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-ghost)', padding: 40 }}>No attendance records found</td></tr>
                        )}
                        {records.map((r) => (
                            <tr key={r._id}>
                                <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{r.date}</td>
                                <td style={{ color: 'var(--text-muted)', fontSize: 12, fontFamily: 'monospace' }}>{r.checkIn || '-'}</td>
                                <td style={{ color: 'var(--text-muted)', fontSize: 12, fontFamily: 'monospace' }}>{r.checkOut || '-'}</td>
                                <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                                <td style={{ color: 'var(--text-dim)', fontSize: 12, fontFamily: 'monospace' }}>{r.confidence || '-'}%</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default MyAttendancePage;
