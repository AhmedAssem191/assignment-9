const express = require('express');
const connectDB = require('./config/db');
const userRoutes = require('./routes/userRoutes');

const app = express();
app.use(express.json());

app.use('/users', userRoutes);

connectDB().then(() => {
  app.listen(3000, () => console.log('🚀 Server on port 3000'));
});
