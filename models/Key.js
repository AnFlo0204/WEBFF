const mongoose = require('mongoose');

const keySchema = new mongoose.Schema(
  {
    keyString: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    durationDays: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      enum: ['active', 'banned'],
      default: 'active',
    },
    /** Hash thiết bị (FingerprintJS mô phỏng) — khóa 1 key / 1 trình duyệt */
    browserFingerprint: {
      type: String,
      default: null,
    },
    expiredAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    createdAt: 'createdAt',
    updatedAt: false,
  }
);

module.exports = mongoose.model('Key', keySchema);
