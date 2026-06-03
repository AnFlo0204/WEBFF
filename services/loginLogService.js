const LoginLog = require('../models/LoginLog');

async function writeLoginLog(keyUsed, ipAddress, fingerprintUsed, status) {
  try {
    await LoginLog.create({
      keyUsed: keyUsed || '(empty)',
      ipAddress: ipAddress || 'unknown',
      fingerprintUsed: fingerprintUsed || '',
      status,
      timestamp: new Date(),
    });
  } catch (err) {
    console.error('[LoginLog]', err.message);
  }
}

module.exports = { writeLoginLog };
