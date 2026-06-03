/**
 * Lấy địa chỉ IP thực của client (hỗ trợ reverse proxy / Railway).
 */
function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    const first = String(forwarded).split(',')[0].trim();
    if (first) return normalizeIp(first);
  }

  const realIp = req.headers['x-real-ip'];
  if (realIp) return normalizeIp(String(realIp).trim());

  return normalizeIp(req.ip || req.socket?.remoteAddress || '0.0.0.0');
}

/** Chuẩn hóa IPv6-mapped IPv4 (::ffff:192.168.1.1 → 192.168.1.1) */
function normalizeIp(ip) {
  if (ip.startsWith('::ffff:')) return ip.slice(7);
  return ip;
}

module.exports = { getClientIp };
