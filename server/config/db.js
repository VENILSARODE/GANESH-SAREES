const mongoose = require('mongoose');

/**
 * Connect exclusively to MongoDB Atlas using process.env.MONGO_URI.
 * Strictly no local MongoDB fallback or localhost connections permitted.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri || !mongoUri.trim()) {
    console.error('======================================================');
    console.error('✗ CRITICAL ERROR: MONGO_URI environment variable is not defined.');
    console.error('MongoDB Atlas connection string is strictly required.');
    console.error('Please set MONGO_URI in your server/.env file or deployment environment.');
    console.error('======================================================');
    console.error('Application will not start because MongoDB Atlas is required.');
    process.exit(1);
  }

  const maskedUri = mongoUri.replace(/:([^@]+)@/, ':****@');
  console.log('Connecting to MongoDB Atlas...');

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000 // 10s connection timeout for Atlas cluster resolution
    });

    console.log('======================================================');
    console.log('✓ MongoDB Atlas connected successfully');
    console.log(`✓ Host: ${conn.connection.host}`);
    console.log(`✓ Database: ${conn.connection.name}`);
    console.log('======================================================');

    mongoose.connection.on('error', (err) => {
      console.error(`MongoDB Atlas connection error: ${err.message}`);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB Atlas connection disconnected.');
    });

    return conn;
  } catch (error) {
    console.error('======================================================');
    console.error('✗ MongoDB Atlas connection failed');
    console.error(`Error details: ${error.message}`);
    console.error(`Target URI: ${maskedUri}`);
    console.error('======================================================');
    console.error('Application will not start because MongoDB Atlas is required.');
    process.exit(1);
  }
};

module.exports = connectDB;
