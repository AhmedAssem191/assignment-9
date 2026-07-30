const express = require('express');
const connectDB = require('./config/db');

const app = express();
app.use(express.json());

connectDB().then(() => {
  app.listen(3000, () => console.log('🚀 Server on port 3000'));
});
