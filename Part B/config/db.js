const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const mongoDB = process.env.MONGO_URI || 'mongodb://localhost:27017/notes-app';
    await mongoose.connect(mongoDB);
    console.log('✅ MongoDB connected');
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
