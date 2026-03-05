import { useState, useRef, useEffect } from 'react';
import Icon from '../components/common/Icon';
import Avatar from '../components/common/Avatar';
import { usersAPI } from '../api/services';

const EnrollPage = () => {
    const [userId, setUserId] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [users, setUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [image, setImage] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [result, setResult] = useState(null);
    const [step, setStep] = useState(1); // 1: Select User, 2: Upload/Capture, 3: Success
    const [useCamera, setUseCamera] = useState(false);
    const [isStreaming, setIsStreaming] = useState(false);

    const fileRef = useRef(null);
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);

    const searchUsers = async (query = searchQuery) => {
        if (!query.trim()) {
            setUsers([]);
            return;
        }
        setIsSearching(true);
        setResult(null);
        try {
            const { data } = await usersAPI.getAll({ search: query, limit: 10 });
            setUsers(data.data || []);
        } catch (err) {
            console.error(err);
            setResult({ success: false, message: 'Failed to fetch users' });
        } finally {
            setIsSearching(false);
        }
    };

    const loadRecentUsers = async () => {
        setIsSearching(true);
        try {
            const { data } = await usersAPI.getAll({ limit: 5 });
            setUsers(data.data || []);
        } catch (err) {
            console.error(err);
        } finally {
            setIsSearching(false);
        }
    };

    useEffect(() => {
        if (step === 1) loadRecentUsers();
    }, [step]);

    const selectUser = (user) => {
        setSelectedUser(user);
        setUserId(user._id);
        setUsers([]);
        setSearchQuery(user.name);
        setStep(2);
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImage(file);
            setPreview(URL.createObjectURL(file));
            setResult(null);
        }
    };

    const startCamera = async () => {
        setResult(null);
        try {
            // First, scan for the PC camera specifically
            const devices = await navigator.mediaDevices.enumerateDevices();
            const videoDevices = devices.filter(d => d.kind === 'videoinput');

            // Prioritize 'integrated', 'webcam', 'facetime'
            const pcCamera = videoDevices.find(d =>
                d.label.toLowerCase().includes('integrated') ||
                d.label.toLowerCase().includes('webcam') ||
                d.label.toLowerCase().includes('internal')
            );

            // Avoid 'vivo', 'virtual', 'obs'
            const generic = videoDevices.find(d =>
                !d.label.toLowerCase().includes('vivo') &&
                !d.label.toLowerCase().includes('virtual') &&
                !d.label.toLowerCase().includes('obs')
            );

            const deviceId = pcCamera?.deviceId || generic?.deviceId || (videoDevices.length > 0 ? videoDevices[0].deviceId : null);

            const constraints = {
                video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'user' }
            };

            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                setIsStreaming(true);
            }
        } catch (err) {
            console.error('Camera access failed:', err);
            // Final fallback
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    setIsStreaming(true);
                }
            } catch {
                setResult({ success: false, message: 'Could not access PC camera. Please check permissions.' });
                setUseCamera(false);
                setIsStreaming(false);
            }
        }
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        setIsStreaming(false);
    };

    const capturePhoto = () => {
        if (!videoRef.current || !canvasRef.current) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob((blob) => {
            const capturedFile = new File([blob], "capture.jpg", { type: "image/jpeg" });
            setImage(capturedFile);
            setPreview(URL.createObjectURL(blob));
            setUseCamera(false);
            stopCamera();
        }, 'image/jpeg', 0.95);
    };

    const handleEnroll = async () => {
        if (!userId || !image) return;
        setLoading(true);
        setResult(null);

        try {
            const formData = new FormData();
            formData.append('faceImage', image);
            const { data } = await usersAPI.enrollFace(userId, formData);
            setResult({ success: true, message: data.message || 'Face enrolled successfully!' });
            setStep(3);
        } catch (err) {
            const errorMsg = err.response?.data?.message || err.message || 'Enrollment failed';
            let help = 'Please try again.';
            if (errorMsg.includes('No face')) help = 'Face not detected. Keep your face steady and ensure good lighting.';
            if (errorMsg.includes('Multiple faces')) help = 'Only one person should be in the photo.';

            setResult({
                success: false,
                message: errorMsg,
                help: help
            });
        } finally {
            setLoading(false);
        }
    };

    // Cleanup camera on unmount
    useEffect(() => {
        return () => stopCamera();
    }, []);

    const reset = () => {
        setUserId('');
        setSearchQuery('');
        setSelectedUser(null);
        setImage(null);
        setPreview(null);
        setResult(null);
        setStep(1);
    };

    return (
        <div style={{ maxWidth: 700, margin: '0 auto', paddingBottom: 40 }}>
            {/* Steps Indicator */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 40, marginBottom: 32 }}>
                {[
                    { n: 1, l: 'Select User', i: 'users' },
                    { n: 2, l: 'Capture Face', i: 'enroll' },
                    { n: 3, l: 'Complete', i: 'check' }
                ].map((s) => (
                    <div key={s.n} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                        <div style={{
                            width: 32, height: 32, borderRadius: 10,
                            background: step >= s.n ? 'var(--gradient-primary)' : 'var(--bg-tertiary)',
                            color: step >= s.n ? 'var(--bg-primary)' : 'var(--text-ghost)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: 700, fontSize: 13, transition: 'all 0.3s ease',
                            border: step === s.n ? '2px solid var(--cyan)' : 'none'
                        }}>
                            <Icon name={step > s.n ? 'check' : s.i} size={16} />
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 600, color: step >= s.n ? 'var(--text-secondary)' : 'var(--text-invisible)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            {s.l}
                        </span>
                    </div>
                ))}
            </div>

            <div className="chart-card animate-fade-in" style={{ padding: 32, position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: 'var(--gradient-glow)' }} />

                {/* Step 1: Select User */}
                {step === 1 && (
                    <div className="animate-fade-in">
                        <div style={{ marginBottom: 24 }}>
                            <h2 style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: 18, marginBottom: 6 }}>Find User</h2>
                            <p style={{ color: 'var(--text-ghost)', fontSize: 13 }}>Search for the person or select from recent users</p>
                        </div>

                        <div style={{ position: 'relative', marginBottom: 20 }}>
                            <div className="input-with-icon">
                                <span className="input-icon"><Icon name="search" size={18} /></span>
                                <input
                                    className="input"
                                    placeholder="Name, Roll No, or Department..."
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        if (e.target.value.length > 0) {
                                            searchUsers(e.target.value);
                                        } else {
                                            loadRecentUsers();
                                        }
                                    }}
                                    autoFocus
                                />
                                {isSearching && (
                                    <div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)' }}>
                                        <div className="spinner-sm" style={{ borderColor: 'var(--cyan)', borderTopColor: 'transparent' }} />
                                    </div>
                                )}
                            </div>
                        </div>

                        {users.length > 0 ? (
                            <div style={{ marginBottom: 8, color: 'var(--text-dim)', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                {searchQuery.length > 0 ? 'Search Results' : 'Recent Users'}
                            </div>
                        ) : null}

                        {users.length > 0 ? (
                            <div style={{
                                background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)',
                                borderRadius: 12, overflow: 'hidden', animation: 'slideIn 0.3s ease'
                            }}>
                                {users.map((u) => (
                                    <button key={u._id} onClick={() => selectUser(u)} style={{
                                        width: '100%', display: 'flex', alignItems: 'center', gap: 12,
                                        padding: '12px 16px', background: 'none', border: 'none',
                                        borderBottom: '1px solid var(--border)', cursor: 'pointer',
                                        color: 'var(--text-secondary)', transition: 'var(--transition-fast)',
                                        textAlign: 'left'
                                    }} className="sidebar-nav-btn">
                                        <Avatar name={u.name} size={36} />
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontWeight: 600, fontSize: 14 }}>{u.name}</div>
                                            <div style={{ color: 'var(--text-ghost)', fontSize: 11 }}>{u.rollNumber || u.employeeId || u.email}</div>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                                            <span className={`badge badge-${u.role}`}>{u.role}</span>
                                            {u.faceEnrolled && <span style={{ color: 'var(--green)', fontSize: 10, fontWeight: 600 }}>● Re-enrollable</span>}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        ) : searchQuery.length > 0 && !isSearching && (
                            <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-invisible)' }}>
                                <Icon name="users" size={32} style={{ opacity: 0.2, marginBottom: 8 }} />
                                <div>No users found matching your search</div>
                            </div>
                        )}
                    </div>
                )}

                {/* Step 2: Upload/Capture Face */}
                {step === 2 && (
                    <div className="animate-fade-in">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28, background: 'rgba(255,255,255,0.03)', padding: 12, borderRadius: 12, border: '1px solid var(--border)' }}>
                            <Avatar name={selectedUser?.name} size={44} />
                            <div style={{ flex: 1 }}>
                                <div style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 15 }}>{selectedUser?.name}</div>
                                <div style={{ color: 'var(--text-ghost)', fontSize: 12 }}>{selectedUser?.rollNumber || selectedUser?.email}</div>
                            </div>
                            <button onClick={() => {
                                setStep(1);
                                setSelectedUser(null);
                                setPreview(null);
                                setUseCamera(false);
                                stopCamera();
                            }} style={{ background: 'none', border: 'none', color: 'var(--cyan)', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>Change</button>
                        </div>

                        {/* Mode Selector */}
                        {!preview && !useCamera && (
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
                                <button className="btn btn-ghost" onClick={() => { setUseCamera(true); startCamera(); }} style={{ flexDirection: 'column', height: 100, gap: 8 }}>
                                    <Icon name="camera" size={24} />
                                    <span>Live Camera</span>
                                </button>
                                <button className="btn btn-ghost" onClick={() => fileRef.current?.click()} style={{ flexDirection: 'column', height: 100, gap: 8 }}>
                                    <Icon name="upload" size={24} />
                                    <span>Upload Photo</span>
                                </button>
                            </div>
                        )}

                        <div style={{ marginBottom: 24 }}>
                            {useCamera ? (
                                <div style={{ position: 'relative', borderRadius: 20, overflow: 'hidden', background: '#000', aspectRatio: '4/3', border: '2px solid var(--cyan-border)' }}>
                                    {!isStreaming && (
                                        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.8)', zIndex: 10 }}>
                                            <div className="spinner-sm" style={{ width: 30, height: 30 }} />
                                        </div>
                                    )}
                                    <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    <div style={{ position: 'absolute', top: 12, left: 12, background: 'rgba(0,0,0,0.5)', padding: '4px 10px', borderRadius: 8, fontSize: 10, color: 'var(--cyan)', fontWeight: 700, textTransform: 'uppercase' }}>
                                        PC Camera Active
                                    </div>
                                    <div style={{ position: 'absolute', bottom: 20, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 16 }}>
                                        <button className="btn btn-danger" onClick={() => { setUseCamera(false); stopCamera(); }} style={{ borderRadius: '50%', width: 50, height: 50, padding: 0, justifyContent: 'center' }}>
                                            <Icon name="x" size={20} />
                                        </button>
                                        <button className="btn btn-primary" onClick={capturePhoto} disabled={!isStreaming} style={{ borderRadius: '50%', width: 64, height: 64, padding: 0, justifyContent: 'center', border: '4px solid rgba(255,255,255,0.3)', opacity: isStreaming ? 1 : 0.5 }}>
                                            <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'white' }} />
                                        </button>
                                    </div>
                                    <canvas ref={canvasRef} style={{ display: 'none' }} />
                                </div>
                            ) : (
                                <div
                                    onClick={() => !loading && !preview && fileRef.current?.click()}
                                    style={{
                                        border: '2px dashed var(--border)', borderRadius: 20, padding: preview ? 0 : 48,
                                        textAlign: 'center', cursor: (loading || preview) ? 'default' : 'pointer', overflow: 'hidden',
                                        transition: 'all 0.3s ease', position: 'relative',
                                        background: preview ? 'transparent' : 'rgba(255,255,255,0.01)',
                                        borderColor: preview ? 'var(--cyan-border)' : 'var(--border)'
                                    }}
                                >
                                    {preview ? (
                                        <div style={{ position: 'relative' }}>
                                            <img src={preview} alt="Preview" style={{ width: '100%', maxHeight: 400, objectFit: 'cover' }} />
                                            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.6), transparent)', display: 'flex', alignItems: 'flex-end', padding: 16, justifyContent: 'space-between' }}>
                                                <div style={{ color: 'white', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                                                    <Icon name="check" size={14} /> Ready to enroll
                                                </div>
                                                <button onClick={() => { setPreview(null); setImage(null); }} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: 'white', padding: '4px 8px', borderRadius: 6, fontSize: 11, cursor: 'pointer' }}>Retake</button>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(255,255,255,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                                                <Icon name="enroll" size={32} style={{ color: 'var(--cyan)' }} />
                                            </div>
                                            <div style={{ color: 'var(--text-secondary)', fontSize: 15, fontWeight: 600 }}>Face Photo Preview</div>
                                            <div style={{ color: 'var(--text-ghost)', fontSize: 12, marginTop: 4 }}>Capture or upload to see it here</div>
                                        </>
                                    )}
                                </div>
                            )}
                            <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
                        </div>

                        {result && !result.success && (
                            <div className="animate-slide-in" style={{ marginBottom: 20, background: 'var(--red-bg)', border: '1px solid var(--red-border)', borderRadius: 12, padding: 12 }}>
                                <div style={{ color: 'var(--red)', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <Icon name="x" size={14} /> {result.message}
                                </div>
                                {result.help && (
                                    <div style={{ color: 'var(--text-dim)', fontSize: 11, marginTop: 4, marginLeft: 22 }}>
                                        💡 {result.help}
                                    </div>
                                )}
                            </div>
                        )}

                        <div style={{ display: 'flex', gap: 12 }}>
                            <button className="btn btn-ghost" onClick={() => { setStep(1); setSelectedUser(null); setPreview(null); }} style={{ flex: 1, justifyContent: 'center' }}>Back</button>
                            <button className="btn btn-primary" onClick={handleEnroll} disabled={!image || loading || useCamera} style={{ flex: 2, justifyContent: 'center', padding: '12px 0' }}>
                                {loading ? (
                                    <div className="spinner-sm" />
                                ) : (
                                    <>
                                        <Icon name="enroll" size={18} />
                                        <span>Complete Enrollment</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                )}

                {/* Step 3: Success */}
                {step === 3 && (
                    <div className="animate-fade-in" style={{ textAlign: 'center', padding: '20px 0' }}>
                        <div style={{
                            width: 80, height: 80, borderRadius: '50%', background: 'var(--green-bg)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px',
                            boxShadow: '0 0 30px rgba(52, 211, 153, 0.2)', animation: 'scaleIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
                        }}>
                            <Icon name="check" size={40} style={{ color: 'var(--green)' }} />
                        </div>
                        <h2 style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: 22, marginBottom: 8 }}>Setup Complete!</h2>
                        <p style={{ color: 'var(--text-ghost)', fontSize: 14, maxWidth: 300, margin: '0 auto 32px' }}>
                            {selectedUser?.name}&apos;s face has been successfully mapped to the AI system.
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <button className="btn btn-primary" onClick={reset} style={{ width: '100%', justifyContent: 'center', padding: 14 }}>
                                Enroll Another Person
                            </button>
                            <button className="btn btn-ghost" onClick={() => window.location.href = '/live'} style={{ width: '100%', justifyContent: 'center' }}>
                                Go to Live Detection
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Technical Requirements */}
            {step < 3 && (
                <div style={{ marginTop: 24, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                    {[
                        { t: 'Frontal Only', s: 'Photo must show full face' },
                        { t: 'Clear Lighting', s: 'Avoid heavy shadows' },
                        { t: 'No Masks', s: 'Face must be uncovered' }
                    ].map((h, i) => (
                        <div key={i} style={{ padding: 16, background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid var(--border)' }}>
                            <div style={{ color: 'var(--text-secondary)', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>{h.t}</div>
                            <div style={{ color: 'var(--text-ghost)', fontSize: 10 }}>{h.s}</div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default EnrollPage;
