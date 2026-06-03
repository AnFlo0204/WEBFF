/**
 * Giải mã payload AES từ server (crypto-js).
 */
function decryptServerPayload(encrypted) {
  if (!window.CryptoJS || !window.__AES_SECRET) {
    throw new Error('Thiếu thư viện mã hóa.');
  }
  const bytes = CryptoJS.AES.decrypt(encrypted, window.__AES_SECRET);
  const text = bytes.toString(CryptoJS.enc.Utf8);
  if (!text) throw new Error('Giải mã thất bại');
  return JSON.parse(text);
}

async function fetchDecrypted(url, options = {}) {
  const res = await fetch(url, options);
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Lỗi API');
  if (json.encrypted && json.payload) {
    return decryptServerPayload(json.payload);
  }
  return json.data ?? json;
}

window.decryptServerPayload = decryptServerPayload;
window.fetchDecrypted = fetchDecrypted;
