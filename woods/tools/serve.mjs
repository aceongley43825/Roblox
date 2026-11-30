// Serves the project folder to a Playwright page straight from disk (no local web server needed).
import fs from 'fs'; import path from 'path';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png' };
export const BASE = 'http://story.local/';
export async function serveDisk(page, root = process.cwd()) {
  await page.route(BASE + '**', r => {
    const p = path.join(root, decodeURIComponent(new URL(r.request().url()).pathname));
    if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, body: fs.readFileSync(p), contentType: TYPES[path.extname(p)] || 'application/octet-stream' });
  });
}
