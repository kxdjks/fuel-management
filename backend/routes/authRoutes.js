const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Register route
router.post('/register', [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('phone').notEmpty().withMessage('Phone number is required')
], authController.register);

// Login route
router.post('/login', authController.login);

// RFID Login route
router.post('/rfid-login', authController.rfidLogin);

// Get current user
router.get('/me', protect, authController.getMe);

module.exports = router;