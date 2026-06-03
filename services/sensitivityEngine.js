const AdminPresetSensitivity = require('../models/AdminPresetSensitivity');

const PLAY_STYLES = ['OneShot', 'DragHeadshot'];

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

/**
 * Giá trị "gần max" nhưng dưới 100 — tránh rung tâm khi quá cao.
 */
function nearMaxSensitivity(base, factors) {
  const raw = base * factors;
  const capped = Math.min(99, Math.round(raw));
  return clamp(capped, 45, 99);
}

/**
 * Bước 1: Preset admin. Bước 2: Heuristic AI mô phỏng.
 */
async function computeSensitivity({ deviceModel, dpi, screenRefreshRate, playStyle }) {
  const model = String(deviceModel || '').trim();
  if (!model) throw new Error('deviceModel là bắt buộc');

  const style = PLAY_STYLES.includes(playStyle) ? playStyle : 'DragHeadshot';

  const preset = await AdminPresetSensitivity.findOne({
    deviceModel: new RegExp(`^${model.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
  });

  if (preset) {
    return {
      source: 'admin_preset',
      deviceModel: preset.deviceModel,
      sensitivity: {
        general: preset.general,
        redDotSight: preset.redDot,
        scope2x: preset.scope2x,
        scope4x: preset.scope4x,
        fireButtonSize: preset.fireButtonSize,
        fireButtonSizeDisplay: `${preset.fireButtonSize}%`,
      },
    };
  }

  const dpiVal = clamp(Number(dpi) || 400, 120, 960);
  const hz = clamp(Number(screenRefreshRate) || 60, 30, 165);

  const dpiNorm = dpiVal / 400;
  const hzFactor = hz >= 120 ? 1.04 : hz >= 90 ? 1.02 : 1.0;

  // DPI cao → giảm nhẹ sensitivity in-game (tránh rung)
  const dpiDampen = clamp(1.02 - (dpiNorm - 1) * 0.14, 0.78, 1.05);

  const styleProfile =
    style === 'OneShot'
      ? { base: 88, spread: 0.92, fire: 52 }
      : { base: 92, spread: 0.96, fire: 44 };

  const general = nearMaxSensitivity(styleProfile.base, dpiDampen * hzFactor * 0.98);
  const redDot = nearMaxSensitivity(styleProfile.base + 4, dpiDampen * hzFactor);
  const scope2x = nearMaxSensitivity(redDot - 3, 0.99);
  const scope4x = nearMaxSensitivity(redDot - 6, 0.97);

  let fireButtonSize = styleProfile.fire;
  if (style === 'OneShot') fireButtonSize += 2;
  else fireButtonSize -= 1;
  if (dpiVal > 520) fireButtonSize -= 1;
  fireButtonSize = clamp(Math.round(fireButtonSize), 42, 55);

  return {
    source: 'ai_heuristic',
    deviceModel: model,
    meta: { dpi: dpiVal, screenRefreshRate: hz, playStyle: style },
    sensitivity: {
      general,
      redDotSight: redDot,
      scope2x,
      scope4x,
      fireButtonSize,
      fireButtonSizeDisplay: `${fireButtonSize}%`,
    },
  };
}

module.exports = { computeSensitivity, PLAY_STYLES };
