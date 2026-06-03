const mongoose = require('mongoose');

/**
 * Kết nối MongoDB — tách riêng để tái sử dụng trong server và script seed.
 */
async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/anhuynh_auth';

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
  });
  console.log('[DB] Đã kết nối MongoDB:', uri.replace(/\/\/.*@/, '//***@'));
}

module.exports = { connectDatabase };
