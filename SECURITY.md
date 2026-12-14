# Security

The QR Code Generator is built to leave attackers nothing to work with:

- A Content Security Policy lets only the page's own script and styles run, matched by SHA-256 fingerprint, and blocks every request to other sites. Trusted Types (`require-trusted-types-for 'script'`) adds a second lock in Chrome and Edge.
- Your text is read with `.value` and messages are written with `.textContent`. The code never builds HTML from text, and the QR code is drawn as pixels on a canvas.
- Nothing is sent, saved, downloaded or copied. Spell-check is off in the text box, because some browsers' enhanced spell-check sends text to a server.

[TUTORIAL.md](TUTORIAL.md#how-it-stays-safe) explains each protection. `node --test` checks the fingerprints, the policy and the safety rules.

## Reporting a problem

Please report security problems privately. On GitHub, open this repository's **Security** tab and choose **Report a vulnerability**. If that option isn't there, open an issue asking for a private contact, and leave out the details of the problem.
