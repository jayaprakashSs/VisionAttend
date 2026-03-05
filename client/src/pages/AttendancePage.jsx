import { useState, useEffect } from 'react';
import Icon from '../components/common/Icon';
import Avatar from '../components/common/Avatar';
import Loader from '../components/common/Loader';
import { attendanceAPI } from '../api/services';

const AttendancePage = () => {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
    const [filters, setFilters] = useState({
        date: new Date().toISOString().split('T')[0],
        status: '',
    });

    useEffect(() => {
        fetchAttendance();
    }, [filters, pagination.page]);

    const fetchAttendance = async () => {
        try {
            const params = { page: pagination.page, limit: 50 };
            if (filters.date) params.date = filters.date;
            if (filters.status) params.status = filters.status;

            const { data } = await attendanceAPI.getAll(params);
            setRecords(data.data || []);
            setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
        } catch (err) {
            console.error('Attendance fetch error:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleOverride = async (id, newStatus) => {
        const note = prompt('Override reason:');
        if (!note) return;
        try {
            await attendanceAPI.override(id, { status: newStatus, note });
            fetchAttendance();
        } catch (err) {
            alert(err.response?.data?.message || 'Override failed');
        }
    };

    const handleExportCSV = async () => {
        try {
            const { data } = await attendanceAPI.getAll({ ...filters, limit: 1000, page: 1 });
            const records = data.data || [];

            const csvContent = [
                'Name,Roll,Date,Check In,Status,Confidence',
                ...records.map((r) =>
                    `"${r.user?.name}","${r.user?.rollNumber || ''}","${r.date}","${r.checkIn || ''}","${r.status}","${r.confidence || ''}"`
                ),
            ].join('\n');

            const blob = new Blob([csvContent], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `attendance_${filters.date || 'all'}.csv`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            alert('Export failed');
        }
    };

    if (loading) return <Loader text="Loading attendance..." />;

    return (
        <div>
            {/* Filters */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
                <input
                    type="date"
                    className="input"
                    style={{ width: 180 }}
                    value={filters.date}
                    onChange={(e) => setFilters({ ...filters, date: e.target.value })}
                />
                {['', 'present', 'late', 'absent'].map((s) => (
                    <button key={s || 'all'} className={`btn btn-sm ${filters.status === s ? 'btn-cyan' : 'btn-ghost'}`}
                        onClick={() => setFilters({ ...filters, status: s })} style={{ textTransform: 'capitalize' }}>
                        {s || 'All'}
                    </button>
                ))}
                <div style={{ flex: 1 }} />
                <button className="btn btn-sm btn-cyan" onClick={handleExportCSV}>
                    <Icon name="download" size={14} /> Export CSV
                </button>
            </div>

            {/* Table */}
            <div className="data-table-container">
                <table className="data-table">
                    <thead>
                        <tr>
                            {['Student', 'Roll No.', 'Date', 'Check In', 'Status', 'Confidence', 'Actions'].map((h) => (
                                <th key={h}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {records.length === 0 && (
                            <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-ghost)', padding: 40 }}>No records found</td></tr>
                        )}
                        {records.map((r) => (
                            <tr key={r._id}>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <Avatar name={r.user?.name || 'U'} size={28} />
                                        <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{r.user?.name}</span>
                                    </div>
                                </td>
                                <td style={{ color: 'var(--text-dim)', fontSize: 12, fontFamily: 'monospace' }}>{r.user?.rollNumber || '-'}</td>
                                <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{r.date}</td>
                                <td style={{ color: 'var(--text-muted)', fontSize: 12, fontFamily: 'monospace' }}>{r.checkIn || '-'}</td>
                                <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <div style={{ height: 3, width: 50, background: 'rgba(255,255,255,0.08)', borderRadius: 4 }}>
                                            <div style={{ height: '100%', width: `${r.confidence || 0}%`, background: 'var(--cyan)', borderRadius: 4 }} />
                                        </div>
                                        <span style={{ color: 'var(--text-dim)', fontSize: 11 }}>{r.confidence || 0}%</span>
                                    </div>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', gap: 4 }}>
                                        {r.status === 'absent' && (
                                            <button className="btn btn-sm btn-cyan" onClick={() => handleOverride(r._id, 'present')}>Mark Present</button>
                                        )}
                                        {r.status === 'late' && (
                                            <button className="btn btn-sm btn-cyan" onClick={() => handleOverride(r._id, 'present')}>→ Present</button>
                                        )}
                                        {r.isManual && (
                                            <span style={{ color: 'var(--yellow)', fontSize: 10, display: 'flex', alignItems: 'center', gap: 2 }}>
                                                <Icon name="edit" size={10} /> Manual
                                            </span>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
                <div style={{ color: 'var(--text-ghost)', fontSize: 12 }}>
                    Showing {records.length} of {pagination.total} records
                </div>
                {pagination.pages > 1 && (
                    <div style={{ display: 'flex', gap: 6 }}>
                        {Array.from({ length: Math.min(pagination.pages, 10) }, (_, i) => (
                            <button key={i} className={`btn btn-sm ${pagination.page === i + 1 ? 'btn-cyan' : 'btn-ghost'}`}
                                onClick={() => setPagination((p) => ({ ...p, page: i + 1 }))}>
                                {i + 1}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AttendancePage;
