// Loads the QR encoder from index.html so tests can call it without a browser.
// It runs the script up to the "THE PAGE" section, which is the part that
// needs a web page, and returns the encoder's functions.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const script = html.match(/^<script>([\s\S]*?)^<\/script>/m)[1];
const encoder = script.split('// THE PAGE:')[0];

const context = vm.createContext({ TextEncoder });
vm.runInContext(encoder + `
this.qr = { makeQR, maxBytes, penalty, drawFixedPatterns, dataCapacity, encodeBytes,
            addErrorCorrection, placeBits, applyMask, drawFormatBits };`, context);

// A grid as text: one line per row, '1' for dark and '0' for light.
const gridText = dark => dark.map(row => row.map(d => (d ? '1' : '0')).join('')).join('\n');

// The same steps as makeQR, but with a chosen size, level and mask.
function makeQRWith(bytes, utf8Marker, version, level, mask) {
  const q = context.qr;
  const qr = q.drawFixedPatterns(version);
  qr.level = level;
  const countBits = version <= 9 ? 8 : 16;
  const capacity = q.dataCapacity(qr, level);
  if ((utf8Marker ? 12 : 0) + 4 + countBits + 8 * bytes.length > 8 * capacity) return null;
  q.placeBits(qr, q.addErrorCorrection(q.encodeBytes(bytes, utf8Marker, countBits, capacity), version, level));
  q.applyMask(qr, mask);
  q.drawFormatBits(qr, mask);
  return qr.dark;
}

// The most bytes that fit in a given size and level.
function maxBytesFor(version, level, utf8Marker) {
  const q = context.qr;
  const bits = 8 * q.dataCapacity(q.drawFixedPatterns(version), level) - (utf8Marker ? 12 : 0) - 4 - (version <= 9 ? 8 : 16);
  return Math.floor(bits / 8);
}

// Test inputs that anyone can recreate: byte i of a test is (i * 37 + seed) % 256.
const testBytes = (length, seed) => Uint8Array.from({ length }, (_, i) => (i * 37 + seed) % 256);

module.exports = { html, script, ...context.qr, gridText, makeQRWith, maxBytesFor, testBytes };
