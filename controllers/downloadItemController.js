const DownloadItem = require('../models/DownloadItem');
const SystemConfig = require('../models/SystemConfig');
const Key = require('../models/Key');
const LoginLog = require('../models/LoginLog');

/** GET /api/files/free — danh sách file free cho trang khách */
async function listFreeFilesPublic(req, res) {
  try {
    const config = await SystemConfig.getSingleton();
    const items = await DownloadItem.find({ category: 'free', isActive: true })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean();

    return res.json({
      success: true,
      data: {
        sectionTitle: config.freeSectionTitle,
        items,
      },
    });
  } catch (err) {
    console.error('[downloadItemController.listFreeFilesPublic]', err);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

/** GET /api/files/premium — danh sách file VIP nhóm theo sectionTitle */
async function listPremiumFilesPublic(req, res) {
  try {
    const config = await SystemConfig.getSingleton();
    const items = await DownloadItem.find({ category: 'premium', isActive: true })
      .sort({ sectionTitle: 1, sortOrder: 1, createdAt: 1 })
      .lean();

    const sectionsMap = new Map();
    items.forEach((item) => {
      const key = item.sectionTitle?.trim() || 'Khác';
      if (!sectionsMap.has(key)) sectionsMap.set(key, []);
      sectionsMap.get(key).push(item);
    });

    const sections = [...sectionsMap.entries()].map(([title, sectionItems]) => ({
      sectionTitle: title,
      items: sectionItems,
    }));

    return res.json({
      success: true,
      data: {
        mainTitle: config.premiumMainTitle,
        sections,
      },
    });
  } catch (err) {
    console.error('[downloadItemController.listPremiumFilesPublic]', err);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

/** GET /api/admin/files */
async function listFilesAdmin(req, res) {
  try {
    const category = req.query.category || 'all';
    const filter = category === 'all' ? {} : { category };
    const items = await DownloadItem.find(filter).sort({ category: 1, sectionTitle: 1, sortOrder: 1, createdAt: 1 });
    const config = await SystemConfig.getSingleton();
    return res.json({
      success: true,
      data: {
        items,
        freeSectionTitle: config.freeSectionTitle,
        premiumMainTitle: config.premiumMainTitle,
      },
    });
  } catch (err) {
    console.error('[downloadItemController.listFilesAdmin]', err);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

/** POST /api/admin/files */
async function createFile(req, res) {
  try {
    const { title, downloadUrl, buttonLabel, category, sortOrder, sectionTitle } = req.body || {};
    if (!title?.trim() || !downloadUrl?.trim()) {
      return res.status(400).json({ success: false, message: 'Cần tiêu đề và link tải.' });
    }

    const cat = category === 'premium' ? 'premium' : 'free';
    if (cat === 'premium' && !sectionTitle?.trim()) {
      return res.status(400).json({ success: false, message: 'File Premium cần tên nhóm (section).' });
    }

    const item = await DownloadItem.create({
      title: title.trim(),
      downloadUrl: downloadUrl.trim(),
      buttonLabel: buttonLabel?.trim() || (cat === 'premium' ? 'Download' : 'Cài đặt'),
      category: cat,
      sectionTitle: sectionTitle?.trim() || '',
      sortOrder: Number(sortOrder) || 0,
      isActive: true,
    });

    return res.status(201).json({ success: true, data: item });
  } catch (err) {
    console.error('[downloadItemController.createFile]', err);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

/** PATCH /api/admin/files/:id */
async function updateFile(req, res) {
  try {
    const { title, downloadUrl, buttonLabel, sortOrder, isActive, sectionTitle } = req.body || {};
    const update = {};
    if (title !== undefined) update.title = String(title).trim();
    if (downloadUrl !== undefined) update.downloadUrl = String(downloadUrl).trim();
    if (buttonLabel !== undefined) update.buttonLabel = String(buttonLabel).trim();
    if (sectionTitle !== undefined) update.sectionTitle = String(sectionTitle).trim();
    if (sortOrder !== undefined) update.sortOrder = Number(sortOrder);
    if (isActive !== undefined) update.isActive = Boolean(isActive);

    const item = await DownloadItem.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!item) return res.status(404).json({ success: false, message: 'Không tìm thấy mục.' });

    return res.json({ success: true, data: item });
  } catch (err) {
    console.error('[downloadItemController.updateFile]', err);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

/** DELETE /api/admin/files/:id */
async function deleteFile(req, res) {
  try {
    const item = await DownloadItem.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Không tìm thấy mục.' });
    return res.json({ success: true, message: 'Đã xóa mục.' });
  } catch (err) {
    console.error('[downloadItemController.deleteFile]', err);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

/** POST /api/admin/files/section-title */
async function updateFreeSectionTitle(req, res) {
  try {
    const { freeSectionTitle, premiumMainTitle } = req.body || {};
    const config = await SystemConfig.getSingleton();
    if (freeSectionTitle !== undefined) {
      config.freeSectionTitle = String(freeSectionTitle).trim();
    }
    if (premiumMainTitle !== undefined) {
      config.premiumMainTitle = String(premiumMainTitle).trim();
    }
    await config.save();
    return res.json({ success: true, data: config });
  } catch (err) {
    console.error('[downloadItemController.updateFreeSectionTitle]', err);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

/** GET /api/admin/ips — tổng hợp IP khóa & lịch sử */
async function getIpOverview(req, res) {
  try {
    const keys = await Key.find()
      .select('keyString status boundIP expiredAt durationDays createdAt')
      .sort({ updatedAt: -1 })
      .lean();

    const boundKeys = keys.filter((k) => k.boundIP);
    const unboundKeys = keys.filter((k) => !k.boundIP);

    const logs = await LoginLog.find().sort({ timestamp: -1 }).limit(300).lean();

    const ipStats = {};
    logs.forEach((log) => {
      if (!ipStats[log.ipAddress]) {
        ipStats[log.ipAddress] = { ip: log.ipAddress, count: 0, lastSeen: log.timestamp, keys: new Set() };
      }
      ipStats[log.ipAddress].count += 1;
      if (new Date(log.timestamp) > new Date(ipStats[log.ipAddress].lastSeen)) {
        ipStats[log.ipAddress].lastSeen = log.timestamp;
      }
      ipStats[log.ipAddress].keys.add(log.keyUsed);
    });

    const ipRanking = Object.values(ipStats)
      .map((row) => ({
        ip: row.ip,
        loginAttempts: row.count,
        lastSeen: row.lastSeen,
        keysUsed: [...row.keys],
      }))
      .sort((a, b) => b.loginAttempts - a.loginAttempts);

    return res.json({
      success: true,
      data: {
        summary: {
          totalKeys: keys.length,
          keysWithBoundIp: boundKeys.length,
          keysWithoutIp: unboundKeys.length,
          uniqueIpsInLogs: ipRanking.length,
        },
        boundKeys,
        unboundKeys,
        recentLogs: logs,
        ipRanking,
      },
    });
  } catch (err) {
    console.error('[downloadItemController.getIpOverview]', err);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

module.exports = {
  listFreeFilesPublic,
  listPremiumFilesPublic,
  listFilesAdmin,
  createFile,
  updateFile,
  deleteFile,
  updateFreeSectionTitle,
  getIpOverview,
};
