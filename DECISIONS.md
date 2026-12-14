# Decisions

Major decisions in this project, in the order they were made. Principles: https://github.com/wzhang40/workbench/blob/main/PRINCIPLES.md

## D1. Write the encoder instead of using a library (14 December 2026)

- **Context:** The page should be a single file, safe and easy to verify.
- **Options:**
  - Embed Project Nayuki's QR library: MIT, well tested, about 900 lines, more than this page needs.
  - Load a library from a CDN: an outside dependency that could change, and no offline use.
  - Write a minimal encoder: about 280 lines, byte mode only.
- **Decision:** write a minimal encoder, and test it square-for-square against Nayuki's library.
- **Trade-offs:** The code is new and so not battle-tested itself. The reference tests make up for that. It is less code to audit than the library, with nothing outside the file.

## D2. Byte mode only (14 December 2026)

- **Context:** QR codes have numeric, alphanumeric, byte and kanji modes. Mixing modes packs digits and capital letters tighter.
- **Decision:** byte mode only.
- **Trade-offs:** The byte limit (2,953) is the standard's maximum either way. Text made only of digits or capital letters would fit more characters in other modes. Leaving them out keeps the code simpler.

## D3. Strict policy with fingerprints, not 'unsafe-inline' (14 December 2026)

- **Context:** A fingerprint-based security policy makes every edit need a new fingerprint, which is harder for learners.
- **Decision:** fingerprints, plus Trusted Types. The documentation shows how to update them, and Chrome prints the new value.
- **Trade-offs:** Editing takes one extra step. In return, injected code can't run.

## D4. No download and no other side effects (14 December 2026)

- **Context:** The first version had a "Download PNG" link.
- **Decision:** removed. Text goes in and a QR code appears on screen, nothing else. (The owner's choice, which follows the least-functionality principle.)
- **Trade-offs:** To keep a code, take a screenshot.

## D5. Error correction: the most bytes, then the strongest level that fits (14 December 2026)

- **Context:** The first version used level M (a 2,331-byte maximum). The owner asked for the most bytes possible.
- **Options:** always L (2,953 bytes, but only about 7% damage survives); always M; L for size, then boost.
- **Decision:** pick the smallest version that fits at L, then use the strongest level that still fits in that version, as Nayuki's library does.
- **Trade-offs:** The level changes with the text, so the page shows which level it used. Short text gets H (30%) at no cost in size.

## D6. A "this is UTF-8" marker (ECI 26) only for non-ASCII text (14 December 2026)

- **Context:** The standard says byte mode means Latin-1 unless the code says otherwise. Many encoders send UTF-8 with no marker and rely on phones guessing.
- **Options:** never (not standard); always (costs 1 byte, and a few old scanners don't understand the marker); only when needed.
- **Decision:** only when the text has any non-ASCII character. ASCII is the same in Latin-1 and UTF-8, so plain English needs no marker.
- **Trade-offs:** There are two limits (2,953 and 2,952 bytes), both shown on the page.

## D7. Mask rule 3 read as a ratio at any width (14 December 2026)

- **Context:** The standard's wording ("1:1:3:1:1 ratio") is read differently by different encoders. The first version matched only the exact pattern 1011101, as ZXing does, and picked a different mask from Nayuki's in about 0.1% of cases.
- **Decision:** count the pattern at any width, as the standard words it and as Nayuki's library does.
- **Trade-offs:** Slightly more code, but every output now matches the reference exactly, which makes testing complete.

## D8. Enforce the byte limit by refusing the edit (14 December 2026)

- **Options:**
  - HTML `maxlength`: counts characters, not bytes, so it's wrong.
  - Cutting off the end: surprising, and it can lose text after a paste in the middle.
  - Refusing the edit: the text and cursor stay as they were.
- **Decision:** refuse the edit, with a message giving the byte count.
- **Trade-offs:** Putting the old text back from code may clear the browser's undo history for the box (not tested).

## D9. Draw squares in whole screen pixels (14 December 2026)

- **Context:** Scaling a canvas with CSS makes squares uneven, which the standard doesn't allow and which hurts scanning of big codes.
- **Decision:** work out whole device pixels per square, draw at that size, show the canvas 1:1, and redraw on resize or zoom.
- **Trade-offs:** Six more lines. At fractional zoom levels the browser may still soften the edges by one pixel. The codes still scanned correctly in tests.

## D10. Store the reference outputs in the repository (14 December 2026)

- **Context:** Comparing against Nayuki's library needs its source and a TypeScript compiler.
- **Decision:** `tools/make-vectors.mjs` writes the reference outputs to `tests/vectors.json`. `node --test` then needs nothing to download.
- **Trade-offs:** The file is 184 KB. Rebuilding it is documented in `tools/README.md`.

## D11. MIT Licence (14 December 2026)

See the workbench's decision W2: https://github.com/wzhang40/workbench/blob/main/DECISIONS.md
