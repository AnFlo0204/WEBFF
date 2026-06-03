/**
 * Chặn truy cập API admin nếu chưa đăng nhập session.
 */
function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  }
  return res.status(401).json({
    success: false,
    message: 'Yêu cầu đăng nhập quản trị viên.',
  });
}

module.exports = { requireAdmin };
