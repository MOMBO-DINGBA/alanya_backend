require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
const fs = require('fs');

// Création des dossiers
['uploads/avatars', 'uploads/stories'].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connecté'))
  .catch(err => console.error('❌ Erreur MongoDB:', err));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/user'));
app.use('/api/chats', require('./routes/chat'));
app.use('/api/groups', require('./routes/group'));
app.use('/api/stories', require('./routes/story'));
// Call routes... (similaire à User/Chat)

// --- SOCKET.IO LOGIC ---
const connectedUsers = {}; // userId -> socketId

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      return next();
    } catch (e) {}
  }
  next(new Error("Authentication error"));
});

io.on('connection', async (socket) => {
  const userId = socket.userId;
  connectedUsers[userId] = socket.id;
  
  console.log(`🔌 User ${userId} connecté.`);
  
  // Rejoindre sa propre room
  socket.join(userId);
  
  // Rejoindre les rooms de ses groupes
  const Group = require('./models/Group');
  const groups = await Group.find({ members: userId });
  groups.forEach(g => socket.join(g._id.toString()));

  // Notifier contacts (Simplifié: broadcast global pour test local)
  socket.broadcast.emit('user-status-changed', { userId, status: 'online' });
  await require('./models/User').findByIdAndUpdate(userId, { isOnline: true });

  // --- MESSAGES PRIVES ---
  socket.on('private-message', async (data) => {
    const Message = require('./models/Message');
    const msg = new Message({
      senderId: userId,
      recipientId: data.toUserId,
      content: data.message.content,
      type: data.message.type,
      timestamp: new Date()
    });
    await msg.save();
    
    // Envoyer au destinataire
    io.to(data.toUserId).emit('new-private-message', { message: { ...msg.toObject(), id: msg._id } });
  });

  // --- MESSAGES DE GROUPE ---
  socket.on('group-message', async (data) => {
    const Message = require('./models/Message');
    const { groupId, message } = data;
    
    const msg = new Message({
      senderId: userId,
      groupId: groupId,
      content: message.content,
      type: message.type,
      timestamp: new Date()
    });
    await msg.save();

    // Broadcast à la room du groupe (sauf l'expéditeur)
    socket.to(groupId).emit('new-group-message', { groupId, message: { ...msg.toObject(), id: msg._id } });
  });

  // --- WEBRTC SIGNALING ---
  const relaySignal = (event, data) => {
    // Si c'est pour un groupe, c'est plus complexe (Mesh/SFU), ici on suppose appel P2P 1-1
    if (data.to) {
      io.to(data.to).emit(event, { ...data, from: userId });
    }
  };
  
  socket.on('signal-offer', (data) => relaySignal('signal-offer', data));
  socket.on('signal-answer', (data) => relaySignal('signal-answer', data));
  socket.on('signal-ice-candidate', (data) => relaySignal('signal-ice-candidate', data));

  socket.on('disconnect', async () => {
    delete connectedUsers[userId];
    await require('./models/User').findByIdAndUpdate(userId, { isOnline: false, lastSeen: new Date() });
    socket.broadcast.emit('user-status-changed', { userId, status: 'offline', last_seen: new Date() });
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => console.log(`🚀 Serveur Local Alanaya lancé sur le port ${PORT}`));