import Icon from '../components/common/Icon';

const SettingsPage = () => {
    return (
        <div style={{ maxWidth: 700, margin: '0 auto' }}>
            <div className="flex-col" style={{ gap: 20 }}>
                {/* Camera Settings */}
                <div className="chart-card">
                    <div className="chart-title">Camera Settings</div>
                    <div className="chart-subtitle">Configure face detection parameters</div>
                    <div className="flex-col" style={{ gap: 14, marginTop: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600 }}>Detection Confidence Threshold</div>
                                <div style={{ color: 'var(--text-ghost)', fontSize: 11 }}>Minimum confidence to register attendance</div>
                            </div>
                            <input className="input" type="number" min="50" max="99" defaultValue="85" style={{ width: 80, textAlign: 'center' }} />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600 }}>Frame Capture Interval</div>
                                <div style={{ color: 'var(--text-ghost)', fontSize: 11 }}>Milliseconds between each capture</div>
                            </div>
                            <input className="input" type="number" min="500" max="5000" step="100" defaultValue="1500" style={{ width: 80, textAlign: 'center' }} />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600 }}>Late Threshold (minutes)</div>
                                <div style={{ color: 'var(--text-ghost)', fontSize: 11 }}>Minutes after scheduled time to mark late</div>
                            </div>
                            <input className="input" type="number" min="1" max="60" defaultValue="15" style={{ width: 80, textAlign: 'center' }} />
                        </div>
                    </div>
                </div>

                {/* System Info */}
                <div className="chart-card">
                    <div className="chart-title">System Information</div>
                    <div className="flex-col" style={{ gap: 12, marginTop: 12 }}>
                        {[
                            ['API Server', 'http://localhost:5000', 'var(--green)'],
                            ['Face Service', 'http://localhost:8000', 'var(--cyan)'],
                            ['Database', 'MongoDB', 'var(--purple)'],
                            ['AI Model', 'YOLOv5 + Facenet512', 'var(--yellow)'],
                            ['Version', '1.0.0', 'var(--text-muted)'],
                        ].map(([label, value, color]) => (
                            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                                <span style={{ color: 'var(--text-dim)', fontSize: 13 }}>{label}</span>
                                <span style={{ color, fontSize: 13, fontWeight: 600, fontFamily: 'monospace' }}>{value}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                    Save Settings
                </button>
            </div>
        </div>
    );
};

export default SettingsPage;
