// Writes tests/vectors.json: the QR codes that Project Nayuki's reference
// library makes for a fixed set of inputs. The tests then check that
// index.html makes exactly the same codes. See tools/README.md for setup.
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { maxBytesFor, testBytes, gridText } = require('../tests/load-encoder.js');

const REFERENCE = 'reference/build/qrcodegen.js';
const ref = vm.createContext({});
vm.runInContext(fs.readFileSync(new URL(REFERENCE, import.meta.url), 'utf8') + '\nthis.q = qrcodegen;', ref);
const { QrCode, QrSegment } = ref.q;
const LEVELS = [QrCode.Ecc.LOW, QrCode.Ecc.MEDIUM, QrCode.Ecc.QUARTILE, QrCode.Ecc.HIGH];
const NAMES = ['L', 'M', 'Q', 'H'];

const sha256 = text => crypto.createHash('sha256').update(text).digest('hex');
const grid = qr => Array.from({ length: qr.size }, (_, y) => Array.from({ length: qr.size }, (_, x) => qr.getModule(x, y)));
const segments = (bytes, utf8Marker) =>
  (utf8Marker ? [QrSegment.makeEci(26)] : []).concat([QrSegment.makeBytes(Array.from(bytes))]);

// 1. Every level, version and mask, filled to capacity, with and without the UTF-8 marker.
const fixed = [];
for (let level = 0; level < 4; level++)
  for (let version = 1; version <= 40; version++)
    for (const utf8Marker of [false, true]) {
      const length = maxBytesFor(version, level, utf8Marker);
      const seed = version * 4 + level + (utf8Marker ? 160 : 0);
      const bytes = testBytes(length, seed);
      const grids = [];
      for (let mask = 0; mask < 8; mask++)
        grids.push(gridText(grid(QrCode.encodeSegments(segments(bytes, utf8Marker), LEVELS[level], version, version, mask, false))));
      fixed.push({ level: NAMES[level], version, utf8Marker, length, seed, allMasksSha256: sha256(grids.join('\n\n')) });
    }

// 2. Whole texts, with size, level and mask chosen automatically.
let state = 12345;                       // a small random-number generator with a fixed start
const random = () => { state = (state * 1103515245 + 12345) % 2147483648; return state / 2147483648; };
const pieces = ['a', 'Z', '7', ' ', '/', ':', '\n', '<', '"', '&', 'é', 'ж', '漢', '€', '😀', '🇺🇸'];
const texts = ['a', 'Hi', 'https://example.com/hello', 'Hello, world!', '漢字', '😀', '<script>alert(1)</script>',
               'x'.repeat(2953), 'é' + 'x'.repeat(2950), 'Ünïcödé '.repeat(246)];
for (let i = 0; i < 120; i++) {
  const length = 1 + Math.floor(random() ** 2 * 1400);
  const alphabet = i % 2 === 0 ? 10 : pieces.length;      // half plain ASCII, half mixed
  let text = '';
  for (let j = 0; j < length; j++) text += pieces[Math.floor(random() * alphabet)];
  texts.push(text);
}
const automatic = [];
for (const text of texts) {
  const bytes = new TextEncoder().encode(text);
  const utf8Marker = bytes.some(b => b > 127);
  if (bytes.length > (utf8Marker ? 2952 : 2953)) continue;
  const qr = QrCode.encodeSegments(segments(bytes, utf8Marker), QrCode.Ecc.LOW, 1, 40, -1, true);
  automatic.push({ text, version: qr.version, level: NAMES[qr.errorCorrectionLevel.ordinal], mask: qr.mask, sha256: sha256(gridText(grid(qr))) });
}

const commit = process.env.REFERENCE_COMMIT || 'unknown';
const out = {
  about: 'QR codes made by Project Nayuki\'s QR Code generator (https://github.com/nayuki/QR-Code-generator), ' +
         `TypeScript version, commit ${commit}. Grids are written one row per line, 1 = dark, 0 = light.`,
  testBytes: 'byte i of a fixed test is (i * 37 + seed) % 256',
  fixed,
  automatic,
};
fs.writeFileSync(new URL('../tests/vectors.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log(`wrote ${fixed.length} fixed and ${automatic.length} automatic vectors`);
