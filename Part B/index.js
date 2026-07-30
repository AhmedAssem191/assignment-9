const express = require('express');
const connectDB = require('./config/db');
const userRoutes = require('./routes/userRoutes');
const noteRoutes = require('./routes/noteRoutes');

const app = express();
app.use(express.json());

app.use('/users', userRoutes);
app.use('/notes', noteRoutes);

connectDB().then(() => {
  app.listen(3000, () => console.log('🚀 Server on port 3000'));
});
