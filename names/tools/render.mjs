// Full-frame renderer, resumable. Run workers in parallel: node tools/render.mjs 0 2 / node tools/render.mjs 1 2
// Writes frames/f00000.jpg ... (skips frames that already exist). env: SCALE=1 FROM= TO= (frame range)
import fs from 'fs'; import { openPage } from './page.mjs';
const wi = parseInt(process.argv[2] || '0'), wn = parseInt(process.argv[3] || '1'), scale = process.env.SCALE || '1';
fs.mkdirSync('frames', { recursive: true });
const { b, p } = await openPage(`scale=${scale}`);
const N = await p.evaluate('FRAMES'), from = parseInt(process.env.FROM || '0'), to = Math.min(N, parseInt(process.env.TO || N));
const t0 = Date.now(); let done = 0;
for (let f = from; f < to; f++) {
  if (f % wn !== wi) continue; const name = `frames/f${String(f).padStart(5, '0')}.jpg`; if (fs.existsSync(name)) continue;
  const url = await p.evaluate(f => { renderAt((f + 0.5) / 30); return document.getElementById('c').toDataURL('image/jpeg', 0.95); }, f);
  fs.writeFileSync(name + '.tmp', Buffer.from(url.split(',')[1], 'base64')); fs.renameSync(name + '.tmp', name);
  if (++done % 20 === 0) console.log(`worker ${wi}: frame ${f}/${N}  ${((Date.now() - t0) / done / 1000).toFixed(2)} s/frame`);
}
console.log(`worker ${wi} done (${done} frames)`); await b.close();
