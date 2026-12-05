// serve.mjs: answers the page's requests straight from disk via Playwright routing (no HTTP server needed).
import fs from 'fs'; import path from 'path';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png' };
export const BASE = 'http://story.local';
export async function route(page) {
  await page.route(BASE + '/**', r => { const u = new URL(r.request().url()), f = path.join(process.cwd(), decodeURIComponent(u.pathname));
    if (!f.startsWith(process.cwd()) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } }); });
}
