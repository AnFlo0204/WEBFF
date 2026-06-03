const CryptoJS = require('crypto-js');

/**
 * Mã hóa AES-256 payload JSON — client giải mã bằng cùng secret (crypto-js).
 */
function getSecret() {
  return process.env.AES_SECRET || process.env.SESSION_SECRET || 'change-me-aes-secret';
}

function encryptPayload(data) {
  const plaintext = JSON.stringify(data);
  return CryptoJS.AES.encrypt(plaintext, getSecret()).toString();
}

function decryptPayload(ciphertext) {
  const bytes = CryptoJS.AES.decrypt(ciphertext, getSecret());
  const decoded = bytes.toString(CryptoJS.enc.Utf8);
  if (!decoded) throw new Error('Giải mã thất bại');
  return JSON.parse(decoded);
}

/** Trả về envelope chuẩn cho API nhạy cảm */
function encryptedResponse(data) {
  return {
    success: true,
    encrypted: true,
    payload: encryptPayload(data),
  };
}

module.exports = { encryptPayload, decryptPayload, encryptedResponse };
