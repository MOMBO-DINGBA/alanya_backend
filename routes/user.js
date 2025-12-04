const router = require('express').Router();
const User = require('../models/User');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// Config Multer spécifique
const storage = multer.diskStorage({
  destination: 'uploads/avatars/',
  filename: (req, file, cb) => cb(null, `avatar-${Date.now()}${path.extname(file.originalname)}`)
});
const upload = multer({ storage });

// Helper URL
const getFullUrl = (req, path) => path ? `${process.env.BASE_URL}/${path}` : null;

router.get('/me', auth, async (req, res) => {
  const user = await User.findById(req.user.id);
  res.json({
    ...user.toObject(),
    id: user._id,
    profileImage: getFullUrl(req, user.profileImage)
  });
});

router.patch('/me', auth, upload.single('profileImage'), async (req, res) => {
  const updates = { ...req.body };
  if (req.file) updates.profileImage = req.file.path.replace(/\\/g, '/'); // Windows fix

  const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true });
  res.json({
    ...user.toObject(),
    id: user._id,
    profileImage: getFullUrl(req, user.profileImage)
  });
});

router.get('/search', auth, async (req, res) => {
  const users = await User.find({
    name: { $regex: req.query.query, $options: 'i' },
    _id: { $ne: req.user.id }
  });
  res.json(users.map(u => ({
    ...u.toObject(),
    id: u._id,
    profileImage: getFullUrl(req, u.profileImage)
  })));
});

module.exports = router;