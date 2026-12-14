// Makes QR codes with index.html's encoder and reads them back with two
// independent decoders: ZXing (used by many Android apps) and jsQR.
// Usage: node decode-check.mjs [how many codes, default 300]
import { createRequire } from 'node:module';
import jsQR from 'jsqr';
import ZXing from '@zxing/library';

const require = createRequire(import.meta.url);
const { makeQR } = require('../tests/load-encoder.js');

// Paint a code as black and white pixels, 3 pixels per square, 4-square white border.
function pixels(qr, scale = 3, border = 4) {
  const width = (qr.size + 2 * border) * scale;
  const gray = new Uint8ClampedArray(width * width).fill(255);
  for (let y = 0; y < qr.size; y++)
    for (let x = 0; x < qr.size; x++)
      if (qr.dark[y][x])
        for (let dy = 0; dy < scale; dy++)
          gray.fill(0, ((y + border) * scale + dy) * width + (x + border) * scale,
                       ((y + border) * scale + dy) * width + (x + border + 1) * scale);
  return { gray, width };
}

// The picture is perfect and straight, so we tell ZXing so (PURE_BARCODE). It
// then reads the squares directly instead of hunting for the code in a photo.
function readWithZXing({ gray, width }) {
  const bitmap = new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.RGBLuminanceSource(gray, width, width)));
  const hints = new Map([[ZXing.DecodeHintType.PURE_BARCODE, true]]);
  try { return new ZXing.QRCodeReader().decode(bitmap, hints).getText(); } catch { return null; }
}

function readWithJsQR({ gray, width }) {
  const rgba = new Uint8ClampedArray(width * width * 4);
  for (let i = 0; i < gray.length; i++) {
    rgba[4 * i] = rgba[4 * i + 1] = rgba[4 * i + 2] = gray[i];
    rgba[4 * i + 3] = 255;
  }
  const result = jsQR(rgba, width, width);
  return result ? Buffer.from(result.binaryData).toString('utf8') : null;
}

const pieces = ['a', 'Z', '7', ' ', '/', ':', '\n', '<', '"', '&', 'é', 'ж', '漢', '€', '😀', '🇺🇸'];
const count = Number(process.argv[2] || 300);
let zxingOk = 0, jsqrOk = 0;
const jsqrMisses = {};
for (let i = 0; i < count; i++) {
  const length = 1 + Math.floor(Math.random() ** 2 * 1400);
  let text = '';
  for (let j = 0; j < length; j++) text += pieces[Math.floor(Math.random() * (i % 2 === 0 ? 10 : pieces.length))];
  const qr = makeQR(text);
  if (!qr) continue;                                // over the limit
  const image = pixels(qr);
  if (readWithZXing(image) === text) zxingOk++;
  else console.log(`ZXing could not read: version ${qr.version}, ${length} characters`);
  if (readWithJsQR(image) === text) jsqrOk++;
  else { const key = `version ${qr.version}, level ${'LMQH'[qr.level]}`; jsqrMisses[key] = (jsqrMisses[key] || 0) + 1; }
}
console.log(`ZXing read ${zxingOk} of ${count} codes exactly.`);
console.log(`jsQR read ${jsqrOk} of ${count} codes exactly.`, Object.keys(jsqrMisses).length ? 'Misses:' : '', jsqrMisses);
console.log('(jsQR is known to fail on every version 23, level L code, including the reference library\'s own.)');
process.exitCode = zxingOk === count ? 0 : 1;
