# How the QR Code Generator works

This guide explains the whole page, [`index.html`](index.html), for a reader who knows a little algebra and a little programming. Read it next to the file: every step here is a numbered section in the file's script, and the comments there explain each line.

## Contents

1. [What it does](#what-it-does)
2. [How it stays safe](#how-it-stays-safe)
3. [How a QR code is made](#how-a-qr-code-is-made)
4. [How it follows the standard](#how-it-follows-the-standard)
5. [Limits](#limits)
6. [How to check it yourself](#how-to-check-it-yourself)
7. [How to change it](#how-to-change-it)

## What it does

You type text. The page turns it into a QR code and draws it on the screen. That is all it does. It has no buttons and no download, and it doesn't save anything.

The page is a single file of about 650 lines. About half of that is comments. It uses no libraries, so every line that runs is in the file.

## How it stays safe

The page follows five rules.

1. **No outside code.** It loads no libraries, fonts or images. A library you don't control can be changed under you, so the page doesn't use any.
2. **No network.** A `<meta>` line near the top of the file holds a *Content Security Policy* (CSP), a set of instructions the browser enforces. It starts with `default-src 'none'`, which means "this page may load or send nothing". If a bug, or someone else's code, tried to send your text somewhere, the browser would block it.
3. **Only this exact code may run.** The CSP holds a *fingerprint* of the script and of the style block. The fingerprint is a SHA-256 hash: a 44-character code computed from every character of the block. Change one character and the fingerprint changes completely. The browser runs a script only if its fingerprint matches, so code injected through a bug would be refused.
4. **Text is never treated as code.** The script reads your text with `.value` and writes messages with `.textContent`. Both handle text as plain text. It never uses `.innerHTML`, which would treat text as HTML. A second lock in the CSP, `require-trusted-types-for 'script'`, makes Chrome and Edge refuse `.innerHTML` and similar features even if someone added them by mistake.
5. **No side effects.** There are no cookies, no storage, no downloads and no clipboard. Spell-check is off in the text box, because Chrome's "enhanced" spell-check sends what you type to Google, and a CSP can't stop the browser itself.

Here is the policy, one part at a time:

| Part | Meaning |
| --- | --- |
| `default-src 'none'` | Allow nothing: no scripts, styles, images, fonts, frames or connections |
| `script-src 'sha256-...'` | Except the one script whose fingerprint matches |
| `style-src 'sha256-...'` | And the one style block whose fingerprint matches |
| `base-uri 'none'` | No `<base>` tag can redirect the page's links |
| `form-action 'none'` | No form can submit anywhere |
| `require-trusted-types-for 'script'` | Chrome and Edge refuse to turn plain text into HTML or code |

What this can't protect against: someone who edits the file itself, because they could edit the policy too. That's why the tests check the policy, and why it helps that you can read the whole file.

## How a QR code is made

A QR code is a square grid of dark and light *squares* (the standard calls them *modules*). Each square is one bit: dark is 1 and light is 0. Some squares are fixed patterns that help a camera find and read the code. The rest hold your data plus extra *check* bytes that let a phone repair damage.

Sizes are called *versions*. Version 1 is 21 × 21 squares, and each version adds 4 squares per side, up to version 40 at 177 × 177. The function `makeQR` at the top of the script is the recipe. It tries each version from 1 up and uses the first one that fits.

We'll follow the text `Hi` all the way through.

### Step 1. Text to bytes

Computers store text as numbers. The page uses UTF-8, the standard used by almost every web page, through the browser's `TextEncoder`. In UTF-8, plain English letters, digits and symbols take 1 byte each, so `Hi` becomes two bytes:

| Character | Byte (decimal) | Byte (binary) |
| --- | --- | --- |
| H | 72 | 01001000 |
| i | 105 | 01101001 |

Other characters take more: é takes 2 bytes, 漢 takes 3 and 😀 takes 4.

### Step 2. Bytes to data bytes

The function `encodeBytes` writes a string of bits:

| Bits | Meaning |
| --- | --- |
| `0100` | Mode: "8-bit bytes follow" |
| `00000010` | How many bytes: 2 (8 bits for versions 1 to 9, 16 bits after that) |
| `01001000 01101001` | The bytes for H and i |
| `0000` | End marker |

That's 32 bits, or exactly 4 bytes. Version 1 at the strongest error correction level holds 9 data bytes, so the rest is filled with the standard's filler bytes, `11101100` and `00010001` taking turns. The 9 data bytes, in hexadecimal, are:

```
40 24 86 90 EC 11 EC 11 EC
```

If the text has any character outside plain English (ASCII), one more piece goes in front: `0111 00011010`. It means "the bytes that follow are UTF-8". [How it follows the standard](#how-it-follows-the-standard) explains why.

### Step 3. Error correction

The page adds *check* bytes using a *Reed-Solomon code*, the same idea that lets a scratched CD still play. With enough check bytes, a phone can rebuild bytes that are missing or wrong.

The math is polynomial long division, which you may know from algebra class. Treat the data bytes as the coefficients of a polynomial, divide by a fixed *generator* polynomial, and keep the **remainder**. The remainder is the check bytes.

The twist is that the coefficients are bytes (0 to 255), and every answer must stay a byte. So the code uses its own adding and multiplying:

- **Adding is XOR** (`^` in JavaScript). Add the bits without carrying. For example, 3 + 6 = `011 ^ 110` = `101` = 5. Note that any number plus itself is 0, so subtracting is the same as adding.
- **Multiplying** (`gfMultiply`) is binary long multiplication with XOR in place of addition. Whenever the result grows past 8 bits, it is XOR-ed with 285 (`0x11D`) to bring it back below 256. For example, 2 × 128 would be 256, which is 9 bits, so it becomes 256 XOR 285 = 29.

Mathematicians call this number system the *Galois field GF(256)*. You don't need the name to follow the code.

The generator for *n* check bytes is (x + 1)(x + 2)(x + 4)…, with *n* factors: powers of 2, multiplied with `gfMultiply`. For n = 2, that's (x + 1)(x + 2) = x² + 3x + 2, because 1 + 2 = 3 in XOR. `generatorPolynomial` builds it, and `reedSolomon` does the long division.

For `Hi`, at version 1, level H, the 17 check bytes are:

```
FA FF 3C AF 8A CD A9 0C 57 EE DE 27 57 3A D5 54 46
```

Bigger codes split the data into several *blocks*, each with its own check bytes. Then `addErrorCorrection` *interleaves* them: the first byte of every block, then the second byte of every block, and so on. A scratch then damages a little of many blocks instead of all of one block.

### Step 4. Fixed patterns

`drawFixedPatterns` draws the parts that are the same for every code of a given size:

- **Finder patterns:** the three big squares in the corners. A camera finds the code by these and works out which way is up. Each is drawn as rings around its centre square: dark, dark, light, dark, then a light ring around the outside.
- **Timing patterns:** a dotted line along row 6 and down column 6. They tell the camera where each row and column is.
- **Alignment patterns:** small 5 × 5 squares (version 2 and up) that help with bent or tilted codes. `alignmentPositions` works out where they go.
- **Format information:** 15 bits next to the finders, written twice. They give the error correction level and the mask (step 5). They are protected by their own check bits, using the same remainder idea as step 3 but on single bits (`withCheckBits`).
- **Version information:** 18 bits giving the version, for version 7 and up.

Every square drawn here is marked *fixed*, so data never goes there. Version 1 has 441 squares, and 208 of them are left for data: 26 bytes. That's 9 data bytes plus 17 check bytes for `Hi`.

### Step 5. Placing the bits, and the mask

`placeBits` lays the bits into the free squares. It starts at the bottom-right corner, goes up a column two squares wide, then down the next two columns, then up again, in a zig-zag. It skips the fixed squares and hops over the timing column.

Data can leave big blobs of one colour, or shapes that look like a finder pattern, and these confuse cameras. So the code flips some of the data squares using a simple *mask* pattern. For example, mask 0 flips every square where the row number plus the column number is even, like a chessboard. The standard has 8 masks.

`applyBestMask` tries all 8. It scores each result with the standard's four penalty rules (`penalty`) and keeps the lowest score:

1. Five or more squares of one colour in a line: 3 points, plus 1 for each extra square.
2. Each 2 × 2 block of one colour: 3 points.
3. A pattern like a slice through a finder pattern (dark, light, dark, light, dark in widths 1:1:3:1:1), next to a light area 4 times as wide: 40 points.
4. About half the squares should be dark. Each full 5% away from 50% scores 10 points.

The chosen mask number goes into the format information, so the scanner can flip the squares back.

### Step 6. Drawing it

`drawOnCanvas` paints each dark square as a black block on a canvas. A white border 4 squares wide surrounds the code. The standard requires this *quiet zone* so cameras can find the edges.

Every square must be the same size. Screens are made of whole pixels, so the page works out how many whole screen pixels each square can have, then shows the canvas at exactly one canvas pixel per screen pixel. The browser doesn't stretch the picture, so no square comes out wider than another. It redraws when you resize the window or zoom.

## How it follows the standard

QR codes are defined by the international standard ISO/IEC 18004. The page follows it in the places where encoders often cut corners:

- **Marking UTF-8.** The standard says bytes in "byte mode" mean Latin-1 (ISO-8859-1) unless the code says otherwise. Plain English (ASCII) is the same in Latin-1 and UTF-8, so it needs nothing extra. For any other text, the page puts an *ECI* marker first, number 26, which tells the scanner "these bytes are UTF-8". Many encoders leave it out and rely on phones guessing. The cost is 12 bits, which is why the limit for such text is one byte lower. A few old scanners don't understand ECI.
- **Choosing the error correction level.** There are four levels. A stronger level survives more damage but holds less data:

  | Level | Survives about | Most bytes (version 40) |
  | --- | --- | --- |
  | L | 7% damaged | 2,953 |
  | M | 15% | 2,331 |
  | Q | 25% | 1,663 |
  | H | 30% | 1,273 |

  The page picks the smallest version that fits at level L, which holds the most. Then it uses the strongest level that still fits in that same version. Short text gets level H at no cost in size, and only near the limit does it drop to L.
- **The mask rules** are the standard's four, including the 1:1:3:1:1 ratio at any width, as the standard words it.
- **The quiet zone** is 4 squares, and every square is drawn the same size.

## Limits

- Up to **2,953 bytes** of plain English text, or **2,952 bytes** if the text has any other character. That is the most the standard allows for bytes.
- The limit counts bytes, not characters, so the page counts bytes too. The browser's built-in length limit counts characters, so the page can't use it.
- An edit that would go over the limit is refused, whether typed or pasted. The text and cursor stay as they were, and a message says why.
- Big codes need a big, sharp screen and a steady camera.

## How to check it yourself

- **Scan it.** Point a phone camera at the screen. The text should match exactly.
- **Watch the network.** Press F12, open the **Network** tab, reload and type. Nothing should appear except the page itself.
- **Run the tests.** With [Node.js](https://nodejs.org/) 18 or later, run `node --test` in the repository folder. The tests check:
  - that the fingerprints match and the safety rules hold
  - that the page makes exactly the same QR codes as [Project Nayuki's QR Code generator](https://github.com/nayuki/QR-Code-generator), a well-known open-source library. The comparison covers all 4 levels, all 40 versions and all 8 masks, with and without the UTF-8 marker, plus 130 texts in many languages.
  - that the limits are what the page says.
- **Rebuild the reference codes and decode them** with the scripts in [`tools/`](tools/README.md). One script recomputes the reference codes from Nayuki's library. The other reads codes back with two independent decoders, ZXing and jsQR.
- **Follow along by hand** with Project Nayuki's illustrated guide, [Creating a QR Code step by step](https://www.nayuki.io/page/creating-a-qr-code-step-by-step).

## How to change it

Any edit to the script or the style block, even to a comment, changes its fingerprint, so the browser will block it. After editing, update the fingerprints in the policy line. You can do it either way:

- In Chrome or Edge, open the page, press F12 and open the **Console**. The error message shows the new fingerprint (`'sha256-...'`). Copy it into the policy.
- Or run this in the repository folder. It prints both fingerprints:

  ```bash
  python3 -c "import re,hashlib,base64;h=open('index.html',encoding='utf-8').read();[print(t+':','sha256-'+base64.b64encode(hashlib.sha256(re.search('<'+t+'>(.*?)</'+t+'>',h,re.S).group(1).encode()).digest()).decode()) for t in ('script','style')]"
  ```

Then run `node --test`.

Things that are easy to change:

- **The border:** `BORDER` in step 6. The standard requires at least 4.
- **Colours:** the CSS in the style block. The QR code itself must stay dark on light.
- **The error correction level:** to always use one level, change the `level` loop in `makeQR`. The limits on the page then change too, so update the Limits list and the tests.
