import Icon from './Icon';
import Avatar from './Avatar';
import useAuthStore from '../../store/authStore';

const Topbar = ({ title }) => {
    const { user } = useAuthStore();
    const today = new Date().toLocaleDateString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });

    return (
        <div className="topbar">
            <div>
                <div className="topbar-title">{title}</div>
                <div className="topbar-date">{today}</div>
            </div>

            <div className="topbar-actions">
                <button className="btn-ghost" style={{
                    position: 'relative', padding: 9, borderRadius: 10, border: '1px solid var(--border)',
                    background: 'rgba(255,255,255,0.04)', cursor: 'pointer', color: 'var(--text-dim)',
                }}>
                    <Icon name="bell" size={16} />
                    <div style={{
                        position: 'absolute', top: 6, right: 6, width: 6, height: 6,
                        borderRadius: '50%', background: 'var(--red)',
                    }} />
                </button>
                <Avatar name={user?.name || 'U'} size={34} />
            </div>
        </div>
    );
};

export default Topbar;
