# QR Code Generator

Type text, see its QR code. One HTML file that works offline, made to the QR Code standard (ISO/IEC 18004).

Live: https://wzhang40.github.io/qr-generator/

- **One file, no dependencies.** Plain HTML, CSS and JavaScript, about 650 lines with comments. To use it offline, download `index.html` and double-click it.
- **Safe by design.** A Content Security Policy lets only the page's own script and styles run, matched by SHA-256 fingerprint, and blocks every request to other sites. Your text is only ever handled as text, never as HTML.
- **No side effects.** Text in, QR code on screen. No downloads, storage, cookies or clipboard.
- **Holds the most the standard allows:** 2,953 bytes of plain English text, or 2,952 bytes of any other text (which gets the standard's "this is UTF-8" marker). Edits that would go over the limit are refused, and the page lists every limit.
- **Strongest error correction that fits.** Short text gets level H, which still reads with about 30% of the code damaged.
- **Checked against a reference.** The tests confirm that every code is identical to the one made by [Project Nayuki's QR Code generator](https://github.com/nayuki/QR-Code-generator), across all sizes, levels and masks.

## How it works

[TUTORIAL.md](TUTORIAL.md) explains the design, the safety model and each step of making a QR code, for readers who know a little algebra and programming. The comments in `index.html` explain each line.

## What's here

| Path | What it is |
| --- | --- |
| `index.html` | The whole app |
| `TUTORIAL.md` | How it works, how to check it and how to change it |
| `tests/` | Checks for the safety rules, the limits, and every code against the reference (`vectors.json`) |
| `tools/` | Scripts that rebuild the reference codes and read codes back with two decoders ([how to use them](tools/README.md)) |
| `SECURITY.md` | The safety model in brief, and how to report a problem |
| `DECISIONS.md` | Each major design decision, with the options and trade-offs |
| `LESSONS.md` | What building this taught |
| `CLAUDE.md` | Working notes for Claude: what must stay true, and what to run |
| `.nojekyll` | Tells GitHub Pages to serve the files exactly as they are |

## Editing

If you change the script or the styles, update their fingerprints in the Content Security Policy line, or the browser will block them. This prints both:

```bash
python3 -c "import re,hashlib,base64;h=open('index.html',encoding='utf-8').read();[print(t+':','sha256-'+base64.b64encode(hashlib.sha256(re.search('<'+t+'>(.*?)</'+t+'>',h,re.S).group(1).encode()).digest()).decode()) for t in ('script','style')]"
```

Then run the checks with Node.js 18 or later:

```bash
node --test
```

## How it's made

It follows the principles in [wzhang40/workbench](https://github.com/wzhang40/workbench/blob/main/PRINCIPLES.md): safety first, the core function and nothing more, simple enough to check, and portable.

## Licence

The code is released under the [MIT Licence](LICENSE). "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.
