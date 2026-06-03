const mongoose = require('mongoose');

const adminPresetSchema = new mongoose.Schema(
  {
    deviceModel: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    general: { type: Number, required: true, min: 0, max: 200 },
    redDot: { type: Number, required: true, min: 0, max: 200 },
    scope2x: { type: Number, required: true, min: 0, max: 200 },
    scope4x: { type: Number, required: true, min: 0, max: 200 },
    fireButtonSize: { type: Number, required: true, min: 42, max: 55 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AdminPresetSensitivity', adminPresetSchema);
