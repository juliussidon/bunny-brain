// Adds a Content-Security-Policy to dist/_headers after `astro build` (part of `npm run build`).
// Only scripts from juliussidon.com itself may run: external files from /_astro/ plus the few inline scripts Astro writes
// into the pages, allowed one by one via their SHA-256 hash (a changed or injected inline script is blocked).
// JSON-LD blocks are data, not scripts – CSP ignores them, crawlers/LLMs still read them.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');
const HEADERS = path.join(DIST, '_headers');
if (!fs.existsSync(HEADERS)) { console.error('dist/_headers missing – run `astro build` first.'); process.exit(1); }

const htmlFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? htmlFiles(path.join(dir, e.name)) : e.name.endsWith('.html') ? [path.join(dir, e.name)] : []);

const hashes = new Set();
for (const file of htmlFiles(DIST)) {
  const html = fs.readFileSync(file, 'utf8');
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\bsrc=/i.test(attrs) || /application\/ld\+json/i.test(attrs) || !body.trim()) continue;
    hashes.add(`'sha256-${crypto.createHash('sha256').update(body, 'utf8').digest('base64')}'`);
  }
}

const csp = [
  "default-src 'self'",
  `script-src 'self' ${[...hashes].sort().join(' ')}`.trim(),
  "style-src 'self' 'unsafe-inline'", // inline style="" attributes (gallery layout) – styles cannot run code
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  'upgrade-insecure-requests',
].join('; ');

let text = fs.readFileSync(HEADERS, 'utf8').replace(/^\s*Content-Security-Policy:.*\n?/gim, '');
text = text.replace(/^\/\*\s*$/m, `/*\n  Content-Security-Policy: ${csp}`);
fs.writeFileSync(HEADERS, text);
console.log(`CSP written to dist/_headers (${hashes.size} inline script hashes).`);
