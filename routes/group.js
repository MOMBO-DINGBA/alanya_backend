const router = require('express').Router();
const Group = require('../models/Group');
const auth = require('../middleware/auth');

router.post('/', auth, async (req, res) => {
  try {
    const { name, members } = req.body; // members = array of userIds
    // Ajouter le créateur aux membres
    const allMembers = [...new Set([...members, req.user.id])];

    const group = new Group({
      name,
      creatorId: req.user.id,
      members: allMembers
    });
    
    await group.save();
    res.status(201).json({ 
      groupId: group._id, 
      name: group.name, 
      members: group.members 
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;