const mongoose = require('mongoose');
const crypto = require('crypto');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['admin', 'operator', 'driver'],
    default: 'driver'
  },
  phone: {
    type: String,
    required: true
  },
  address: {
    type: String,
    default: ''
  },
  driverId: {
    type: String,
    unique: true,
    sparse: true
  },
  rfidCard: {
    type: String,
    unique: true,
    sparse: true
  },
  pinCode: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  },
  stationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Station'
  }
}, {
  timestamps: true
});

// Simple hash function
function hashPassword(password) {
  const salt = 'fuelmanagement2024'; // Fixed salt for simplicity
  return crypto
    .createHash('sha256')
    .update(password + salt)
    .digest('hex');
}

// Hash password before saving
userSchema.pre('save', function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  this.password = hashPassword(this.password);
  next();
});

// Method to check password
userSchema.methods.matchPassword = function(enteredPassword) {
  return this.password === hashPassword(enteredPassword);
};

module.exports = mongoose.model('User', userSchema);