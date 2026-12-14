# Lessons

What building this taught. Lessons marked **(general)** are also in https://github.com/wzhang40/workbench/blob/main/LESSONS.md.

## The QR standard

- **(general) Read the standard for its defaults.** Byte mode means Latin-1 unless an ECI marker says otherwise. Many encoders skip the UTF-8 marker, which works only because phones guess.
- **(general) Ambiguous wording leads to different implementations.** ZXing and Nayuki's library read mask rule 3 differently, so they sometimes pick different masks for the same text. Both produce valid codes. We followed the most literal reading.
- **The byte limit is the same in every mode.** Other modes fit more digits or capital letters per byte, but no more bytes.
- **Level "boosting" is free.** Short text fits in the smallest size even at the strongest level, so using L for everything would throw away damage protection for nothing.

## Verifying

- **(general) Compare part by part, then as a whole.** Fixing the size, level and mask isolated each step, so a mismatch would point straight at the faulty part. All 5,120 fixed cases matched before whole texts were compared.
- **(general) Checkers have bugs too.** jsQR 1.4.0 can't read any version 23 code at level L, including ones made by the reference library. Cross-checking with a second decoder (ZXing) showed the fault was in jsQR.
- **A decoder's image search is a separate thing to test.** ZXing sometimes failed to *find* perfect synthetic codes, while always reading them when told the picture was a clean code (`PURE_BARCODE`). Data correctness and camera detection are separate questions.
- **A simple search can extract the wrong block.** The first build script found "<script>" inside an HTML comment and would have fingerprinted the wrong text. The workbench's `page-check` tool now reads in order and skips comments.

## The browser

- **(general) A byte is not a character.** `maxlength` counts UTF-16 units, so "é" counts as 1 but takes 2 bytes, and an emoji counts as 2 but takes 4. Byte limits have to be enforced in code.
- **Refusing an edit is simpler than trimming it.** Saving the cursor in `beforeinput` and putting the old text back in `input` handles typing, pasting, dropping and input methods the same way.
- **(general) The browser itself can leak text.** Chrome's enhanced spell-check sends text to Google, and no security policy can stop that, so the text box turns spell-check off.
- **(general) Equal squares need whole device pixels.** Scaling a canvas with CSS gave squares 3 and 4 pixels wide side by side. At fractional zoom levels (125%, 150%), Chrome still softened edges by a pixel in headless tests, but codes scanned fine.
- **Trusted Types costs nothing for a page that never builds HTML.** Adding it changed one line and no behaviour.

## GitHub

- **(general) The user site `USERNAME.github.io` publishes automatically; other repositories need Pages turned on.** This session could push to repositories but not create them or change their settings, so those two steps were done by hand.
