const express = require('express');
const router = express.Router();

// Placeholder user routes
router.post('/register', (req, res) => {
  res.status(201).json({ message: 'User registered' });
});

router.post('/login', (req, res) => {
  res.status(200).json({ message: 'User logged in', token: 'sample-jwt-token' });
});

module.exports = router;
