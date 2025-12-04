const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  phone: { type: String, required: true, unique: true },
  name: { type: String, default: 'Nouvel Utilisateur' },
  about: { type: String, default: 'Salut, j\'utilise Alanaya !' },
  profileImage: { type: String, default: '' },
  isOnline: { type: Boolean, default: false },
  lastSeen: { type: Date, default: Date.now },
  // Pour la démo (ne pas faire ça en prod)
  otp: String,
  otpExpires: Date
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);