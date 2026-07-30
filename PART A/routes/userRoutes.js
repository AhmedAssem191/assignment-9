const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { authMiddleware, JWT_SECRET } = require('../middleware/auth');

// ─────────────────────────────────────────────
// 1. POST /users/signup
//    Hash password, encrypt phone, check duplicate email
// ─────────────────────────────────────────────
router.post('/signup', async (req, res) => {
  try {
    const { name, email, Password, Phone, age } = req.body;

    // Check duplicate email
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: 'Email already exists.' });
    }

    // Hash the password (salt rounds = 10)
    const hashedPassword = await bcrypt.hash(Password, 10);

    // Encrypt the phone (treated as sensitive — also hashed)
    const encryptedPhone = await bcrypt.hash(Phone, 10);

    const user = new User({
      name,
      email,
      Password: hashedPassword,
      Phone: encryptedPhone,
      age,
    });

    await user.save();

    res.status(201).json({ message: 'User added successfully.' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─────────────────────────────────────────────
// 2. POST /users/login
//    Verify email + password, return JWT (1 hour)
// ─────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, Password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Compare plain password with hashed one
    const isMatch = await bcrypt.compare(Password, user.Password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Sign JWT with userId, expires in 1 hour
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '1h' });

    res.status(200).json({ message: 'Login successful', token });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─────────────────────────────────────────────
// 3. PATCH /users
//    Update user info (not password), userId from token
// ─────────────────────────────────────────────
router.patch('/', authMiddleware, async (req, res) => {
  try {
    const { name, email, age } = req.body;

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // If updating email, ensure it's not already taken by another user
    if (email && email !== user.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) {
        return res.status(400).json({ message: 'Email already exists.' });
      }
      user.email = email;
    }

    if (name) user.name = name;
    if (age)  user.age  = age;

    await user.save();

    res.status(200).json({ message: 'User updated.' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─────────────────────────────────────────────
// 4. DELETE /users
//    Delete logged-in user, userId from token
// ─────────────────────────────────────────────
router.delete('/', authMiddleware, async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({ message: 'User deleted' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─────────────────────────────────────────────
// 5. GET /users
//    Get logged-in user data, userId from token
// ─────────────────────────────────────────────
router.get('/', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json(user);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
