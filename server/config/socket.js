import { Server } from 'socket.io';

let io;

export const initSocket = (httpServer) => {
    io = new Server(httpServer, {
        cors: {
            origin: process.env.CLIENT_URL || 'http://localhost:5173',
            methods: ['GET', 'POST'],
            credentials: true,
        },
    });

    io.on('connection', (socket) => {
        console.log(`🔌 Socket connected: ${socket.id}`);

        socket.on('join:session', (sessionId) => {
            socket.join(`session:${sessionId}`);
            console.log(`📡 Socket ${socket.id} joined session ${sessionId}`);
        });

        socket.on('leave:session', (sessionId) => {
            socket.leave(`session:${sessionId}`);
        });

        socket.on('disconnect', () => {
            console.log(`🔌 Socket disconnected: ${socket.id}`);
        });
    });

    return io;
};

export const getIO = () => {
    if (!io) throw new Error('Socket.IO not initialized');
    return io;
};
