import { useState, useEffect, useRef, useCallback } from 'react';
import Icon from '../components/common/Icon';
import Avatar from '../components/common/Avatar';
import { attendanceAPI } from '../api/services';
import { useSocket } from '../hooks/useSocket';
import useAuthStore from '../store/authStore';

const LivePage = () => {
    const [isRunning, setIsRunning] = useState(false);
    const [detected, setDetected] = useState([]);
    const [sessionId, setSessionId] = useState(null);
    const [cameraError, setCameraError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [videoDims, setVideoDims] = useState({ w: 640, h: 480 });
    const [availableCameras, setAvailableCameras] = useState([]);
    const [selectedCamera, setSelectedCamera] = useState('');
    const [aiStatus, setAiStatus] = useState('online'); // online|offline|error
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const intervalRef = useRef(null);
    const socketRef = useSocket();
    const { accessToken } = useAuthStore();

    // List available cameras
    const getCameras = useCallback(async (requestPermission = false) => {
        try {
            if (requestPermission) {
                const s = await navigator.mediaDevices.getUserMedia({ video: true });
                s.getTracks().forEach(t => t.stop());
            }

            const devices = await navigator.mediaDevices.enumerateDevices();
            const videoDevices = devices.filter(d => d.kind === 'videoinput');
            setAvailableCameras(videoDevices);

            if (videoDevices.length > 0 && !selectedCamera) {
                // Priority 1: Find a local camera (Integrated)
                const internal = videoDevices.find(d =>
                    d.label.toLowerCase().includes('integrated') ||
                    d.label.toLowerCase().includes('webcam') ||
                    d.label.toLowerCase().includes('facetime')
                );
                // Priority 2: Avoid 'virtual', 'vivo', 'obs' if possible
                const generic = videoDevices.find(d =>
                    !d.label.toLowerCase().includes('virtual') &&
                    !d.label.toLowerCase().includes('vivo') &&
                    !d.label.toLowerCase().includes('obs')
                );

                setSelectedCamera(internal?.deviceId || generic?.deviceId || videoDevices[0].deviceId);
            }
        } catch (err) {
            console.warn('Could not list cameras:', err);
        }
    }, [selectedCamera]);

    // Start camera
    const startCamera = async (deviceId = null) => {
        try {
            console.log(`📸 Opening camera: ${deviceId || 'default'}...`);

            const constraints = {
                video: deviceId ? { deviceId: { exact: deviceId } } : {
                    facingMode: 'user',
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                }
            };

            // 10 second timeout for camera access
            const timeout = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Camera request timed out. If using a phone-link, please check connection or try another camera.')), 12000)
            );

            const stream = await Promise.race([
                navigator.mediaDevices.getUserMedia(constraints),
                timeout
            ]);

            streamRef.current = stream;
            setCameraError('');
            return stream;
        } catch (err) {
            console.warn('⚠️ Primary camera failed, trying basic mode...', err.name);
            try {
                const basicStream = await navigator.mediaDevices.getUserMedia({ video: true });
                streamRef.current = basicStream;
                setCameraError('');
                return basicStream;
            } catch (fallbackErr) {
                let msg = 'Camera error';
                if (fallbackErr.name === 'NotAllowedError') msg = 'Camera permission denied.';
                else if (fallbackErr.name === 'NotFoundError') msg = 'No camera found.';
                else if (fallbackErr.name === 'NotReadableError') msg = 'Camera is busy or disconnected.';
                else msg = fallbackErr.message || 'Failed to open camera.';

                setCameraError(msg);
                throw new Error(msg);
            }
        }
    };

    // Stop camera
    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
        }
    };

    const [faces, setFaces] = useState([]);

    // Capture frame and send for recognition
    const captureAndRecognize = useCallback(async () => {
        if (!videoRef.current || !canvasRef.current) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        const vw = video.videoWidth || 640;
        const vh = video.videoHeight || 480;

        canvas.width = vw;
        canvas.height = vh;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, vw, vh);

        canvas.toBlob(async (blob) => {
            if (!blob) return;

            const formData = new FormData();
            formData.append('file', blob, 'frame.jpg');

            try {
                const faceServiceUrl = import.meta.env.VITE_FACE_SERVICE_URL || 'http://localhost:8000';
                const res = await fetch(`${faceServiceUrl}/api/recognize/live?session_id=${sessionId || ''}&auth_token=${accessToken || ''}`, {
                    method: 'POST',
                    body: formData,
                });
                const result = await res.json();
                setAiStatus('online');

                // Update detection boxes
                if (result.results) {
                    setFaces(result.results);
                }

                if (result.recorded && result.recorded.length > 0) {
                    result.recorded.forEach((r) => {
                        if (r.attendance_recorded) {
                            setDetected((prev) => {
                                if (prev.find((p) => p.user_id === r.user_id)) return prev;
                                return [{ ...r, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 50);
                            });
                        }
                    });
                }
            } catch (err) {
                console.warn('Face recognition service unavailable:', err.message);
                setAiStatus('offline');
                setFaces([]);
            }
        }, 'image/jpeg', 0.8);
    }, [sessionId, accessToken]);

    // Start session
    const handleStart = async () => {
        setIsLoading(true);
        setCameraError('');

        try {
            console.log('🚀 Step 1: Initializing camera...');
            await startCamera(selectedCamera);
            setIsRunning(true);

            // Refresh labels after permission granted
            await getCameras();

            // Start AI loop
            console.log('🔄 Step 2: Starting AI recognition loop...');
            if (intervalRef.current) clearInterval(intervalRef.current);
            intervalRef.current = setInterval(captureAndRecognize, 1000);

            console.log('📡 Step 3: Requesting backend session...');
            attendanceAPI.startSession({
                name: `Live Session ${new Date().toLocaleString()}`,
            }).then(({ data }) => {
                if (data?.data?._id) {
                    setSessionId(data.data._id);
                }
            }).catch(err => console.warn('Session sync delayed:', err.message));

        } catch (err) {
            console.error('❌ Boot failed:', err);
            setCameraError(err.message);
            setIsRunning(false);
            stopCamera();
        } finally {
            setIsLoading(false);
        }
    };

    // Stop session
    const handleStop = async () => {
        setIsRunning(false);
        stopCamera();

        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }

        if (sessionId) {
            try {
                await attendanceAPI.endSession({ sessionId });
            } catch (err) {
                console.error('Session end error:', err);
            }
        }
    };

    useEffect(() => {
        const socket = socketRef.current;
        if (!socket) return;

        const handleNewAttendance = (record) => {
            setDetected((prev) => {
                const exists = prev.find((p) => p.user_id === record.user?._id);
                if (exists) return prev;
                return [{
                    user_id: record.user?._id,
                    user_name: record.user?.name,
                    confidence: record.confidence,
                    time: record.checkIn,
                    attendance_recorded: true,
                }, ...prev].slice(0, 50);
            });
        };

        socket.on('attendance:new', handleNewAttendance);
        socket.on('connect', () => {
            // Re-bind on reconnection
            socket.on('attendance:new', handleNewAttendance);
        });

        return () => {
            socket.off('attendance:new', handleNewAttendance);
        };
    }, [socketRef.current]); // Watch for the actual socket instance change

    // List cameras on load
    useEffect(() => {
        getCameras();
    }, [getCameras]);

    // Correctly attach stream to video element when ready
    useEffect(() => {
        const video = videoRef.current;
        if (isRunning && streamRef.current && video) {
            if (video.srcObject !== streamRef.current) {
                video.srcObject = streamRef.current;
                video.play().catch(console.error);
            }
        }
    }, [isRunning]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopCamera();
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, []);

    return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, height: 'calc(100vh - 108px)' }}>
            {/* Camera Feed */}
            <div style={{
                background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                borderRadius: 18, overflow: 'hidden', position: 'relative', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
            }}>
                <div style={{ position: 'relative', width: '100%', height: '100%', background: '#050608' }}>
                    {/* Video element */}
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        onLoadedMetadata={(e) => {
                            setVideoDims({
                                w: e.target.videoWidth,
                                h: e.target.videoHeight
                            });
                        }}
                        style={{
                            width: '100%', height: '100%', objectFit: 'cover',
                            display: isRunning ? 'block' : 'none',
                        }}
                    />
                    <canvas ref={canvasRef} style={{ display: 'none' }} />

                    {/* Scan lines */}
                    <div style={{
                        position: 'absolute', inset: 0,
                        backgroundImage: 'repeating-linear-gradient(0deg, rgba(110,231,247,0.02) 0px, rgba(110,231,247,0.02) 1px, transparent 1px, transparent 4px)',
                        pointerEvents: 'none',
                    }} />

                    {/* Corner brackets */}
                    {['top-left', 'top-right', 'bottom-left', 'bottom-right'].map((pos) => {
                        const isTop = pos.includes('top'), isLeft = pos.includes('left');
                        return (
                            <div key={pos} style={{
                                position: 'absolute',
                                top: isTop ? 20 : 'auto', bottom: !isTop ? 20 : 'auto',
                                left: isLeft ? 20 : 'auto', right: !isLeft ? 20 : 'auto',
                                width: 28, height: 28,
                                borderTop: isTop ? '2px solid var(--cyan)' : 'none',
                                borderBottom: !isTop ? '2px solid var(--cyan)' : 'none',
                                borderLeft: isLeft ? '2px solid var(--cyan)' : 'none',
                                borderRight: !isLeft ? '2px solid var(--cyan)' : 'none',
                                opacity: isRunning ? 1 : 0.3, transition: 'opacity 0.3s',
                            }} />
                        );
                    })}

                    {/* Detection Boxes */}
                    {faces.map((face, idx) => {
                        const [x, y, w, h] = face.bbox || [0, 0, 0, 0];
                        const vw = videoDims.w || 640;
                        const vh = videoDims.h || 480;

                        // Relative coordinates
                        const left = (x / vw) * 100;
                        const top = (y / vh) * 100;
                        const width = (w / vw) * 100;
                        const height = (h / vh) * 100;

                        return (
                            <div
                                key={idx}
                                style={{
                                    position: 'absolute',
                                    left: `${left}%`,
                                    top: `${top}%`,
                                    width: `${width}%`,
                                    height: `${height}%`,
                                    border: `2px solid ${face.recognized ? 'var(--green)' : 'var(--cyan)'}`,
                                    borderRadius: 4,
                                    boxShadow: `0 0 10px ${face.recognized ? 'var(--green)' : 'var(--cyan)'}`,
                                    pointerEvents: 'none',
                                    transition: 'all 0.1s ease-out',
                                    zIndex: 5,
                                }}
                            >
                                <div style={{
                                    position: 'absolute',
                                    bottom: '100%',
                                    left: 0,
                                    background: face.recognized ? 'var(--green)' : 'var(--cyan)',
                                    color: 'var(--bg-primary)',
                                    fontSize: 10,
                                    fontWeight: 700,
                                    padding: '2px 6px',
                                    borderRadius: '4px 4px 0 0',
                                    whiteSpace: 'nowrap',
                                    marginBottom: -1,
                                }}>
                                    {face.recognized ? face.user_name : (face.error === 'No face detected' ? '' : 'UNKNOWN')}
                                    {face.confidence ? ` ${Math.round(face.confidence * 100)}%` : ''}
                                </div>
                            </div>
                        );
                    })}

                    {/* Status */}
                    <div style={{ position: 'absolute', top: 16, left: 16, display: 'flex', flexDirection: 'column', gap: 6, zIndex: 20 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{
                                width: 8, height: 8, borderRadius: '50%',
                                background: isRunning ? 'var(--green)' : 'var(--text-ghost)',
                                boxShadow: isRunning ? '0 0 8px var(--green)' : 'none',
                                animation: isRunning ? 'blink 1s infinite' : 'none',
                            }} />
                            <span style={{ color: isRunning ? 'var(--green)' : 'var(--text-dim)', fontSize: 12, fontWeight: 700, letterSpacing: '0.05em' }}>
                                {isRunning ? 'SCANNING' : 'STANDBY'}
                            </span>
                        </div>

                        {/* Camera Selector */}
                        {!isRunning && availableCameras.length > 1 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <select
                                    value={selectedCamera}
                                    onChange={(e) => setSelectedCamera(e.target.value)}
                                    style={{
                                        background: 'rgba(0,0,0,0.4)', color: 'var(--cyan)', border: '1px solid var(--cyan-border)',
                                        borderRadius: 4, fontSize: 10, padding: '2px 6px', outline: 'none', cursor: 'pointer',
                                        backdropFilter: 'blur(4px)', width: 'fit-content'
                                    }}
                                >
                                    {availableCameras.map(cam => (
                                        <option key={cam.deviceId} value={cam.deviceId}>
                                            {cam.label || `Camera ${cam.deviceId.slice(0, 4)}`}
                                        </option>
                                    ))}
                                </select>
                                <button
                                    onClick={() => getCameras(true)}
                                    style={{ background: 'none', border: 'none', color: 'var(--text-dim)', fontSize: 10, cursor: 'pointer' }}
                                    title="Refresh camera list"
                                >
                                    ↻
                                </button>
                            </div>
                        )}

                        {isRunning && (
                            <div style={{ display: 'flex', flexDirection: 'column', paddingLeft: 16, gap: 2 }}>
                                <div style={{ fontSize: 10, color: sessionId ? 'var(--cyan)' : 'var(--yellow)', fontWeight: 500 }}>
                                    {sessionId ? '● SYNCED' : '○ CONNECTING...'}
                                </div>
                                <div style={{ fontSize: 9, color: aiStatus === 'online' ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>
                                    {aiStatus === 'online' ? 'AI ENGINE: READY' : 'AI ENGINE: OFFLINE'}
                                </div>
                            </div>
                        )}
                    </div>

                    {isRunning && (
                        <div style={{ position: 'absolute', top: 16, right: 16, color: 'var(--text-dim)', fontSize: 11, zIndex: 20 }}>
                            {new Date().toLocaleTimeString()}
                        </div>
                    )}

                    {/* Idle state */}
                    {!isRunning && !isLoading && (
                        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, zIndex: 1 }}>
                            <div style={{ opacity: 0.15 }}><Icon name="camera" size={64} /></div>
                            <div style={{ color: 'var(--text-invisible)', fontSize: 13 }}>
                                {cameraError ? 'System Error' : 'Camera feed inactive'}
                            </div>
                        </div>
                    )}

                    {isLoading && (
                        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)', zIndex: 2 }}>
                            <div className="spinner" />
                            <div style={{ color: 'var(--text-secondary)', fontSize: 14, fontWeight: 500 }}>Initializing system...</div>
                        </div>
                    )}

                    {/* Camera error banner */}
                    {cameraError && (
                        <div style={{
                            position: 'absolute', bottom: 85, left: '50%', transform: 'translateX(-50%)',
                            background: 'var(--red-bg)', border: '1px solid var(--red-border)',
                            borderRadius: 8, padding: '8px 16px', color: 'var(--red)', fontSize: 12,
                            zIndex: 30, textAlign: 'center', minWidth: '80%'
                        }}>{cameraError}</div>
                    )}

                    {/* Start/Stop button - PLACED AT BOTTOM WITH HIGH Z-INDEX */}
                    <div style={{ position: 'absolute', bottom: 25, left: '50%', transform: 'translateX(-50%)', zIndex: 100 }}>
                        <button
                            onClick={isRunning ? handleStop : handleStart}
                            disabled={isLoading}
                            className={isRunning ? 'btn btn-danger' : 'btn btn-primary'}
                            style={{ borderRadius: 50, padding: '12px 32px', minWidth: 200, boxShadow: '0 4px 15px rgba(0,0,0,0.3)' }}
                        >
                            {isLoading ? (
                                <div className="spinner-sm" />
                            ) : (
                                <>
                                    <Icon name={isRunning ? 'stop' : 'camera'} size={18} />
                                    <span style={{ marginLeft: 8 }}>{isRunning ? 'STOP SESSION' : 'START SESSION'}</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Detection Feed */}
            <div style={{
                background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                borderRadius: 18, display: 'flex', flexDirection: 'column', overflow: 'hidden',
            }}>
                <div style={{ padding: '16px 18px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <div style={{ color: 'var(--text-secondary)', fontWeight: 700, fontSize: 14 }}>Live Detections</div>
                        <div style={{ color: 'var(--text-ghost)', fontSize: 11, marginTop: 2 }}>{detected.length} logged this session</div>
                    </div>
                    <div style={{
                        background: 'var(--green-bg)', border: '1px solid var(--green-border)',
                        borderRadius: 8, padding: '4px 10px', color: 'var(--green)', fontSize: 12, fontWeight: 600,
                    }}>{detected.length}</div>
                </div>

                <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
                    {detected.length === 0 && (
                        <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-invisible)', fontSize: 13 }}>
                            {isRunning ? 'Scanning for faces...' : 'Start session to see live detections'}
                        </div>
                    )}
                    {detected.map((d, i) => (
                        <div key={`${d.user_id}-${i}`} style={{
                            padding: '10px 18px', display: 'flex', alignItems: 'center', gap: 10,
                            borderBottom: '1px solid rgba(255,255,255,0.04)',
                            animation: i === 0 ? 'slideIn 0.3s ease' : 'none',
                            background: i === 0 ? 'rgba(110,231,247,0.04)' : 'transparent',
                        }}>
                            <Avatar name={d.user_name || 'U'} size={32} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.user_name}</div>
                                <div style={{ color: 'var(--text-ghost)', fontSize: 11 }}>{d.time}</div>
                            </div>
                            <div style={{
                                padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                                background: 'var(--green-bg)', color: 'var(--green)',
                            }}>
                                ✓ {d.confidence ? `${Math.round(d.confidence * 100)}%` : ''}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default LivePage;
