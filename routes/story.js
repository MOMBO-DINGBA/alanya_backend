const router = require('express').Router();
const Story = require('../models/Story');
const User = require('../models/User');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: 'uploads/stories/',
  filename: (req, file, cb) => cb(null, `story-${Date.now()}${path.extname(file.originalname)}`)
});
const upload = multer({ storage });
const getFullUrl = (req, path) => path ? `${process.env.BASE_URL}/${path}` : null;

// Poster une story
router.post('/', auth, upload.single('storyMedia'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Média manquant' });
  
  const story = new Story({
    user: req.user.id,
    contentUrl: req.file.path.replace(/\\/g, '/'),
    mediaType: req.body.type || 'image',
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h
  });
  
  await story.save();
  res.status(201).json({ storyId: story._id, url: getFullUrl(req, story.contentUrl) });
});

// Récupérer les stories actives
router.get('/', auth, async (req, res) => {
  // Trouver les stories non expirées
  const stories = await Story.find({ expiresAt: { $gt: new Date() } })
    .populate('user')
    .sort({ createdAt: 1 });

  // Grouper par utilisateur (Format attendu par Flutter)
  const grouped = {};
  
  for (const s of stories) {
    const uid = s.user._id.toString();
    if (!grouped[uid]) {
      grouped[uid] = {
        user: {
          id: s.user._id,
          name: s.user.name,
          profileImage: getFullUrl(req, s.user.profileImage)
        },
        items: []
      };
    }
    grouped[uid].items.push({
      url: getFullUrl(req, s.contentUrl),
      mediaType: s.mediaType,
      duration: s.duration
    });
  }

  res.json(Object.values(grouped));
});

module.exports = router;