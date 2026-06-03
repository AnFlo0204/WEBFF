const { getClientIp } = require('../utils/getClientIp');
const { authenticateKey } = require('../services/keyAuthService');

async function verifyKeyMiddleware(req, res, next) {
  try {
    const keyString = req.body?.keyString || req.headers['x-api-key'];
    const browserFingerprint = req.body?.browserFingerprint || req.headers['x-fingerprint'];
    const clientIp = getClientIp(req);

    const result = await authenticateKey(keyString, clientIp, browserFingerprint);
    if (!result.ok) {
      return res.status(result.httpStatus).json({
        success: false,
        message: result.message,
      });
    }
    req.authKey = result.key;
    next();
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi xác thực.' });
  }
}

module.exports = { verifyKeyMiddleware };
