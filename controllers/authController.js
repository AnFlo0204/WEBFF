const { getClientIp } = require('../utils/getClientIp');
const { authenticateKey } = require('../services/keyAuthService');
const SystemConfig = require('../models/SystemConfig');
const { encryptedResponse } = require('../utils/cryptoPayload');

async function verifyKey(req, res) {
  try {
    const keyString = req.body?.keyString || req.body?.key;
    const browserFingerprint = req.body?.browserFingerprint || req.body?.fingerprint;
    const clientIp = getClientIp(req);
    const adminKey = process.env.ADMIN_KEY || 'Admin123';

    if (String(keyString || '').trim() === adminKey) {
      req.session.isAdmin = true;
      return res.json({
        success: true,
        role: 'admin',
        message: 'Chuyển hướng Admin Dashboard.',
        redirect: '/admin.html',
      });
    }

    const result = await authenticateKey(keyString, clientIp, browserFingerprint);

    if (!result.ok) {
      return res.status(result.httpStatus).json({
        success: false,
        code: result.code,
        message: result.message,
      });
    }

    return res.json({
      success: true,
      role: 'user',
      message: 'Xác thực thành công.',
      data: result.key,
    });
  } catch (err) {
    console.error('[authController.verifyKey]', err);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

async function logout(req, res) {
  req.session.destroy(() => res.json({ success: true }));
}

/** GET /api/config/download — payload mã hóa AES */
async function getDownloadConfig(req, res) {
  try {
    const config = await SystemConfig.getSingleton();
    return res.json(
      encryptedResponse({
        downloadTitle: config.downloadTitle,
        downloadLink: config.downloadLink,
      })
    );
  } catch (err) {
    console.error('[authController.getDownloadConfig]', err);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

module.exports = { verifyKey, logout, getDownloadConfig };
