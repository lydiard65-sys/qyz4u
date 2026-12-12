// Copies the static web app (the same files GitHub Pages serves) into www/ for Capacitor.
// The web app itself is unchanged: there is no bundler, and www/ is a build output (gitignored).
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs';
const FILES = ['index.html', 'app.js', 'bank.js', 'bank2.js', 'i18n.js', 'nostr.js', 'unlock.js', 'qrcode.js', 'sw.js',
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
rmSync('www', { recursive: true, force: true }); mkdirSync('www');
for (const f of FILES) { if (!existsSync(f)) throw new Error('missing ' + f); cpSync(f, 'www/' + f); }
console.log('www/ ready:', FILES.length, 'files');
