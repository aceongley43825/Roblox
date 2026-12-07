// serve(page): answer every request to http://local/ from the project folder, so no HTTP server is needed.
import fs from 'fs'; import path from 'path';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png' };
export const ROOT = 'http://local/';
export async function serve(page) {
  await page.route(ROOT + '**', async r => {
    const rel = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/+/, ''), file = path.resolve(rel || 'index.html');
    if (!file.startsWith(process.cwd()) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, body: fs.readFileSync(file), contentType: TYPES[path.extname(file)] || 'application/octet-stream', headers: { 'cache-control': 'no-store' } });
  });
}
