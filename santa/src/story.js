// story.js: "In this town, every Christmas Eve, someone disappears."
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import * as THREE from 'three';
import { start, shot, frame, LIGHTS } from './core.js';
import { makeAvatar, FACES } from './avatar.js';
import { SETS, room, TEX, floor, wall, sofa, rug, plant, lampPost, bed as bedMesh, desk, bookshelf, windowPane } from './sets.js';
import { makeSparkles, makeBulb, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, at, grp, sign, glow, canvasTex, rng, mat, PRE } from './util.js';

FACES.stare = ['round', 'none', 'line'];
FACES.creep = ['round', 'none', 'grin'];
LIGHTS.dim = { amb: 0.9, hemi: 0.65, sun: 0.9, dir: [-6, 18, 12], sunColor: '#d6defc', bg: '#121a2e', exposure: 1.0 };
LIGHTS.night = { amb: 0.5, hemi: 0.42, sun: 0.75, dir: [-6, 16, 8], sunColor: '#8fa6ff', bg: '#0e1730', exposure: 0.95 };
LIGHTS.cozy = { amb: 1.15, hemi: 0.8, sun: 1.2, dir: [8, 14, 10], sunColor: '#ffd9a0', bg: '#f3d9b0', exposure: 1.0 };

// ── props ───────────────────────────────────────────────
// falling snow: a pure function of time
function makeSnow(parent, o = {}) {
  const { x = [-40, 40], y = [0, 24], z = [-14, 16], n = 700, size = 0.32, seed = 5 } = o, r = rng(seed);
  const base = new Float32Array(n * 4), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) base.set([lerp(x[0], x[1], r()), r(), lerp(z[0], z[1], r()), 0.6 + r() * 0.8], i * 4);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const tex = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 1, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: tex, size, transparent: true, depthWrite: false, color: '#ffffff' })); pts.frustumCulled = false; parent.add(pts);
  return { update(t) { const H = y[1] - y[0]; for (let i = 0; i < n; i++) { const b = i * 4, v = base[b + 3]; pos[i * 3] = base[b] + Math.sin(t * 0.9 * v + i) * 0.5; pos[i * 3 + 1] = y[0] + (((base[b + 1] * H - t * 2.2 * v) % H) + H) % H; pos[i * 3 + 2] = base[b + 2] + Math.cos(t * 0.7 * v + i * 1.3) * 0.3; } geo.attributes.position.needsUpdate = true; } };
}
// string of glowing bulbs that sags between two points
function lightString(w, sag = 0.8, n = 0) {
  const g = grp(), cs = ['#ff3b30', '#2fd158', '#ffd60a', '#3aa0ff', '#ff8a00']; n = n || Math.round(w / 0.9);
  const wire = box(w, 0.05, 0.05, '#1a2a1a'); wire.castShadow = false; g.add(at(wire, 0, -sag * 0.6, 0));
  for (let i = 0; i < n; i++) { const k = i / (n - 1), b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), glow(cs[i % cs.length], 2.2)); b.position.set((k - 0.5) * w, -Math.sin(k * Math.PI) * sag - 0.15, 0.05); g.add(b); }
  return g;
}
function xmasTree(h = 9) {
  const g = grp(at(box(0.8, 1.4, 0.8, '#6b4226'), 0, 0.7, 0)), cs = ['#ff3b30', '#ffd60a', '#3aa0ff', '#ff6ad5', '#ffffff'], r = rng(12);
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(h * (0.36 - i * 0.07), h * 0.34, 9), mat(i % 2 ? '#1f8a3e' : '#24994a')); c.position.y = 1.4 + h * (0.12 + i * 0.17); c.castShadow = true; g.add(c); }
  for (let i = 0; i < 26; i++) { const yk = r(), a = r() * 6.28, rad = h * (0.34 - yk * 0.27) * 0.92; const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), glow(cs[i % cs.length], 1.9)); b.position.set(Math.sin(a) * rad, 1.6 + yk * h * 0.66, Math.cos(a) * rad); g.add(b); }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), glow('#ffe14a', 2.4)); star.position.y = 1.6 + h * 0.8; g.add(star);
  for (const [x, z, c] of [[-1.6, 1.2, '#e8413c'], [1.4, 1.4, '#2f7de1'], [0.2, 2, '#2fae3a']]) g.add(at(box(1.3, 1.1, 1.3, c, 0.06), x, 0.55, z), at(box(1.36, 0.2, 0.3, '#ffd60a'), x, 1.12, z));
  return g;
}
const posterTex = (year, skin, hair) => canvasTex(256, 340, (g, w, h) => {
  g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#d11f2a'; g.font = '900 52px Montserrat'; g.textAlign = 'center'; g.fillText('MISSING', w / 2, 58);
  g.fillStyle = '#cfd6de'; g.fillRect(48, 80, 160, 150); g.fillStyle = skin; g.fillRect(88, 110, 80, 90); g.fillStyle = hair; g.fillRect(84, 100, 88, 26); g.fillStyle = '#17120f'; g.fillRect(106, 146, 10, 14); g.fillRect(140, 146, 10, 14); g.fillRect(112, 178, 32, 6);
  g.fillStyle = '#222'; g.font = '800 26px Montserrat'; g.fillText('LAST SEEN', w / 2, 270); g.fillStyle = '#d11f2a'; g.font = '900 34px Montserrat'; g.fillText('DEC 24 ' + year, w / 2, 312);
});
const poster = (year, skin, hair) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.5), new THREE.MeshLambertMaterial({ map: posterTex(year, skin, hair) })); m.receiveShadow = true; return m; };
// old family photo: a flat drawing of the family by the tree, and in the background, always, the man in red
const PHOTO = { w: 3.2, h: 2.4 };
function photoTex(year, i) {
  const r = rng(30 + i), age = clamp((2026 - year) / 40), wallC = ['#e7c9a0', '#c9d8b0', '#e0b8b8', '#b8cbe0', '#e8dcc0', '#d8c4e4'][i % 6];
  const sx = [0.82, 0.16, 0.74, 0.88, 0.3, 0.68][i % 6], sy = 0.42;
  const t = canvasTex(400, 300, (g, w, h) => {
    g.fillStyle = wallC; g.fillRect(0, 0, w, h); g.fillStyle = '#9a6a3e'; g.fillRect(0, h * 0.72, w, h * 0.28);
    g.fillStyle = '#2b3550'; g.fillRect(w * (sx - 0.09), h * 0.12, w * 0.18, h * 0.6); g.fillStyle = '#5b6f9a'; g.fillRect(w * (sx - 0.075), h * 0.15, w * 0.15, h * 0.52);   // window behind him
    const tx = sx > 0.5 ? 0.16 : 0.84; g.fillStyle = '#1f8a3e'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(w * tx, h * (0.12 + k * 0.17)); g.lineTo(w * (tx - 0.1 - k * 0.025), h * (0.36 + k * 0.17)); g.lineTo(w * (tx + 0.1 + k * 0.025), h * (0.36 + k * 0.17)); g.fill(); }
    for (let k = 0; k < 9; k++) { g.fillStyle = ['#ff3b30', '#ffd60a', '#3aa0ff'][k % 3]; g.beginPath(); g.arc(w * (tx + (r() - 0.5) * 0.16), h * (0.25 + r() * 0.4), 4, 0, 7); g.fill(); }
    // the man: small, far back, half in shadow, always looking at the lens
    const mx = w * sx, my = h * sy, s = 1;
    g.fillStyle = '#b3121f'; g.fillRect(mx - 11 * s, my - 4, 22 * s, 34); g.fillStyle = '#141416'; g.fillRect(mx - 11, my + 30, 9, 16); g.fillRect(mx + 2, my + 30, 9, 16); g.fillRect(mx - 11, my + 14, 22, 4);
    g.fillStyle = '#f6cfa9'; g.fillRect(mx - 7, my - 18, 14, 14); g.fillStyle = '#f4f1ea'; g.beginPath(); g.moveTo(mx - 8, my - 9); g.lineTo(mx + 8, my - 9); g.lineTo(mx, my + 8); g.fill();
    g.fillStyle = '#b3121f'; g.beginPath(); g.moveTo(mx - 8, my - 18); g.lineTo(mx + 8, my - 18); g.lineTo(mx + 5, my - 30); g.fill(); g.fillStyle = '#fff'; g.fillRect(mx - 8, my - 20, 16, 4); g.fillRect(mx + 3, my - 33, 5, 5);
    g.fillStyle = '#000'; g.fillRect(mx - 4, my - 14, 2, 2); g.fillRect(mx + 2, my - 14, 2, 2);
    // the family in front, big and smiling
    const fam = [['#eeb98f', '#2fae3a', '#4a2c18', 0.36], ['#f6cfa9', '#c0392b', '#7a4a2e', 0.5], ['#eeb98f', '#2e6b4a', '#3b2a1e', 0.64]];
    const n = 2 + (i % 2); fam.slice(0, n + 1).forEach(([sk, top, hair, fx], k) => { const x = w * (fx + (sx > 0.5 ? -0.08 : 0.08)), y = h * 0.5, sz = k === 0 && year > 2010 ? 0.8 : 1;
      g.fillStyle = top; g.fillRect(x - 26 * sz, y + 18 * sz, 52 * sz, 60 * sz); g.fillStyle = sk; g.fillRect(x - 20 * sz, y - 22 * sz, 40 * sz, 40 * sz); g.fillStyle = hair; g.fillRect(x - 21 * sz, y - 26 * sz, 42 * sz, 11 * sz);
      g.fillStyle = '#17120f'; g.fillRect(x - 10 * sz, y - 8 * sz, 5, 6); g.fillRect(x + 6 * sz, y - 8 * sz, 5, 6); g.strokeStyle = '#17120f'; g.lineWidth = 3; g.beginPath(); g.arc(x, y + 2 * sz, 8 * sz, 0.2, Math.PI - 0.2); g.stroke(); });
    // age: fade + warm cast + grain, then the orange date stamp
    g.fillStyle = `rgba(255,214,150,${0.1 + age * 0.42})`; g.fillRect(0, 0, w, h); for (let k = 0; k < 900 * age; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.font = '700 24px monospace'; g.fillStyle = '#ff8c1a'; g.textAlign = 'right'; g.fillText(`12 24 '${String(year).slice(2)}`, w - 14, h - 14);
  });
  return { tex: t, sx, sy };
}
function photoFrame(year, i) {
  const p = photoTex(year, i), g = grp(at(box(PHOTO.w + 0.4, PHOTO.h + 0.4, 0.2, ['#6b4226', '#d8c070', '#2b2b30'][i % 3], 0.05), 0, 0, 0));
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(PHOTO.w, PHOTO.h), new THREE.MeshLambertMaterial({ map: p.tex })); pic.position.z = 0.11; g.add(pic);
  g.userData.man = [(p.sx - 0.5) * PHOTO.w, (0.5 - p.sy) * PHOTO.h - 0.02];
  return g;
}
const calendarTex = () => canvasTex(300, 340, (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, 70); g.fillStyle = '#fff'; g.font = '900 40px Montserrat'; g.textAlign = 'center'; g.fillText('DECEMBER', w / 2, 50);
  g.font = '700 20px Montserrat'; g.fillStyle = '#333'; let d = 1; for (let row = 0; row < 5; row++) for (let c = 0; c < 7; c++) { if (d > 31) break; const x = 24 + c * 42, y = 104 + row * 50; if (d === 24) { g.fillStyle = '#c8102e'; g.font = '900 30px Montserrat'; g.fillText('24', x, y + 4); g.strokeStyle = '#c8102e'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y - 6, 24, 21, 0, 0, 7); g.stroke(); g.fillStyle = '#333'; g.font = '700 20px Montserrat'; } else g.fillText(String(d), x, y); d++; }
});
// Santa's beard and hat on a stock avatar
function santaKit(av) {
  const W = mat('#f4f1ea'), R = mat('#c8102e'), h = av.head, blob = (x, y, z, sx, sy, sz, m = W) => { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), m); b.position.set(x, y, z); b.scale.set(sx, sy, sz); b.castShadow = true; h.add(b); return b; };
  blob(0, 0.02, 0.36, 0.74, 0.4, 0.4); blob(0, -0.32, 0.42, 0.5, 0.38, 0.3); blob(0, -0.6, 0.44, 0.26, 0.22, 0.2);
  for (const s of [-1, 1]) { blob(s * 0.58, 0.42, 0.12, 0.12, 0.38, 0.3); blob(s * 0.17, 0.33, 0.6, 0.2, 0.075, 0.08); }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.3, 28), W); band.position.y = 1.13; h.add(band);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.5, 24), R); cone.position.set(0.12, 1.9, -0.05); cone.rotation.z = -0.28; cone.castShadow = true; h.add(cone);
  blob(0.36, 2.62, -0.05, 0.2, 0.2, 0.2);
  av.hair.visible = false; return av;
}

start(() => {
  // ── TOWN: snowy main street at night, lights strung across, missing posters everywhere
  const town = SETS.street({ shops: [['TOYS', '#bfe3ff', '#2f7de1'], ['BAKERY', '#f8c5c7', '#e84b6a'], ['DINER', '#fff0b8', '#e8632b'], ['GIFTS', '#d6f2c4', '#2e9e59'], ['CANDY', '#e4d0ff', '#7b3fc4']] });
  town.light = 'night'; town.group.remove(town.group.children[0]); town.group.add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ map: canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#050a1c'); gr.addColorStop(0.6, '#1b2a55'); gr.addColorStop(1, '#2a3b6e'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), side: THREE.BackSide })));
  town.group.add(at(floor(200, 60, TEX.concrete('#eef3fb'), 6), 0, -0.015, -30), at(floor(200, 10, TEX.concrete('#dfe6f0'), 5), 0, 0.03, 4));
  [-2, -1, 0, 1, 2].forEach((k, i) => { const x = k * 16.5, hh = 13 + (i % 2) * 3; town.group.add(at(box(15.8, 0.7, 10.8, '#ffffff', 0.3), x, hh + 0.95, -7), at(lightString(15, 0.6), x, 11.3, -1.75)); });
  for (const x of [-25, -8, 8, 25]) town.group.add(at(box(1.3, 0.4, 1.3, '#ffffff', 0.15), x, 11.7, 7.6));
  const PY = [[1986, '#eeb98f', '#4a2c18'], [1993, '#a36a45', '#1b1210'], [1999, '#f6cfa9', '#e8c24a'], [2004, '#d99a6c', '#2a1a10'], [2011, '#eeb98f', '#7a4a2e'], [2017, '#7b4a31', '#17110f'], [2021, '#f6cfa9', '#c25a2a'], [2025, '#eeb98f', '#2b1b14']];
  const posterXs = [-26.8, -22.7, -10.3, -6.2, 6.2, 10.3, 22.7, 26.8];
  PY.forEach(([y, sk, hr], i) => { const p = poster(y, sk, hr); p.rotation.z = (i % 3 - 1) * 0.06; town.group.add(at(p, posterXs[i], 3.9 + (i % 2) * 0.6, -1.88)); });
  town.group.add(at(poster(2026, '#eeb98f', '#4a2c18'), -8, 5, 7.82));
  const snowT = makeSnow(town.group); town.update = t => snowT.update(t);

  // ── LIVING ROOM: cozy, tree, the photo wall, the calendar
  const living = { group: room({ floorTex: TEX.wood('#b97a45'), tile: 6, wallColor: '#ecd9b8', trim: '#ffffff', trimY: 0.6, w: 34, d: 24, lights: 1 }), light: 'cozy' };
  const YEARS = [1986, 1994, 2001, 2009, 2017, 2025], frames = YEARS.map((y, i) => photoFrame(y, i));
  frames.forEach((f, i) => living.group.add(at(f, -10.5 + (i % 3) * 4.6, i < 3 ? 9.4 : 6.2, -5.78)));
  const tree = xmasTree(9.5); living.group.add(at(sofa('#8f2d2d'), -6, 0, -3.4), at(rug(11, 6, '#2e6b4a'), -6, 0, 2), at(tree, 9.5, 0, -2.6), at(windowPane(5, 5, '#26355f'), 4, 7.4, -5.85), at(plant(), -15, 0, -4.6),
    at(lightString(32, 0.5, 34), 0, 12.4, -5.7));
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.95), new THREE.MeshLambertMaterial({ map: calendarTex() })); living.group.add(at(cal, 14, 6.2, -5.8));
  const ringGeo = new THREE.RingGeometry(0.34, 0.44, 40), rings = YEARS.map(() => { const r = new THREE.Mesh(ringGeo, glow('#ff2a2a', 1.6)); living.group.add(r); return r; }), ring = rings[0]; PRE.push(() => { rings.forEach(r => { r.visible = false; }); });
  const photoMan = i => { const f = frames[i]; return [f.position.x + f.userData.man[0], f.position.y + f.userData.man[1], f.position.z + 0.16]; };
  const livingNight = { group: living.group, light: 'dim' };

  // ── BEDROOM at night
  const bedroom = SETS.bedroom({ poster: 'GAME\nNIGHT', bed: '#2fae3a', wall: '#a9b8dc' }); bedroom.light = 'dim';
  const phoneLight = new THREE.PointLight('#9fd0ff', 0, 7, 1.2); bedroom.group.add(phoneLight); PRE.push(() => { phoneLight.intensity = 0; });

  // ── FRONT HALL: a real doorway with the snowy night behind it; the door swings on its hinge
  const hall = { group: grp(at(floor(26, 18, TEX.wood('#9c6a3c'), 6), 0, 0, 3), at(wall(18, 13, '#d9c7a6', { trim: '#ffffff', trimY: 0.6 }), -13, 0, 3, Math.PI / 2), at(wall(18, 13, '#d9c7a6', { trim: '#ffffff', trimY: 0.6 }), 13, 0, 3, -Math.PI / 2)), light: 'dim' };
  const wc = '#d9c7a6'; hall.group.add(at(box(10.5, 13, 0.4, wc), -7.75, 6.5, -6.2), at(box(10.5, 13, 0.4, wc), 7.75, 6.5, -6.2), at(box(5, 4.4, 0.4, wc), 0, 10.8, -6.2),
    at(box(0.4, 8.6, 0.6, '#ffffff'), -2.7, 4.3, -6), at(box(0.4, 8.6, 0.6, '#ffffff'), 2.7, 4.3, -6), at(box(5.8, 0.4, 0.6, '#ffffff'), 0, 8.6, -6));
  const ceil = box(26, 0.3, 18, new THREE.MeshBasicMaterial({ color: '#2a2620' })); ceil.position.set(0, 13.15, 3); ceil.castShadow = false; hall.group.add(ceil);
  const doorPivot = grp(); doorPivot.position.set(-2.5, 0, -6.05);
  const panel = grp(at(box(4.95, 8.35, 0.3, '#7a1f24', 0.04), 2.48, 4.17, 0), at(box(1.2, 1.6, 0.34, glow('#26355f', 1)), 2.48, 6.6, 0), at(box(0.6, 1.7, 0.36, '#b8913a', 0.08), 4.4, 4.3, 0), at(box(0.38, 0.38, 0.6, '#e0c060', 0.14), 4.4, 3.9, 0), at(box(0.34, 0.34, 0.5, '#d8b050', 0.1), 4.4, 4.75, 0), at(box(0.06, 0.18, 0.52, '#141414'), 4.4, 4.75, 0.02));
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.24, 10, 24), mat('#1f7a3a')); wreath.position.set(2.48, 6.6, 0.3); panel.add(wreath, at(box(0.4, 0.3, 0.1, '#c8102e'), 2.48, 6.05, 0.52));
  doorPivot.add(panel); hall.group.add(doorPivot);
  const stairs = grp(); for (let i = 0; i < 9; i++) stairs.add(at(box(4, 0.7 + i * 0.95, 1.4, '#7a4f2a'), 0, (0.7 + i * 0.95) / 2, -i * 1.4)); hall.group.add(at(stairs, 10.6, 0, 9.5), at(box(0.25, 9, 0.25, '#ffffff'), 8.4, 4.5, 9.5));
  hall.group.add(at(box(2.6, 2.6, 1.3, '#6b4226', 0.06), -8, 1.3, -4.9), at(box(0.7, 1.2, 0.7, '#e8dcc0', 0.1), -8, 3.2, -4.9), at(box(1.3, 0.8, 1.3, glow('#ffd9a0', 1.3)), -8, 4.1, -4.9), at(rug(4, 9, '#7a1f24'), 0, 0, -0.5));
  const coat = grp(at(box(0.25, 7, 0.25, '#4a2c18'), 0, 3.5, 0), at(box(1.6, 0.25, 0.25, '#4a2c18'), 0, 6.8, 0), at(box(1.1, 2.4, 0.6, '#2f5f8f', 0.15), 0.5, 5.4, 0.3)); hall.group.add(at(coat, -11, 0, -3.5));
  const hallWreath = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.3, 10, 24), mat('#1f7a3a')); hallWreath.position.set(-7.5, 8, -5.95); hall.group.add(hallWreath);
  // outside
  hall.group.add(at(floor(80, 40, TEX.concrete('#c9d4e6'), 6), 0, -0.02, -26), at(lampPost(10), -5, 0, -16));
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(200, 80), new THREE.MeshBasicMaterial({ color: '#0b1430' })); backdrop.position.set(0, 20, -45); hall.group.add(backdrop);
  for (const [x, z, s] of [[-12, -24, 1], [9, -20, 0.8], [18, -30, 1.2]]) { const pine = new THREE.Mesh(new THREE.ConeGeometry(2.6 * s, 9 * s, 8), mat('#1c4a32')); pine.position.set(x, 4.5 * s, z); hall.group.add(pine); }
  const snowH = makeSnow(hall.group, { x: [-20, 20], z: [-34, -7], n: 400 });
  hall.reset = () => { doorPivot.rotation.y = 0; }; hall.update = t => snowH.update(t);

  // ── cast ────────────────────────────────────────────────
  const OPT = {
    jake: { seed: 1, skin: 'light', hair: 'short', hairColor: '#4a2c18', top: 'hoodie', topColor: '#2fae3a', bottom: 'jeans', bottomColor: '#4f79a7' },
    mom: { seed: 2, skin: 'fair', hair: 'long', hairColor: '#7a4a2e', top: 'cardigan', topColor: '#c0392b', inner: '#f4f1ea', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a4a6b', shoe: '#2a2a30', sole: '#111' },
    dad: { seed: 7, skin: 'light', hair: 'short', hairColor: '#3b2a1e', top: 'sweater', topColor: '#2e6b4a', sleeves: 'long', bottom: 'slacks', bottomColor: '#4a4036', shoe: '#3a2a1a', sole: '#111', glasses: true },
    cop: { seed: 8, skin: 'tan', hair: 'buzz', hairColor: '#2a1a10', top: 'shirt', topColor: '#1d3b6e', sleeves: 'long', bottom: 'slacks', bottomColor: '#141c2c', shoe: '#111', sole: '#000', cap: '#16264a', logo: 'POLICE', logoColor: '#f2c94c' },
    lady: { seed: 5, skin: 'deep', hair: 'bob', hairColor: '#17110f', top: 'sweater', topColor: '#7b3fc4', sleeves: 'long', bottom: 'skirt', bottomColor: '#22262b' },
    nate: { seed: 4, skin: 'tan', hair: 'buzz', hairColor: '#2a1a10', top: 'vest', topColor: '#f2b01e', sleeves: 'long', bottom: 'cargo', bottomColor: '#5b5f44', shoe: '#6b4a2a' },
    kid: { seed: 6, skin: 'light', hair: 'spiky', hairColor: '#e8632b', top: 'stripes', topColor: '#f4f4f4', stripe: '#c8102e', bottom: 'jeans', bottomColor: '#274b8f', height: 0.8 },
    santa: { seed: 9, skin: 'fair', hair: 'bald', top: 'santa', topColor: '#c8102e', sleeves: 'long', bottom: 'plain', bottomColor: '#b30f28', shoe: '#141416', sole: '#050505', height: 1.22, face: 'stare' },
  };
  const cast = set => {
    const c = {}; for (const [k, o] of Object.entries(OPT)) { c[k] = makeAvatar(o); set.group.add(c[k].root); } santaKit(c.santa);
    return { ...c, sp: makeSparkles(set.group), bulb: makeBulb(set.group), puff: makePuff(set.group), bang: makeEmote(set.group, '!'), q: makeEmote(set.group, '?', '#2f7de1') };
  };
  const T = cast(town), L = cast(living), B = cast(bedroom), H = cast(hall);
  // phone in Jake's hands (bedroom): dark back toward the camera, lit screen toward his face
  const phone = grp(at(box(1.0, 1.7, 0.14, '#17181c', 0.06), 0, 0, 0), at(box(0.86, 1.5, 0.02, glow('#bfe2ff', 1.6)), 0, 0, -0.08)); phone.position.set(0, 1.05, 1.45); phone.rotation.x = 0.35; B.jake.hip.add(phone);
  // photo in Jake's hand (living room), facing whoever he points it at
  const held = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.0), new THREE.MeshLambertMaterial({ map: photoTex(1986, 0).tex, side: THREE.DoubleSide })); held.position.set(0, -2.05, 0.1); held.rotation.x = Math.PI / 2; L.jake.armR.add(held); PRE.push(() => { held.visible = false; });

  // CCTV overlay: REC dot, camera name, running timestamp. stamp = date string, sec = clock seconds start
  const cctvOverlay = (date, clock0, cam = 'CAM 01  FRONT DOOR', glitch = null) => (g, lt) => {
    g.font = '700 46px monospace'; g.fillStyle = 'rgba(255,255,255,0.92)'; g.textAlign = 'left'; g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 6;
    if (Math.floor(lt * 2) % 2 === 0) { g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(90, 128, 18, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.92)'; g.fillText('REC', 122, 144);
    g.fillText(cam, 70, 1790); const s = clock0 + Math.floor(lt), hh = Math.floor(s / 3600), mm = Math.floor(s / 60) % 60, ss = s % 60, p2 = n => String(n).padStart(2, '0');
    let d = typeof date === 'function' ? date(lt) : date; g.textAlign = 'right'; g.fillText(d, 1010, 144); g.fillText(`${p2(hh)}:${p2(mm)}:${p2(ss)}`, 1010, 200);
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 5; for (const [x, y, sx, sy] of [[50, 60, 1, 1], [1030, 60, -1, 1], [50, 1860, 1, -1], [1030, 1860, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * 70); g.lineTo(x, y); g.lineTo(x + sx * 70, y); g.stroke(); }
    if (glitch && glitch(lt)) { const r = rng(Math.floor(lt * 30) + 3); for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(255,255,255,${0.08 + r() * 0.2})`; g.fillRect(0, r() * 1920, 1080, 6 + r() * 40); } }
  };
  const CC = { pos: [9.5, 12.2, 12], look: [-0.5, 3.2, -4], fov: 68, blur: 0, push: 0.01 };      // the security camera, high in the corner
  const santaWalkIn = (av, k) => { const z = lerp(-14, 0.5, E.inOut(k)); av.reset().place(0, z, 0).setFace('stare'); if (k > 0 && k < 1) av.walk(k * 9, 0.55, 22); return av; };

  // ───────── HOOK: snowy street, Christmas Eve, someone vanishes
  shot({ line: 'In this town,', set: town, sfx: [['whoosh', 0], ['jingle', 0.1, 0.6]], cam: { pos: [2, 5, 26], look: [0, 6.6, 0], fov: 60, blur: 0.1, push: 0.02 },
    act(lt, c) { T.nate.reset().place(-6 + lt * 4.5, 4, Math.PI / 2).walk(c.t).setFace('smile'); T.lady.reset().place(9, 2, -0.5).setFace('smile').idle(c.t); } });
  shot({ line: 'every Christmas Eve,', set: town, sfx: [['jingle', 'christmas', 0.8]], cam: { pos: [-1, 6.4, 6], look: [-1, 7, -1.6], fov: 60, blur: 0.4, push: 0.04, to: { pos: [3, 6.4, 6], look: [3, 7, -1.6] }, ease: 'lin' } });
  shot({ line: 'someone disappears.', set: town, sfx: [['whoosh', 'disappears', 0.8], ['pop', 'disappears', 0.6]], cam: frame(2, 3.5, { size: 'full', side: 8 }),
    act(lt, c) { const td = c.w('disappears') + 0.15, k = E.in(remap(lt, td, td + 0.25)); T.kid.reset().place(2 + lt * 0.6, 3.5, Math.PI / 2).walk(c.t).setFace('smile'); if (k >= 1) T.kid.root.visible = false; else T.kid.size(0.8 * (1 - k * 0.999)); T.puff.at(lt - td - 0.1, [2 + td * 0.6, 0, 3.5]);
      T.santa.reset().place(-3, -0.9, 0.4).setFace('stare'); } });
  shot({ line: 'And nobody ever talks about it.', set: town, cam: frame(-1, 3, { size: 'medium', side: -8, dist: 1.5 }),
    act(lt, c) { T.lady.reset().place(-3, 3, lerp(0.2, -1.4, E.inOut(remap(lt, 0.3, 0.8)))).setFace('sus').pose('shy', 0.8).idle(c.t); T.nate.reset().place(1.4, 2.6, lerp(-0.2, 1.5, E.inOut(remap(lt, 0.6, 1.1)))).setFace('serious').pose('shy', 0.6).idle(c.t); } });
  shot({ line: 'The police blame it on runaways,', set: town, cam: frame(-10, 1.5, { size: 'medium', side: 14 }),
    act(lt, c) { T.cop.reset().place(-10, 1.5, 0.15).setFace(lt < c.w('runaways') ? 'say' : 'smug').idle(c.t); if (lt < c.w('runaways') + 0.2) T.cop.talk(c.t); if (lt > c.w('runaways')) T.cop.pose('shrug', remap(lt, c.w('runaways'), c.w('runaways') + 0.2)); } });
  shot({ line: 'but the disappearances always happen on the same night.', set: town, sfx: [['tick', 'disappearances'], ['tick', 'always'], ['tick', 'happen'], ['thud', 'night', 0.9]], cam: { pos: [-28, 4.4, 5.2], look: [-28, 4.2, -2], fov: 58, blur: 0.15, push: 0, to: { pos: [-5, 4.4, 5.2], look: [-5, 4.2, -2] }, ease: 'lin' } });
  shot({ line: 'December 24th.', set: living, sfx: [['boom', 'december', 0.9]], cam: { pos: [14, 5.0, -0.6], look: [14, 5.0, -5.8], fov: 58, blur: 0, push: 0.08 } });

  // ───────── JAKE INVESTIGATES
  shot({ line: 'One year, Jake decided to investigate.', set: living, sfx: [['ding', 'investigate']], cam: frame(-1, 3, { size: 'medium', side: 12 }),
    act(lt, c) { L.jake.reset().place(-1, 3, 0.2).setFace(lt < c.w('investigate') ? 'serious' : 'smug').idle(c.t); L.jake.pose('hips', remap(lt, 0.2, 0.5)); L.bulb.at(lt - c.w('investigate'), L.jake); } });
  shot({ line: "He checked his family's old Christmas photos", set: living, cam: { pos: [-1.5, 6.5, 6.5], look: [-6, 7.6, -5.5], fov: 60, blur: 0.3, push: 0.05 },
    act(lt, c) { L.jake.reset().place(-3, 1.5, Math.PI).setFace('serious').idle(c.t); L.jake.head.rotation.x = -0.25; } });
  shot({ line: 'and noticed something strange.', set: living, sfx: [['tick', 'strange']], cam: frame(-3, 1.5, { size: 'close', facing: Math.PI, side: -15, low: -0.1 }),
    act(lt, c) { L.jake.reset().place(-3, 1.5, Math.PI).setFace(lt < c.w('strange') ? 'serious' : 'sus', { lx: 0.6 }).idle(c.t, 0.4); L.jake.head.rotation.x = -0.25; L.q.at(lt - c.w('strange'), L.jake); } });
  shot({ line: 'In every single picture,', set: living, sfx: [['tick', 'every'], ['tick', 'single'], ['tick', 'picture']], cam: { pos: [-10.5, 9.4, 0.2], look: [-10.5, 9.4, -5.8], fov: 60, blur: 0, push: 0, to: { pos: [-1.3, 9.4, 0.2], look: [-1.3, 9.4, -5.8] }, ease: 'inOut' } });
  shot({ line: 'going back 40 years,', set: living, sfx: [['tick', 'going'], ['tick', '40'], ['tick', 'years']], cam: { pos: [-1.3, 6.2, 0.2], look: [-1.3, 6.2, -5.8], fov: 60, blur: 0, push: 0, to: { pos: [-10.5, 6.2, 0.2], look: [-10.5, 6.2, -5.8] }, ease: 'inOut' } });
  shot({ line: 'there was the same man', set: living, sfx: [['thud', 'man', 0.8]], cam: () => { const m = photoMan(0); return { pos: [m[0] + 0.6, m[1] - 0.2, -2.4], look: [m[0] + 0.3, m[1] - 0.05, -5.8], fov: 50, blur: 0, push: 0.12 }; },
    act(lt, c) { const m = photoMan(0); ring.visible = lt > c.w('man'); ring.position.set(m[0], m[1] - 0.02, m[2]); ring.scale.setScalar(Math.max(0.001, E.back(remap(lt, c.w('man'), c.w('man') + 0.2)))); } });
  shot({ line: 'standing somewhere in the background.', set: living, sfx: [['pop', 'standing', 0.5], ['pop', 'somewhere', 0.5], ['pop', 'background', 0.5]], cam: { pos: [-6, 7.8, 4], look: [-6, 7.8, -5.8], fov: 62, blur: 0, push: 0.04 },
    act(lt, c) { [3, 1, 5, 2, 4].forEach((i, n) => { const t0 = 0.1 + n * (c.d - 0.4) / 5; if (lt < t0) return; const r = rings[i]; r.visible = true; const m = photoMan(i); r.position.set(m[0], m[1], m[2]); r.scale.setScalar(Math.max(0.001, E.back(remap(lt, t0, t0 + 0.18)))); });
      ring.visible = true; const m = photoMan(0); ring.position.set(m[0], m[1], m[2]); } });

  // ───────── THE MAN IN RED, standing still in the snow
  shot({ line: 'A tall man with a white beard', set: town, sfx: [['boom', 'tall', 0.6]], cam: { pos: [-0.5, 1.2, 11.5], look: [-4, 2.2, 2], fov: 55, blur: 0.4, push: 0, to: { pos: [-1.4, 4, 9.2], look: [-4, 6.6, 2] }, ease: 'inOut' },
    act(lt, c) { T.santa.reset().place(-4, 2, 0.1).setFace('stare').idle(c.t, 0.15); } });
  shot({ line: 'and a red coat.', set: town, cam: frame(-4, 2, { size: 'medium', h: 1.22, side: -12, low: 0.3 }),
    act(lt, c) { T.santa.reset().place(-4, 2, 0).setFace('stare'); } });
  shot({ line: 'Santa.', set: town, sfx: [['boom', 'santa'], ['jingle', 'santa', 0.4]], cam: frame(-4, 2, { size: 'face', h: 1.22, side: 4, push: 0.1 }),
    act(lt, c) { T.santa.reset().place(-4, 2, 0).setFace(lt < 0.35 ? 'stare' : 'creep'); } });

  // ───────── THE PARENTS
  shot({ line: 'Jake showed his parents.', set: living, cam: { pos: [6, 4.6, 12], look: [-1, 4, 1], fov: 58, blur: 0.25, push: 0.03 },
    act(lt, c) { held.visible = true; L.jake.reset().place(3, 3, -Math.PI / 2).setFace('worried').pose('point', remap(lt, 0.1, 0.4)).idle(c.t); L.mom.reset().place(-3, 1.6, 1.25).setFace('neutral').idle(c.t); L.dad.reset().place(-3.5, 4.6, 1.6).setFace('neutral').idle(c.t); } });
  shot({ line: 'But instead of being surprised,', set: living, sfx: [['tick', 'surprised']], cam: { pos: [2.6, 4.6, 6.2], look: [-3.2, 4.4, 3], fov: 58, blur: 0.4, push: 0.05 },
    act(lt, c) { L.mom.reset().place(-3, 1.6, 1.25).setFace(lt < c.w('surprised') ? 'neutral' : 'stare'); L.dad.reset().place(-3.5, 4.6, 1.6).setFace(lt < c.w('instead') ? 'neutral' : 'stare'); } });
  shot({ line: 'they immediately told him to delete the pictures.', set: living, sfx: [['thud', 'immediately', 0.8], ['pop', 'delete']], cam: frame(-3.5, 4.6, { size: 'medium', side: 70 }),
    act(lt, c) { L.dad.reset().place(-3.5, 4.6, 1.3).setFace(lt < c.w('delete') ? 'serious' : 'angry').pose('point', remap(lt, c.w('immediately'), c.w('immediately') + 0.2)).idle(c.t); if (lt > c.w('told')) L.dad.talk(c.t);
      L.mom.reset().place(-3.5, 1.4, 1.1).setFace('worried').idle(c.t); L.mom.head.rotation.y += Math.sin(c.t * 9) * 0.25 * (lt > c.w('delete') ? 1 : 0); } });

  // ───────── THAT NIGHT
  shot({ line: 'That night,', set: bedroom, cam: { pos: [-3.6, 8.4, 1.6], look: [-8, 3, -1.2], fov: 60, blur: 0.3 },
    act(lt, c) { B.jake.reset().place(-8, 2.6, 0, 2.75).setFace('sleepy'); B.jake.root.rotation.x = -Math.PI / 2; B.jake.hip.position.y += Math.sin(c.t * 2) * 0.04; phone.visible = false; } });
  shot({ line: 'Jake heard someone walking downstairs.', set: bedroom, sfx: [['step', 'someone', 0.8], ['step', 'walking', 0.9], ['step', 'downstairs', 0.9], ['step', 0.75, 0.8]], cam: frame(-8, 0.8, { size: 'close', y: 0.5, side: 18 }),
    act(lt, c) { phone.visible = false; const up = c.w('heard'); if (lt < up) { B.jake.reset().place(-8, 2.6, 0, 2.75).setFace('sleepy'); B.jake.root.rotation.x = -Math.PI / 2; }
      else { B.jake.reset().place(-8, 0.6, 0, 0.5).sit(1.7).setFace(lt < c.w('walking') ? 'shock' : 'worried', { lx: 0.5, ly: 0.6 }).idle(c.t); B.jake.pose({ aL: [60, 30], aR: [60, 30] }); B.bang.at(lt - up, B.jake, 1.4); } } });
  shot({ line: 'He checked the security cameras.', set: bedroom, sfx: [['tick', 'checked'], ['tick', 'security']], cam: frame(-8, 0.6, { size: 'close', y: 0.5, side: -10 }),
    act(lt, c) { phone.visible = true; B.jake.reset().place(-8, 0.6, 0, 0.5).sit(1.7).setFace('worried', { ly: 0.8 }).idle(c.t, 0.5); B.jake.pose({ aL: [62, -14], aR: [62, -14] }); B.jake.head.rotation.x = 0.3; phoneLight.intensity = 9; phoneLight.position.set(-8, 3.6, 2.2); } });

  // ───────── CCTV
  const DATE = '12/24/2026', GL = lt => Math.floor(lt * 30) % 17 < 2;
  shot({ line: 'A man had entered through the front door.', set: hall, cctv: 1, sfx: [['static', 0, 0.5], ['creak', 'entered', 0.8], ['step', 'through', 0.5], ['step', 'front', 0.5], ['step', 'door', 0.5]], overlay: cctvOverlay(DATE, 2 * 3600 + 13 * 60 + 4, undefined, GL), cam: CC,
    act(lt, c) { const k = remap(lt, c.w('had'), c.w('entered') + 0.4); doorPivot.rotation.y = -1.35 * E.out(k); santaWalkIn(H.santa, remap(lt, c.w('entered'), c.d + 0.2)); } });
  shot({ line: 'No breaking in.', set: hall, light: 'dim', cam: { pos: [-1.2, 4.6, 3.5], look: [0.4, 4.3, -6], fov: 55, blur: 0.15, push: 0.06 } });
  shot({ line: 'No forcing the lock.', set: hall, sfx: [['tick', 'lock']], cam: { pos: [1.2, 4.4, -2.9], look: [1.9, 4.3, -6], fov: 50, blur: 0.4, push: 0.05 } });
  shot({ line: 'He simply opened it.', set: hall, sfx: [['creak', 'opened']], cam: { pos: [-4.5, 3.6, 6], look: [0, 4.8, -6], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { const k = E.inOut(remap(lt, c.w('opened') - 0.1, c.d + 0.1)); doorPivot.rotation.y = -1.3 * k; H.santa.reset().place(0.2, -9, 0).setFace('stare'); } });
  shot({ line: 'Then he looked directly into the camera.', set: hall, cctv: 1, sfx: [['static', 'camera', 0.6]], overlay: cctvOverlay(DATE, 2 * 3600 + 13 * 60 + 11, undefined, GL), cam: CC,
    act(lt, c) { doorPivot.rotation.y = -1.35; const k = E.inOut(remap(lt, c.w('looked'), c.w('camera'))); H.santa.reset().place(0, 0.5, lerp(0, 0.72, k)).setFace('stare'); H.santa.head.rotation.x = lerp(0, -0.55, k); H.santa.head.rotation.y = 0.15 * k; } });
  shot({ line: 'It was Santa.', set: hall, cctv: 1, sfx: [['boom', 'santa'], ['static', 'santa', 0.5]], overlay: cctvOverlay(DATE, 2 * 3600 + 13 * 60 + 14, 'CAM 01  FRONT DOOR   ZOOM 4X', lt => lt < 0.15 || GL(lt)), cam: { pos: [9.5, 12.2, 12], look: [0.3, 5.7, 0.6], fov: 15, blur: 0, push: 0.05 },
    act(lt, c) { doorPivot.rotation.y = -1.35; H.santa.reset().place(0, 0.5, 0.72).setFace(lt < c.w('santa') + 0.25 ? 'stare' : 'creep'); H.santa.head.rotation.x = -0.55; H.santa.head.rotation.y = 0.15; } });
  shot({ line: "But the terrifying part wasn't that he was inside.", set: bedroom, sfx: [['tick', 'terrifying']], cam: frame(-8, 0.6, { size: 'face', y: 0.5, side: 14, push: 0.06 }),
    act(lt, c) { phone.visible = true; B.jake.reset().place(-8, 0.6, 0, 0.5).sit(1.7).setFace(lt < c.w('inside') ? 'worried' : 'shock', { ly: 0.8 }).idle(c.t, 0.4); B.jake.pose({ aL: [62, -14], aR: [62, -14] }); B.jake.head.rotation.x = 0.3; phoneLight.intensity = 9; phoneLight.position.set(-8, 3.6, 2.2); } });
  // the same camera, the same door, the same man: in 1986
  const OLD = lt => Math.floor(lt * 30) % 9 < 3 ? '12/24/2026' : '12/24/1986';
  shot({ line: 'It was that the camera showed him entering the house', set: hall, cctv: 1, sepia: lt => remap(lt, 0.4, 2.2) * 0.85, sfx: [['static', 0, 0.7], ['creak', 'entering', 0.7], ['step', 'house', 0.5]], overlay: cctvOverlay(OLD, 2 * 3600 + 13 * 60 + 4, 'CAM 01  FRONT DOOR', lt => GL(lt) || Math.floor(lt * 30) % 9 < 3), cam: CC,
    act(lt, c) { const k = remap(lt, c.w('showed'), c.w('entering') + 0.3); doorPivot.rotation.y = -1.35 * E.out(k); santaWalkIn(H.santa, remap(lt, c.w('entering'), c.d + 0.6)); } });
  shot({ line: '40 years ago, too.', set: hall, cctv: 1, sepia: 0.85, sfx: [['boom', 'too'], ['static', 'too', 0.8]], overlay: cctvOverlay('12/24/1986', 2 * 3600 + 13 * 60 + 9, 'CAM 01  FRONT DOOR', lt => lt > 1.1), cam: { pos: [9.5, 12.2, 12], look: [0.3, 4.6, -0.4], fov: 40, blur: 0, push: 0.04, to: { fov: 14, look: [0.3, 5.7, 0.4] }, ease: 'in' },
    act(lt, c) { doorPivot.rotation.y = -1.35; const k = E.inOut(remap(lt, 0, c.w('ago'))); H.santa.reset().place(0, lerp(-0.6, 0.4, k), lerp(0, 0.72, k)).setFace(lt < c.w('too') ? 'stare' : 'creep'); H.santa.head.rotation.x = -0.55 * k; H.santa.head.rotation.y = 0.15 * k; } });
});
