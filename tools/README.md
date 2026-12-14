# Tools

These scripts check `index.html` against outside sources. You don't need them to use the page or to run `node --test`.

| Script | What it does |
| --- | --- |
| `make-vectors.mjs` | Makes the QR codes for a fixed set of inputs with [Project Nayuki's QR Code generator](https://github.com/nayuki/QR-Code-generator), a well-known open-source library, and writes them to `../tests/vectors.json`. The tests then check that `index.html` makes exactly the same codes. |
| `decode-check.mjs` | Makes random codes with `index.html` and reads them back with two independent decoders, [ZXing](https://github.com/zxing-js/library) and [jsQR](https://github.com/cozmo/jsQR). |

## Setup

You need Node.js 18 or later, and git. Run these in this `tools` folder:

```bash
npm ci
git clone https://github.com/nayuki/QR-Code-generator reference/QR-Code-generator
git -C reference/QR-Code-generator checkout 9a217d443937f60cc56c1458c39a211d7f2d3af5
npx tsc --target es2017 --outDir reference/build reference/QR-Code-generator/typescript-javascript/qrcodegen.ts
```

`npm ci` installs the exact versions in `package-lock.json`: TypeScript (to compile the reference library), ZXing and jsQR. The `reference` folder and `node_modules` are not saved in the repository.

## Use

```bash
REFERENCE_COMMIT=9a217d443937f60cc56c1458c39a211d7f2d3af5 node make-vectors.mjs
node decode-check.mjs 300
```

If `make-vectors.mjs` changes `vectors.json` without a change to the reference library, something in the scripts differs. `git diff` shows where.

## Notes

- `decode-check.mjs` gives ZXing a perfect, straight picture and says so (ZXing's `PURE_BARCODE` setting). ZXing then reads the squares directly instead of searching the picture for the code, which is what a phone camera has to do.
- jsQR 1.4.0 can't read version 23 codes at error correction level L. That includes codes made by the reference library itself, so the problem is in jsQR. The script reports these misses separately.
