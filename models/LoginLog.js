const mongoose = require('mongoose');

const loginLogSchema = new mongoose.Schema({
  keyUsed: { type: String, required: true, trim: true },
  ipAddress: { type: String, required: true },
  fingerprintUsed: { type: String, default: '' },
  status: {
    type: String,
    enum: ['success', 'failed_device', 'failed_expired', 'failed_banned', 'failed_not_found'],
    required: true,
  },
  timestamp: { type: Date, default: Date.now, index: true },
});

module.exports = mongoose.model('LoginLog', loginLogSchema);
