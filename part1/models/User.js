const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  Password: {
    type: String,
    required: true,
  },
  Phone: {
    type: String,
    required: true,
  },
  age: {
    type: Number,
    min: [18, 'Age must be at least 18'],
    max: [60, 'Age must be at most 60'],
  },
});

module.exports = mongoose.model('User', userSchema);
