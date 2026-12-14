// Checks index.html's safety rules without a browser.
// Run from the repository folder: node --test
'use strict';
const crypto = require('crypto');
const { html, script } = require('./load-encoder.js');

let failures = 0;
const check = (name, ok, got) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  ' + got)); if (!ok) failures++; };
const fingerprint = text => 'sha256-' + crypto.createHash('sha256').update(text.replace(/\r\n?/g, '\n'), 'utf8').digest('base64');
const style = html.match(/^<style>([\s\S]*?)^<\/style>/m)[1];
const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)[1];

check('the script fingerprint in the policy matches the script', csp.includes(`script-src '${fingerprint(script)}'`), fingerprint(script));
check('the style fingerprint in the policy matches the styles', csp.includes(`style-src '${fingerprint(style)}'`), fingerprint(style));
for (const rule of ["default-src 'none'", "base-uri 'none'", "form-action 'none'", "require-trusted-types-for 'script'"])
  check(`the policy includes ${rule}`, csp.includes(rule), csp);
check("the policy never allows 'unsafe-inline' or 'unsafe-eval'", !/unsafe-/.test(csp), csp);
check('the policy comes before any script or style', html.indexOf('Content-Security-Policy" content') < html.indexOf('<style>'));
check('there is exactly one script and one style block', (html.match(/<script/g) || []).length === 1 && (html.match(/<style/g) || []).length === 1);

for (const risky of ['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write', 'eval(', 'new Function', 'setTimeout(',
                     'fetch(', 'XMLHttpRequest', 'WebSocket', 'sendBeacon', 'localStorage', 'sessionStorage', 'indexedDB',
                     'document.cookie', 'clipboard', 'toDataURL', 'toBlob', 'createObjectURL', 'window.open', 'location'])
  check(`the script doesn't use ${risky}`, !script.includes(risky), risky);
check('the page loads nothing from anywhere', !/\s(src|href|action)=/.test(html), 'found a src, href or action');
check('the page has no links, forms or file inputs', !/<(a|form|input|iframe|object|embed)\b/i.test(html));
check('the text box has spell-check and autocomplete off', /<textarea[^>]*spellcheck="false"[^>]*autocomplete="off"/.test(html));
check('the file is plain ASCII, so no encoding can change it', /^[\x00-\x7F]*$/.test(html));

process.exitCode = failures ? 1 : 0;
