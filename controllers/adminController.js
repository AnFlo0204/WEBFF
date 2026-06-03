const Key = require('../models/Key');
const LoginLog = require('../models/LoginLog');
const SystemConfig = require('../models/SystemConfig');
const { generateKeyString } = require('../utils/generateKey');

const ALLOWED_DURATIONS = [1, 7, 30];

async function adminLogin(req, res) {
  try {
    const { adminKey } = req.body || {};
    if (adminKey !== (process.env.ADMIN_KEY || 'Admin123')) {
      return res.status(401).json({ success: false, message: 'Mã Admin không đúng.' });
    }
    req.session.isAdmin = true;
    return res.json({ success: true, message: 'Đăng nhập Admin thành công.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

async function adminLogout(req, res) {
  req.session.destroy(() => res.json({ success: true }));
}

async function adminMe(req, res) {
  res.json({ success: true, isAdmin: Boolean(req.session?.isAdmin) });
}

async function listKeys(req, res) {
  try {
    const keys = await Key.find().sort({ createdAt: -1 }).lean();
    return res.json({ success: true, data: keys });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

async function createKey(req, res) {
  try {
    const durationDays = Number(req.body?.durationDays);
    if (!ALLOWED_DURATIONS.includes(durationDays)) {
      return res.status(400).json({ success: false, message: 'durationDays: 1, 7 hoặc 30.' });
    }

    const expiredAt = new Date();
    expiredAt.setDate(expiredAt.getDate() + durationDays);

    let keyString = generateKeyString();
    for (let i = 0; i < 5; i += 1) {
      if (!(await Key.findOne({ keyString }))) break;
      keyString = generateKeyString();
    }

    const keyDoc = await Key.create({
      keyString,
      durationDays,
      status: 'active',
      browserFingerprint: null,
      expiredAt,
    });

    return res.status(201).json({ success: true, data: keyDoc });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

async function updateKeyStatus(req, res) {
  try {
    const { status } = req.body || {};
    if (!['active', 'banned'].includes(status)) {
      return res.status(400).json({ success: false, message: 'status: active | banned' });
    }
    const keyDoc = await Key.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!keyDoc) return res.status(404).json({ success: false, message: 'Không tìm thấy key.' });
    return res.json({ success: true, data: keyDoc });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

/** Reset Device Fingerprint → null */
async function resetKeyFingerprint(req, res) {
  try {
    const keyDoc = await Key.findByIdAndUpdate(
      req.params.id,
      { browserFingerprint: null },
      { new: true }
    );
    if (!keyDoc) return res.status(404).json({ success: false, message: 'Không tìm thấy key.' });
    return res.json({
      success: true,
      message: 'Đã reset fingerprint — khách đăng nhập lại từ thiết bị mới.',
      data: keyDoc,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

async function getSystemConfig(req, res) {
  try {
    const config = await SystemConfig.getSingleton();
    return res.json({ success: true, data: config });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

async function updateSystemConfig(req, res) {
  try {
    const { downloadTitle, downloadLink } = req.body || {};
    const config = await SystemConfig.getSingleton();
    if (downloadTitle !== undefined) config.downloadTitle = String(downloadTitle).trim();
    if (downloadLink !== undefined) config.downloadLink = String(downloadLink).trim();
    await config.save();
    return res.json({ success: true, data: config });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

async function getLoginLogs(req, res) {
  try {
    const limit = Math.min(Number(req.query.limit) || 300, 500);
    const logs = await LoginLog.find().sort({ timestamp: -1 }).limit(limit).lean();
    return res.json({ success: true, data: logs });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

module.exports = {
  adminLogin,
  adminLogout,
  adminMe,
  listKeys,
  createKey,
  updateKeyStatus,
  resetKeyFingerprint,
  getSystemConfig,
  updateSystemConfig,
  getLoginLogs,
};
