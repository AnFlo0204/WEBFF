require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { connectDatabase } = require('../config/database');
const DownloadItem = require('../models/DownloadItem');

async function run() {
  await connectDatabase();
  const result = await DownloadItem.deleteMany({});
  console.log('[Clear] Đã xóa', result.deletedCount, 'mục download trong database.');
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
