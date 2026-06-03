const mongoose = require('mongoose');

const downloadItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    downloadUrl: { type: String, required: true, trim: true },
    buttonLabel: { type: String, default: 'Cài đặt', trim: true },
    category: { type: String, enum: ['free', 'premium'], default: 'free' },
    /** Nhóm hiển thị (Premium): VD "Các Dạng AimLock + Data Game ( IOS )" */
    sectionTitle: { type: String, default: '', trim: true },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('DownloadItem', downloadItemSchema);
