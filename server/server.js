const dotenv = require('dotenv');
const path = require('path');

// Load environment variables strictly from server/.env
const envPath = path.join(__dirname, '.env');
const dotenvResult = dotenv.config({ path: envPath });

if (dotenvResult.error) {
  console.warn(`[WARN] Could not load .env file from ${envPath}:`, dotenvResult.error.message);
}

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

// Connect to MongoDB Atlas first, then start Express server
const startServer = async () => {
  try {
    const conn = await connectDB();
    app.listen(PORT, () => {
      console.log(`✓ Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('✗ Server startup aborted: MongoDB Atlas is required.');
    process.exit(1);
  }
};

startServer();
