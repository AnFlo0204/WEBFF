const Key = require('../models/Key');
const { writeLoginLog } = require('./loginLogService');

/**
 * Xác thực Key + Khóa vân tay trình duyệt (Device Binding).
 */
async function authenticateKey(keyString, clientIp, browserFingerprint) {
  const normalizedKey = String(keyString || '').trim().toUpperCase();
  const fp = String(browserFingerprint || '').trim();

  const logBase = async (status) => {
    await writeLoginLog(normalizedKey || '(empty)', clientIp, fp, status);
  };

  if (!normalizedKey) {
    await logBase('failed_not_found');
    return {
      ok: false,
      httpStatus: 400,
      code: 'KEY_REQUIRED',
      message: 'Vui lòng nhập mã khóa bảo mật.',
    };
  }

  if (!fp || fp.length < 16) {
    await logBase('failed_device');
    return {
      ok: false,
      httpStatus: 400,
      code: 'FINGERPRINT_REQUIRED',
      message: 'Không đọc được mã thiết bị. Tải lại trang.',
    };
  }

  const keyDoc = await Key.findOne({ keyString: normalizedKey });

  if (!keyDoc) {
    await logBase('failed_not_found');
    return {
      ok: false,
      httpStatus: 401,
      code: 'KEY_INVALID',
      message: 'Mã khóa không đúng hoặc không tồn tại.',
    };
  }

  if (keyDoc.status === 'banned') {
    await logBase('failed_banned');
    return {
      ok: false,
      httpStatus: 403,
      code: 'KEY_BANNED',
      message: 'Mã khóa đã bị khóa bởi quản trị viên.',
    };
  }

  if (keyDoc.expiredAt && keyDoc.expiredAt < new Date()) {
    await logBase('failed_expired');
    return {
      ok: false,
      httpStatus: 403,
      code: 'KEY_EXPIRED',
      message: 'Mã khóa đã hết hạn sử dụng.',
    };
  }

  // —— Khóa thiết bị: lần đầu ghi fingerprint, sau đó phải khớp ——
  if (!keyDoc.browserFingerprint) {
    keyDoc.browserFingerprint = fp;
    await keyDoc.save();
  } else if (keyDoc.browserFingerprint !== fp) {
    await logBase('failed_device');
    return {
      ok: false,
      httpStatus: 403,
      code: 'DEVICE_MISMATCH',
      message: 'Sai thiết bị',
      logStatus: 'failed_device',
    };
  }

  await logBase('success');

  const remainingMs = keyDoc.expiredAt - Date.now();
  const remainingDays = Math.max(0, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)));

  return {
    ok: true,
    key: {
      keyString: keyDoc.keyString,
      status: keyDoc.status,
      expiredAt: keyDoc.expiredAt,
      durationDays: keyDoc.durationDays,
      remainingDays,
      accessLevel: keyDoc.durationDays >= 30 ? 'premium' : 'standard',
    },
  };
}

module.exports = { authenticateKey };
