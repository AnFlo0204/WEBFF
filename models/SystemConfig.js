const mongoose = require('mongoose');

const systemConfigSchema = new mongoose.Schema(
  {
    downloadTitle: { type: String, default: 'Tải xuống tệp cấu hình' },
    downloadLink: { type: String, default: '#' },
  },
  { timestamps: true }
);

systemConfigSchema.statics.getSingleton = async function getSingleton() {
  let doc = await this.findOne();
  if (!doc) {
    doc = await this.create({
      downloadTitle: 'Tải xuống cấu hình Free Fire',
      downloadLink: '#',
    });
  }
  return doc;
};

module.exports = mongoose.model('SystemConfig', systemConfigSchema);
