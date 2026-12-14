# Notes for Claude

This project follows https://github.com/wzhang40/workbench/blob/main/PRINCIPLES.md (the `safe-dev-principles` skill). In order of priority: safety, the core function, simplicity, portability. MIT licence. Discuss proposed directions briefly before building, and record decisions in DECISIONS.md and lessons in LESSONS.md.

## This project

- **What it is:** an offline QR code generator in one file, `index.html`. Text goes in and a QR code appears on screen, with no other side effects. Live at https://wzhang40.github.io/qr-generator/
- **Files:**
  - `index.html`: the app, commented as a tutorial
  - `TUTORIAL.md`: the explanation for a high-school reader
  - `tests/`: safety rules, limits, and every code against `tests/vectors.json` (made from Project Nayuki's library)
  - `tools/`: rebuilds the vectors and decodes codes with ZXing and jsQR; see `tools/README.md`
- **Before every commit:** `node --test` passes. After editing the script or style block, update the fingerprints in the policy line (see the README).
- **Must stay true:**
  - Output matches the reference exactly: byte mode, size by level L, then the strongest level that fits, ECI 26 only for non-ASCII text, and all four mask rules.
  - The limits are 2,953 bytes (ASCII) and 2,952 bytes (other text). They are stated in the page's Limits list, TUTORIAL.md and the tests. Change them together.
  - No network, storage, downloads or clipboard. The policy keeps `default-src 'none'`, fingerprints only, and Trusted Types.
