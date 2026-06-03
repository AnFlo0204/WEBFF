const AdminPresetSensitivity = require('../models/AdminPresetSensitivity');

async function listPresets(req, res) {
  try {
    const presets = await AdminPresetSensitivity.find().sort({ deviceModel: 1 }).lean();
    return res.json({ success: true, data: presets });
  } catch (err) {
    console.error('[presetController.listPresets]', err);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

async function createPreset(req, res) {
  try {
    const { deviceModel, general, redDot, scope2x, scope4x, fireButtonSize } = req.body || {};
    if (!deviceModel?.trim()) {
      return res.status(400).json({ success: false, message: 'Cần deviceModel.' });
    }

    const preset = await AdminPresetSensitivity.create({
      deviceModel: deviceModel.trim(),
      general: Number(general),
      redDot: Number(redDot),
      scope2x: Number(scope2x),
      scope4x: Number(scope4x),
      fireButtonSize: Number(fireButtonSize),
    });

    return res.status(201).json({ success: true, data: preset });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: 'Dòng máy đã có preset.' });
    }
    console.error('[presetController.createPreset]', err);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

async function updatePreset(req, res) {
  try {
    const fields = ['deviceModel', 'general', 'redDot', 'scope2x', 'scope4x', 'fireButtonSize'];
    const update = {};
    fields.forEach((f) => {
      if (req.body[f] !== undefined) {
        update[f] = f === 'deviceModel' ? String(req.body[f]).trim() : Number(req.body[f]);
      }
    });

    const preset = await AdminPresetSensitivity.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!preset) return res.status(404).json({ success: false, message: 'Không tìm thấy preset.' });
    return res.json({ success: true, data: preset });
  } catch (err) {
    console.error('[presetController.updatePreset]', err);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

async function deletePreset(req, res) {
  try {
    const preset = await AdminPresetSensitivity.findByIdAndDelete(req.params.id);
    if (!preset) return res.status(404).json({ success: false, message: 'Không tìm thấy preset.' });
    return res.json({ success: true, message: 'Đã xóa preset.' });
  } catch (err) {
    console.error('[presetController.deletePreset]', err);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
}

module.exports = { listPresets, createPreset, updatePreset, deletePreset };
