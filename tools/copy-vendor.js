// Copia as bibliotecas de node_modules para public/assets/vendor.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

[
  ['qrcode-generator/qrcode.js', 'qrcode-generator/qrcode.js'],
  ['xlsx/dist/xlsx.full.min.js', 'xlsx/xlsx.full.min.js'],
  ['xlsx/LICENSE', 'xlsx/LICENSE']
].forEach(([from, to]) => fs.copyFileSync(path.join(root, 'node_modules', from), path.join(root, 'public/assets/vendor', to)));
