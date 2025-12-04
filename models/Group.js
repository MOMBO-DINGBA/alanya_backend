const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  name: { type: String, required: true },
  creatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  groupImage: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Group', schema);