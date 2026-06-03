const Key = require('../models/Key');
const SystemConfig = require('../models/SystemConfig');

async function bootstrapData() {
  await SystemConfig.getSingleton();

  const demoKey = 'ANHUYNH-FREE30D';
  if (!(await Key.findOne({ keyString: demoKey }))) {
    const expiredAt = new Date();
    expiredAt.setDate(expiredAt.getDate() + 30);
    await Key.create({
      keyString: demoKey,
      durationDays: 30,
      status: 'active',
      browserFingerprint: null,
      expiredAt,
    });
    console.log('[Bootstrap] Key demo:', demoKey);
  }
}

module.exports = { bootstrapData };
