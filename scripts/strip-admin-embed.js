const fs = require('fs');
const path = require('path');
const p = path.join(__dirname, '..', 'public', 'index.html');
let s = fs.readFileSync(p, 'utf8');
const start = '    <!-- Admin: /admin.html -->';
const end = '    <script src="/js/admin-panel.js"></script>';
const i = s.indexOf(start);
const j = s.indexOf(end);
if (i < 0 || j < 0) {
  console.error('markers not found', i, j);
  process.exit(1);
}
const inject = `
    <script src="https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.2.0/crypto-js.min.js"></script>
    <script src="/js/client-config.js"></script>
    <script src="/js/fingerprint.js"></script>
    <script src="/js/secure-client.js"></script>
`;
s = s.slice(0, i) + inject + s.slice(j + end.length);
fs.writeFileSync(p, s);
console.log('OK removed', j - i, 'chars');
