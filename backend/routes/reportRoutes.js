const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

// Placeholder routes - will be implemented later
router.get('/', protect, (req, res) => {
  res.json({ message: 'Reports route working' });
});

module.exports = router;