const router = require('express').Router();
const Message = require('../models/Message');
const Group = require('../models/Group');
const User = require('../models/User');
const auth = require('../middleware/auth');

// Helper URL
const getFullUrl = (req, path) => path ? `${process.env.BASE_URL}/${path}` : null;

router.get('/', auth, async (req, res) => {
  try {
    const myId = req.user.id;

    // 1. Récupérer les Groupes dont je suis membre
    const groups = await Group.find({ members: myId });
    const groupIds = groups.map(g => g._id);

    // 2. Trouver les derniers messages (Privés et Groupes)
    // C'est une simplification. Pour la prod, on utilise une aggregation MongoDB plus complexe.
    const allMessages = await Message.find({
      $or: [
        { senderId: myId },
        { recipientId: myId },
        { groupId: { $in: groupIds } }
      ]
    }).sort({ timestamp: -1 });

    const chatMap = new Map();

    for (const msg of allMessages) {
      let chatId;
      let isGroup = false;

      if (msg.groupId) {
        chatId = msg.groupId.toString();
        isGroup = true;
      } else {
        // ID composite pour chat privé
        chatId = [msg.senderId.toString(), msg.recipientId.toString()].sort().join('--');
      }

      if (!chatMap.has(chatId)) {
        chatMap.set(chatId, { message: msg, isGroup, realId: msg.groupId || (msg.senderId == myId ? msg.recipientId : msg.senderId) });
      }
    }

    // 3. Formater pour Flutter
    const result = [];
    for (const [key, data] of chatMap) {
      const { message, isGroup, realId } = data;
      
      let chatItem = {
        chatId: key, // Pour le routing Flutter
        lastMessage: message.content || (message.type === 'image' ? '📷 Photo' : 'Fichier'),
        lastMessageTime: message.timestamp,
        lastMessageSenderId: message.senderId,
        isGroup: isGroup,
        unreadCount: 0 
      };

      if (isGroup) {
        const group = groups.find(g => g._id.toString() === realId.toString());
        if (group) {
          chatItem.groupName = group.name;
          chatItem.groupImageUrl = getFullUrl(req, group.groupImage);
          chatItem.chatId = group._id; // Flutter utilise l'ID du groupe
        }
      } else {
        const user = await User.findById(realId);
        if (user) {
          chatItem.user = {
            id: user._id,
            name: user.name,
            profileImage: getFullUrl(req, user.profileImage),
            isOnline: user.isOnline,
            lastSeen: user.lastSeen
          };
          // Si c'est privé, l'ID du chat est l'ID de l'autre user pour Flutter router
          chatItem.chatId = user._id; 
        }
      }
      result.push(chatItem);
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;