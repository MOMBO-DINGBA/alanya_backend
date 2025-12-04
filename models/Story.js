const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  contentUrl: { type: String, required: true }, // URL image/video
  mediaType: { type: String, enum: ['image', 'video'], default: 'image' },
  duration: { type: Number, default: 5000 },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true } // TTL index could be added here
});

module.exports = mongoose.model('Story', schema);