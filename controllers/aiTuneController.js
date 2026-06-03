const { computeSensitivity, PLAY_STYLES } = require('../services/sensitivityEngine');
const { encryptedResponse } = require('../utils/cryptoPayload');

async function tuneSensitivity(req, res) {
  try {
    const { deviceModel, dpi, screenRefreshRate, playStyle } = req.body || {};

    if (!deviceModel || String(deviceModel).trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Thiếu deviceModel.' });
    }

    if (playStyle && !PLAY_STYLES.includes(playStyle)) {
      return res.status(400).json({
        success: false,
        message: `playStyle: ${PLAY_STYLES.join(' | ')}`,
      });
    }

    const result = await computeSensitivity({
      deviceModel,
      dpi,
      screenRefreshRate,
      playStyle: playStyle || 'DragHeadshot',
    });

    return res.json(
      encryptedResponse({
        message: result.source === 'admin_preset' ? 'Preset thiết bị' : 'AI Heuristic',
        ...result,
      })
    );
  } catch (err) {
    console.error('[aiTuneController]', err);
    return res.status(500).json({ success: false, message: 'Lỗi phân tích độ nhạy.' });
  }
}

module.exports = { tuneSensitivity };
