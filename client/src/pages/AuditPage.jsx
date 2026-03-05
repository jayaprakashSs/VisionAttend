import { useState, useEffect } from 'react';
import Icon from '../components/common/Icon';
import Loader from '../components/common/Loader';
import { reportsAPI } from '../api/services';

const AuditPage = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
    const [actionFilter, setActionFilter] = useState('');

    const ACTIONS = [
        '', 'login', 'logout', 'user_created', 'user_updated', 'user_deleted',
        'face_enrolled', 'attendance_override', 'session_started', 'session_ended',
    ];

    const ACTION_COLORS = {
        login: 'var(--green)', logout: 'var(--text-dim)',
        user_created: 'var(--cyan)', user_updated: 'var(--yellow)',
        user_deleted: 'var(--red)', face_enrolled: 'var(--purple)',
        attendance_override: 'var(--yellow)', session_started: 'var(--green)',
        session_ended: 'var(--red)', report_exported: 'var(--blue)',
    };

    useEffect(() => {
        fetchLogs();
    }, [pagination.page, actionFilter]);

    const fetchLogs = async () => {
        try {
            const params = { page: pagination.page, limit: 50 };
            if (actionFilter) params.action = actionFilter;
            const { data } = await reportsAPI.getAuditLogs(params);
            setLogs(data.data || []);
            setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
        } catch (err) {
            console.error('Audit fetch error:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <Loader text="Loading audit logs..." />;

    return (
        <div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
                {ACTIONS.map((a) => (
                    <button key={a || 'all'} className={`btn btn-sm ${actionFilter === a ? 'btn-cyan' : 'btn-ghost'}`}
                        onClick={() => setActionFilter(a)} style={{ textTransform: 'capitalize', fontSize: 11 }}>
                        {a ? a.replace(/_/g, ' ') : 'All'}
                    </button>
                ))}
            </div>

            <div className="data-table-container">
                <table className="data-table">
                    <thead>
                        <tr>
                            {['Action', 'Performed By', 'Target', 'Details', 'Time'].map((h) => (
                                <th key={h}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {logs.length === 0 && (
                            <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-ghost)', padding: 40 }}>No audit logs found</td></tr>
                        )}
                        {logs.map((log) => (
                            <tr key={log._id}>
                                <td>
                                    <span style={{
                                        color: ACTION_COLORS[log.action] || 'var(--text-muted)',
                                        fontWeight: 600, fontSize: 12, textTransform: 'capitalize',
                                    }}>
                                        {log.action?.replace(/_/g, ' ')}
                                    </span>
                                </td>
                                <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{log.performedBy?.name || '-'}</td>
                                <td style={{ color: 'var(--text-dim)', fontSize: 12 }}>{log.targetUser?.name || '-'}</td>
                                <td style={{ color: 'var(--text-ghost)', fontSize: 11, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {log.details ? JSON.stringify(log.details).slice(0, 60) : '-'}
                                </td>
                                <td style={{ color: 'var(--text-dim)', fontSize: 11 }}>
                                    {new Date(log.createdAt).toLocaleString()}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {pagination.pages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 16 }}>
                    {Array.from({ length: Math.min(pagination.pages, 10) }, (_, i) => (
                        <button key={i} className={`btn btn-sm ${pagination.page === i + 1 ? 'btn-cyan' : 'btn-ghost'}`}
                            onClick={() => setPagination((p) => ({ ...p, page: i + 1 }))}>
                            {i + 1}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default AuditPage;
