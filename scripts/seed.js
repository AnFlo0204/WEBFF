require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const { connectDatabase } = require('../config/database');
const Key = require('../models/Key');
const SystemConfig = require('../models/SystemConfig');

async function seed() {
  await connectDatabase();

  const demoKey = 'ANHUYNH-FREE30D';
  const exists = await Key.findOne({ keyString: demoKey });

  if (!exists) {
    const expiredAt = new Date();
    expiredAt.setDate(expiredAt.getDate() + 30);
    await Key.create({
      keyString: demoKey,
      durationDays: 30,
      status: 'active',
      boundIP: null,
      expiredAt,
    });
    console.log('[Seed] Đã tạo key demo:', demoKey);
  } else {
    console.log('[Seed] Key demo đã tồn tại:', demoKey);
  }

  await SystemConfig.getSingleton();
  console.log('[Seed] SystemConfig sẵn sàng.');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
