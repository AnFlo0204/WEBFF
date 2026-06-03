require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { connectDatabase } = require('../config/database');
const { bootstrapData } = require('../config/bootstrap');

async function run() {
  await connectDatabase();
  await bootstrapData();
  console.log('[Seed] Hoàn tất (key + file free mặc định nếu chưa có).');
  process.exit(0);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
