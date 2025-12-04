const router = require('express').Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');

router.post('/send-otp', async (req, res) => {
  const { phone } = req.body;
  // Simulation OTP pour dev local
  let user = await User.findOne({ phone });
  if (!user) user = new User({ phone });
  
  user.otp = "123456";
  user.otpExpires = Date.now() + 10 * 60000;
  await user.save();
  
  console.log(`🔑 OTP pour ${phone}: 123456`);
  res.json({ message: 'OTP envoyé' });
});

router.post('/verify-otp', async (req, res) => {
  const { phone, otp } = req.body;
  const user = await User.findOne({ phone });

  if (!user || user.otp !== otp) return res.status(400).json({ message: 'OTP Invalide' });

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
  const isNewUser = user.name === 'Utilisateur'; // Check par défaut
  
  // Clean OTP
  user.otp = undefined;
  await user.save();

  res.json({ token, isNewUser, user: { id: user._id, name: user.name } });
});

module.exports = router;