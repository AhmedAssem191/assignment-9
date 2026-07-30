const mongoose = require('mongoose');

async function connectDB() {
  await mongoose.connect('mongodb://localhost:27017/stickyNotes');
  console.log('✅ MongoDB connected via Mongoose');
}

module.exports = connectDB;
