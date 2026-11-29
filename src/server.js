require('dotenv').config();
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { readCollection } = require('./utils/store');
const appEvents = require('./utils/events');
const authRoutes = require('./routes/auth');
const notesRoutes = require('./routes/notes');
const adminRoutes = require('./routes/admin');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
  console.error('ERROR: Set JWT_SECRET in .env to a secret of at least 24 characters.');
  process.exit(1);
}

const app = express();
const server = http.createServer(app);
const allowedOrigin = process.env.CLIENT_ORIGIN || '*';
const io = new Server(server, {
  cors: { origin: allowedOrigin, methods: ['GET', 'POST'] }
});

app.use(express.json({ limit: '20kb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.get('/', (req, res) => res.json({
  message: 'Secure Connect and Communication Platform API is running.',
  endpoints: ['/api/auth/signup', '/api/auth/login', '/api/auth/me', '/api/notes', '/api/admin/users'],
  socket: 'Connect with Socket.IO and provide auth.token'
}));
app.use('/api/auth', authRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/admin', adminRoutes);
app.use((req, res) => res.status(404).json({ message: 'Route not found.' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal server error.' });
});

// Authenticate each Socket.IO connection using the same JWT issued by /api/auth/login.
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication token required.'));
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = readCollection('users').find((item) => item.id === payload.sub);
    if (!user) return next(new Error('User account not found.'));
    socket.user = { id: user.id, username: user.username };
    next();
  } catch {
    next(new Error('Invalid or expired token.'));
  }
});

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.user.username}`);
  socket.on('joinRoom', (roomName, callback) => {
    const room = typeof roomName === 'string' ? roomName.trim() : '';
    if (!room || room.length > 40 || !/^[a-zA-Z0-9_-]+$/.test(room)) {
      if (typeof callback === 'function') callback({ error: 'Room name must be 1–40 letters, numbers, _ or -.' });
      return;
    }
    socket.join(room);
    if (typeof callback === 'function') callback({ message: `Joined room ${room}.` });
    socket.to(room).emit('userJoined', { username: socket.user.username, room });
    console.log(`${socket.user.username} joined room ${room}`);
  });

  socket.on('chatMessage', (payload, callback) => {
    const room = payload && typeof payload.room === 'string' ? payload.room.trim() : '';
    const message = payload && typeof payload.message === 'string' ? payload.message.trim() : '';
    if (!room || !socket.rooms.has(room)) {
      if (typeof callback === 'function') callback({ error: 'Join the room before sending a message.' });
      return;
    }
    if (!message || message.length > 1000) {
      if (typeof callback === 'function') callback({ error: 'Message must contain 1–1000 characters.' });
      return;
    }
    const chatMessage = { username: socket.user.username, message, room, sentAt: new Date().toISOString() };
    io.to(room).emit('chatMessage', chatMessage);
    appEvents.emit('chat:message', { username: socket.user.username, room });
    if (typeof callback === 'function') callback({ message: 'Message sent.' });
  });

  socket.on('disconnect', (reason) => console.log(`User disconnected: ${socket.user.username} (${reason})`));
});

const PORT = Number(process.env.PORT) || 5000;
server.listen(PORT, () => console.log(`[server] listening on http://localhost:${PORT}`));
