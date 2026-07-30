const mongoose = require('mongoose');

async function connectDB() {
  try {
    const conn = await mongoose.connect('mongodb://localhost:27017/user-auth-db', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ MongoDB connected');
    return conn;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  }
}

module.exports = connectDB;
