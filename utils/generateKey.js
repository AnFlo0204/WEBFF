const crypto = require('crypto');

/**
 * Sinh mã kích hoạt dạng ANHUYNH-XXXXXXXX (8 ký tự hex in hoa).
 */
function generateKeyString(prefix = 'ANHUYNH') {
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}-${suffix}`;
}

module.exports = { generateKeyString };
