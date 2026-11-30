// serve.mjs: lets Playwright load the project without a web server. Every request to http://story.local/ is answered from disk.
import fs from 'fs'; import path from 'path';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };
export const BASE = 'http://story.local';
export async function serve(page, root = process.cwd()) {
  await page.route(BASE + '/**', r => { const u = new URL(r.request().url()); const f = path.join(root, decodeURIComponent(u.pathname));
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' } }); });
}
