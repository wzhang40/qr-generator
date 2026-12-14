// Checks that index.html makes exactly the same QR codes as Project Nayuki's
// reference library (stored in vectors.json), and that the limits are right.
// Run from the repository folder: node --test
'use strict';
const crypto = require('crypto');
const qr = require('./load-encoder.js');
const vectors = require('./vectors.json');

let failures = 0;
const check = (name, ok, got) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  ' + got)); if (!ok) failures++; };
const sha256 = text => crypto.createHash('sha256').update(text).digest('hex');
const LEVEL = { L: 0, M: 1, Q: 2, H: 3 };

// 1. Every level, version and mask (fixed choices), filled to capacity.
let wrong = [];
for (const v of vectors.fixed) {
  const bytes = qr.testBytes(v.length, v.seed);
  const grids = [];
  for (let mask = 0; mask < 8; mask++) grids.push(qr.gridText(qr.makeQRWith(bytes, v.utf8Marker, v.version, LEVEL[v.level], mask)));
  if (v.length !== qr.maxBytesFor(v.version, LEVEL[v.level], v.utf8Marker) || sha256(grids.join('\n\n')) !== v.allMasksSha256)
    wrong.push(`${v.level} v${v.version}${v.utf8Marker ? ' UTF-8' : ''}`);
}
check(`all ${vectors.fixed.length} size/level combinations match the reference for all 8 masks`, wrong.length === 0, wrong.slice(0, 5));

// 2. Whole texts: size, level and mask chosen automatically.
wrong = [];
for (const v of vectors.automatic) {
  const code = qr.makeQR(v.text);
  if (!code || code.version !== v.version || 'LMQH'[code.level] !== v.level || sha256(qr.gridText(code.dark)) !== v.sha256)
    wrong.push(JSON.stringify(v.text.slice(0, 20)));
}
check(`all ${vectors.automatic.length} texts give exactly the reference code`, wrong.length === 0, wrong.slice(0, 5));

// 3. Limits, as stated on the page.
check('the limit is 2,953 bytes for ASCII and 2,952 otherwise', qr.maxBytes(false) === 2953 && qr.maxBytes(true) === 2952,
      [qr.maxBytes(false), qr.maxBytes(true)]);
check('2,953 ASCII bytes fit (version 40, level L)', qr.makeQR('x'.repeat(2953))?.version === 40);
check('2,954 ASCII bytes are refused', qr.makeQR('x'.repeat(2954)) === null);
check('2,952 bytes with non-ASCII text fit', qr.makeQR('é' + 'x'.repeat(2950)) !== null);
check('2,953 bytes with non-ASCII text are refused', qr.makeQR('é' + 'x'.repeat(2951)) === null);
check('the page states both limits', qr.html.includes('<b>2,953 bytes</b>') && qr.html.includes('<b>2,952 bytes</b>'));
check('short text gets the strongest level, H', qr.makeQR('Hi').level === 3);

process.exitCode = failures ? 1 : 0;
