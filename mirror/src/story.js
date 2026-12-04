// story.js: "NEVER look in a mirror after midnight." Sets, cast, then one shot() per picture.
// The spoken script is the shots' `line` strings joined in order.
import * as THREE from 'three';
import { start, shot, frame, LIGHTS } from './core.js';
import { makeAvatar, FACES } from './avatar.js';
import { SETS, TEX, floor, wall, lightPanel, sky, lampPost, plant, bookshelf, bed, rug, desk, sofa, tv, counter, building, tree } from './sets.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, box, at, grp, sign, glow, canvasTex, rng, mat, PRE } from './util.js';

// the copy: wide white eyes with pin pupils. 'stare' = flat mouth, 'creep' = the too-big grin
FACES.stare = ['round', 'none', 'line'];
FACES.creep = ['round', 'none', 'grin'];
LIGHTS.dim = { amb: 0.95, hemi: 0.7, sun: 0.95, dir: [-6, 18, 12], sunColor: '#dfe4ff', bg: '#1b2236', exposure: 1.0 };
LIGHTS.night = { amb: 0.8, hemi: 0.6, sun: 0.9, dir: [-6, 16, 8], sunColor: '#a9bcff', bg: '#16203a', exposure: 1.0 };
LIGHTS.dark = { amb: 0.6, hemi: 0.45, sun: 0.7, dir: [-4, 16, 10], sunColor: '#8fa2ff', bg: '#0d1224', exposure: 0.95 };
LIGHTS.morning = { amb: 1.3, hemi: 0.95, sun: 1.35, dir: [8, 14, 10], sunColor: '#fff0cf', bg: '#f3e2c0', exposure: 1.02 };

// ── a room whose back wall has a hole: behind it sits an alcove (the mirrored room, or the dark hallway behind a door)
function shell(o) {
  const { w = 28, d = 22, h = 13, back = -6, wallColor = '#d9f1f3', floorTex, tile = 4, ceiling = '#cfd6da', lights = 1, hole, alcove = 9, alcoveColor = wallColor, alcoveFloor = floorTex, trim } = o;
  const g = grp(at(floor(w, d, floorTex, tile), 0, 0, back + d / 2));
  g.add(at(wall(d, h, wallColor, { trim, trimY: 0.4 }), -w / 2, 0, back + d / 2, Math.PI / 2), at(wall(d, h, wallColor, { trim, trimY: 0.4 }), w / 2, 0, back + d / 2, -Math.PI / 2));
  const c = box(w, 0.3, d, new THREE.MeshBasicMaterial({ color: ceiling })); c.position.set(0, h + 0.15, back + d / 2); c.castShadow = false; g.add(c);
  for (let i = 0; i < lights; i++) g.add(at(lightPanel(), (i - (lights - 1) / 2) * (w / lights), h - 0.05, back + 6));
  const [x0, x1, y0, y1] = hole, T = 0.3, z = back - T / 2, piece = (a, b, c0, c1) => { const m = box(b - a, c1 - c0, T, wallColor); m.castShadow = false; return at(m, (a + b) / 2, (c0 + c1) / 2, z); };
  g.add(piece(-w / 2, x0, 0, h), piece(x1, w / 2, 0, h), piece(x0, x1, y1, h)); if (y0 > 0) g.add(piece(x0, x1, 0, y0));
  if (trim) g.add(at(box(x0 + w / 2, 0.5, 0.2, trim), (x0 - w / 2) / 2, 0.4, back + 0.1), at(box(w / 2 - x1, 0.5, 0.2, trim), (x1 + w / 2) / 2, 0.4, back + 0.1));
  // alcove behind the hole
  const al = grp(at(floor(w, alcove, alcoveFloor, tile), 0, 0.001, back - T - alcove / 2), at(box(w, h, 0.3, alcoveColor), 0, h / 2, back - T - alcove - 0.15),
    at(box(0.3, h, alcove, alcoveColor), -w / 2, h / 2, back - T - alcove / 2), at(box(0.3, h, alcove, alcoveColor), w / 2, h / 2, back - T - alcove / 2));
  const ac = box(w, 0.3, alcove, new THREE.MeshBasicMaterial({ color: ceiling })); ac.position.set(0, h + 0.15, back - T - alcove / 2); al.add(ac);
  al.traverse(m => { if (m.isMesh) m.castShadow = false; }); g.add(al);
  return { group: g, alcove: al, back };
}
// ── a mirror pane over a hole: glass sheen, crack overlay and flying shards. shatter(dt) is a pure function of time.
const crackTex = canvasTex(512, 512, (g, w, h) => {
  const r = rng(11); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineCap = 'round';
  const cx = w * 0.46, cy = h * 0.42;
  for (let i = 0; i < 14; i++) { let a = (i / 14) * Math.PI * 2 + r() * 0.3, x = cx, y = cy; g.lineWidth = 3 + r() * 3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 0.5; const L = 30 + r() * 60; x += Math.cos(a) * L; y += Math.sin(a) * L; g.lineTo(x, y); } g.stroke(); }
  for (let ring = 1; ring <= 3; ring++) { g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, rr = ring * 55 * (0.8 + r() * 0.4); g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.stroke(); }
});
crackTex.colorSpace = THREE.NoColorSpace;
function mirrorPane(parent, x0, x1, y0, y1, z, o = {}) {
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, fc = o.frame || '#e6e9ee';
  const g = grp(at(box(w + 0.7, 0.35, 0.5, fc, 0.08), cx, y1 + 0.17, z + 0.1), at(box(w + 0.7, 0.35, 0.5, fc, 0.08), cx, y0 - 0.17, z + 0.1), at(box(0.35, h, 0.5, fc, 0.08), x0 - 0.17, cy, z + 0.1), at(box(0.35, h, 0.5, fc, 0.08), x1 + 0.17, cy, z + 0.1));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: o.tint || '#cfe6ff', transparent: true, opacity: o.opacity ?? 0.1, depthWrite: false }));
  glass.position.set(cx, cy, z + 0.02); g.add(glass);
  const streaks = grp(); for (const [dx, sw] of [[-0.18, 0.5], [0.05, 0.22], [0.3, 0.35]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(sw, h * 1.3), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.13, depthWrite: false })); s.position.set(cx + dx * w, cy, z + 0.03); s.rotation.z = -0.55; streaks.add(s); }
  // keep the streaks inside the frame with a clipping-free trick: scale them down so their rotated extent fits
  streaks.children.forEach(s => s.scale.set(1, Math.min(1, w / (h * 1.3 * Math.sin(0.55)) * 0.9), 1)); g.add(streaks);
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, toneMapped: false })); crack.position.set(cx, cy, z + 0.05); g.add(crack);
  const r = rng(o.seed || 5), shards = []; const sg = grp();
  for (let i = 0; i < 22; i++) { const s = box(0.25 + r() * 0.6, 0.25 + r() * 0.7, 0.05, new THREE.MeshBasicMaterial({ color: '#e9f6ff', transparent: true, opacity: 0.85 })); s.castShadow = false; s.userData = { x: x0 + r() * w, y: y0 + r() * h, vx: (r() - 0.5) * 7, vy: 1 + r() * 4, vz: 3 + r() * 6, sp: (r() - 0.5) * 14 }; sg.add(s); shards.push(s); }
  g.add(sg); parent.add(g);
  const reset = () => { crack.visible = false; sg.visible = false; glass.visible = true; streaks.visible = true; };
  PRE.push(reset); reset();
  return { group: g, glass,
    cracked() { crack.visible = true; },
    shatter(dt) { if (dt < 0) return; crack.visible = dt < 0.12; glass.visible = dt < 0.12; streaks.visible = dt < 0.12; sg.visible = dt >= 0.04 && dt < 1.6;
      for (const s of shards) { const u = s.userData, t = Math.max(0, dt - 0.04); s.position.set(u.x + u.vx * t, u.y + u.vy * t - 9 * t * t, z + 0.1 + u.vz * t); s.rotation.set(u.sp * t, u.sp * t * 0.7, u.sp * t * 0.4); if (s.position.y < 0.05) s.position.y = 0.05; } } };
}
// the hero's phone: a small slab with a glowing screen; screen text optional
function phone(text) {
  const g = grp(box(0.62, 1.15, 0.1, '#15161b', 0.05));
  const s = text ? sign(text, 0.52, 1.0, { bg: '#2fae5a', fg: '#ffffff', weight: 900, glowing: true }) : new THREE.Mesh(new THREE.PlaneGeometry(0.52, 1.0), glow('#7fd0ff', 1.2));
  s.position.z = 0.06; g.add(s); return g;
}

start(() => {
  // ── sets
  const town = SETS.street({ shops: [['BAKERY', '#f8c5c7', '#e84b6a'], ['TOYS', '#bfe3ff', '#2f7de1'], ['DINER', '#fff0b8', '#e8632b'], ['BOOKS', '#d6f2c4', '#2e9e59'], ['PETS', '#e4d0ff', '#7b3fc4']] });
  town.light = 'night'; town.group.remove(town.group.children[0]); town.group.add(sky('#0a1434', '#33447e'));
  const clockSigns = ['11:59', '12:00', '12:01'].map(s => sign(s, 3.4, 1.5, { bg: '#121216', fg: '#ff3b30', border: '#444', glowing: true }));
  town.group.add(at(box(0.35, 9.4, 0.35, '#17181c'), -6, 4.7, 1.5), at(box(3.8, 1.9, 0.4, '#17181c'), -6, 10.1, 1.5)); clockSigns.forEach(s => town.group.add(at(s, -6, 10.1, 1.72)));
  const clock = k => clockSigns.forEach((s, i) => { s.visible = i === k; });
  const rule = grp(at(box(0.35, 6, 0.35, '#5b4330'), -1.6, 3, 0), at(box(0.35, 6, 0.35, '#5b4330'), 1.6, 3, 0), at(sign(['TOWN RULE #1', 'NEVER LOOK IN', 'A MIRROR AFTER', 'MIDNIGHT'], 4.4, 3.6, { bg: '#f4ead2', fg: '#b3121f', border: '#5b4330' }), 0, 6.2, 0.2));
  town.group.add(at(rule, 10, 0, 1.5));
  town.reset = () => clock(0);

  // bathroom: mirror hole over the sink, mirrored room behind it
  const BH = [-3.4, 1.4, 3.6, 7.8];   // mirror hole x0, x1, y0, y1
  const bath = shell({ floorTex: TEX.checker('#ffffff', '#9fd6d0'), wallColor: '#d9f1f3', alcoveColor: '#d9f1f3', trim: '#7cc2b4', hole: BH, alcove: 10, w: 26, d: 20 });
  bath.light = 'dim';
  const sinkF = () => grp(at(counter(6, '#ffffff', '#7cc2b4'), 0, 0, 0), at(box(2, 0.3, 1.2, '#eef3f6', 0.1), 0, 3.35, 0.1), at(box(0.25, 0.9, 0.25, '#b9c0c8'), 0, 3.8, -0.5), at(box(0.25, 0.25, 0.7, '#b9c0c8'), 0, 4.15, -0.25));
  const towel = (c, x) => grp(at(box(1.8, 0.12, 0.12, '#b9c0c8'), x, 6.6, -5.8), at(box(1.6, 2.6, 0.18, c, 0.05), x, 5.3, -5.75));
  bath.group.add(at(sinkF(), -1, 0, -5.1), towel('#f2b01e', 6.5), at(box(5, 2.2, 3, '#ffffff', 0.4), 9.5, 1.1, -3.4), at(plant(), -9, 0, -4.6), at(sign('12:01', 2.2, 1, { bg: '#121216', fg: '#ff3b30', glowing: true }), -8, 9.4, -5.8));
  // mirrored copies inside the alcove (z' = 2*back - z)
  bath.alcove.add(at(sinkF(), -1, 0, -6.9 - 0.3, Math.PI), at(towel('#f2b01e', 6.5), 0, 0, -12.6 + 0.3), at(plant(), -9, 0, -7.4));
  const bMirror = mirrorPane(bath.group, BH[0], BH[1], BH[2], BH[3], -6);

  // bedroom: door in the back wall (hole + pivoting panel), standing mirror, bed
  const DH = [6.2, 10.0, 0, 8.0];
  const bedr = shell({ floorTex: TEX.wood('#b98552'), tile: 6, wallColor: '#b9c9ef', alcoveColor: '#4a4f66', alcoveFloor: TEX.wood('#7a5a3a'), ceiling: '#8f97ad', hole: DH, alcove: 9, w: 30, d: 22 });
  bedr.light = 'night';
  const doorPanel = grp(at(box(3.7, 7.9, 0.25, '#8a5a34'), 1.85, 3.95, 0), at(box(0.3, 0.3, 0.4, '#e2c25a'), 3.2, 4, 0.2)); const doorPivot = grp(doorPanel); doorPivot.position.set(DH[0], 0, -6.1);
  bedr.group.add(doorPivot, at(box(0.3, 8.3, 0.5, '#f4efe6'), DH[0] - 0.15, 4.15, -6), at(box(0.3, 8.3, 0.5, '#f4efe6'), DH[1] + 0.15, 4.15, -6), at(box(4.1, 0.3, 0.5, '#f4efe6'), (DH[0] + DH[1]) / 2, 8.15, -6));
  bedr.alcove.add(at(lightPanel(3, 1.2), 8, 12.8, -10), at(box(2, 9, 0.3, '#6a4a2e'), 3, 4.5, -15.1));
  bedr.group.add(at(bed('#2f7de1'), -9, 0, -1.2), at(rug(9, 6, '#7b6fc4'), 1, 0, 3), at(bookshelf(4, 6), 13, 0, -5), at(sign(['GAME', 'ON'], 3, 3, { bg: '#ffcf3f', fg: '#3a2a00' }), -9, 8.6, -5.85), at(desk('#f4efe6'), 12, 0, 3));
  // standing mirror leaning on the back wall
  const smG = grp(at(box(0.3, 1, 1.4, '#6a4a2e'), -1.5, 0.5, 0), at(box(0.3, 1, 1.4, '#6a4a2e'), 1.5, 0.5, 0)); bedr.group.add(at(smG, -1.5, 0, -5.2));
  const sBack = at(box(3.1, 6.4, 0.2, '#1f2a4a'), -1.5, 4.2, -5.65); sBack.castShadow = false; bedr.group.add(sBack);
  const sMirror = mirrorPane(bedr.group, -2.9, -0.1, 1.2, 7.2, -5.5, { frame: '#6a4a2e', tint: '#9fb8ff', opacity: 0.35, seed: 8 });
  const sheet = box(3.4, 3.8, 0.12, '#f4f4f0', 0.05); sheet.visible = false; bedr.group.add(sheet); PRE.push(() => { sheet.visible = false; });
  bedr.reset = () => { doorPivot.rotation.y = 0; };

  // living room: tall wall mirror (hole) at x 4..9; the hero is trapped behind it at the end
  const LH = [4, 9, 1.4, 9.4];
  const living = shell({ floorTex: TEX.wood('#c98f52'), tile: 6, wallColor: '#f6e4c8', alcoveColor: '#e8d4b4', ceiling: '#e2d8c6', hole: LH, alcove: 8, w: 34, d: 24, trim: '#ffffff' });
  living.light = 'night';
  living.group.add(at(sofa('#e8734f'), -6, 0, -3.6), at(rug(11, 6, '#9fd3c7'), -6, 0, 2), at(tv(), 14, 0, 1, -Math.PI / 2), at(plant(), -14, 0, -4.6), at(sign(['HOME', 'SWEET', 'HOME'], 3, 3, { bg: '#fff', fg: '#e8632b', border: '#b9783f' }), -6, 9, -5.85));
  living.alcove.add(at(sofa('#e8734f'), -6, 0, -8.4 - 0.3, Math.PI), at(plant(), 14, 0, -7.4));
  const lMirror = mirrorPane(living.group, LH[0], LH[1], LH[2], LH[3], -6, { frame: '#c9a24a', seed: 3 });
  const table = grp(at(box(6, 0.3, 3.2, '#b9783f', 0.06), 0, 2.7, 0), ...[[-2.7, -1.3], [2.7, -1.3], [-2.7, 1.3], [2.7, 1.3]].map(p => at(box(0.25, 2.6, 0.25, '#8a5a34'), p[0], 1.3, p[1])),
    at(box(1.2, 0.2, 1.2, '#ffffff', 0.08), -1.4, 2.95, 0.3), at(box(1.2, 0.2, 1.2, '#ffffff', 0.08), 1.4, 2.95, 0.3), at(box(0.6, 0.5, 0.6, '#ffd23f', 0.05), -1.4, 3.3, 0.3), at(box(0.5, 0.8, 0.5, '#ffffff', 0.05), 0, 3.4, -0.6));
  table.visible = false; living.group.add(at(table, -5, 0, 3.5)); PRE.push(() => { table.visible = false; });

  // stairwell: dark steps climbing to the left, a landing up top
  const stairs = { group: grp(at(floor(60, 30, TEX.wood('#8a6a46'), 6), 0, 0, 5), at(box(60, 26, 0.3, '#5a6286'), 0, 13, -6), sky('#0a1020', '#1a2140')), light: 'night' };
  for (let i = 0; i < 9; i++) stairs.group.add(at(box(1.6, 0.9 * (i + 1), 5, i % 2 ? '#7a5a3a' : '#6e5236'), 8 - i * 1.6, 0.45 * (i + 1), -2.5));
  stairs.group.add(at(box(8, 8.1, 5, '#6e5236'), -10.4, 4.05, -2.5), at(box(14.4, 0.3, 0.3, '#c9a24a'), 1.6, 6.1, 0.3, 0), at(lightPanel(2.4, 1.2), -10, 18, -2));
  const rail = stairs.group.children[stairs.group.children.length - 2]; rail.rotation.z = Math.atan2(8.1, 14.4); rail.position.y = 7.4;
  const stepY = x => Math.max(0, Math.min(8.1, Math.ceil((8.8 - x) / 1.6) * 0.9));

  // street for mom
  const momSt = town;

  // ── cast
  const OPT = {
    me: { seed: 1, skin: 'light', hair: 'short', hairColor: '#2a1a12', top: 'hoodie', topColor: '#2f7de1', bottom: 'jeans', bottomColor: '#3a4f7a' },
    mom: { seed: 2, skin: 'fair', hair: 'long', hairColor: '#7a4a2e', top: 'cardigan', topColor: '#f4f1ea', inner: '#c0392b', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a4a6b', shoe: '#2a2a30', sole: '#111' },
    nate: { seed: 4, skin: 'tan', hair: 'buzz', hairColor: '#2a1a10', top: 'vest', topColor: '#f2b01e', sleeves: 'long', bottom: 'cargo', bottomColor: '#5b5f44', shoe: '#6b4a2a' },
    lady: { seed: 5, skin: 'deep', hair: 'bob', hairColor: '#17110f', top: 'sweater', topColor: '#7b3fc4', sleeves: 'long', bottom: 'skirt', bottomColor: '#22262b' },
    kid: { seed: 6, skin: 'light', hair: 'spiky', hairColor: '#e8632b', top: 'stripes', topColor: '#f4f4f4', bottom: 'jeans', bottomColor: '#274b8f', height: 0.8 },
  };
  const cast = set => {
    const c = {}; for (const [k, o] of Object.entries(OPT)) { c[k] = makeAvatar(o); set.group.add(c[k].root); }
    c.copy = makeAvatar(OPT.me); set.group.add(c.copy.root);          // the reflection / the thing at the door
    c.nateR = makeAvatar(OPT.nate); set.group.add(c.nateR.root);
    const ph = phone(); ph.visible = false; c.me.handR.add(at(ph, -0.1, 0.1, 0.55)); ph.rotation.y = -Math.PI / 2; PRE.push(() => { ph.visible = false; }); c.ph = ph;
    const mph = phone(); mph.visible = false; c.mom.handR.add(at(mph, -0.1, 0.1, 0.55)); mph.rotation.y = -Math.PI / 2; PRE.push(() => { mph.visible = false; }); c.mph = mph;
    return { ...c, sp: makeSparkles(set.group), puff: makePuff(set.group), bang: makeEmote(set.group, '!'), q: makeEmote(set.group, '?', '#2f7de1'), dots: makeEmote(set.group, '...', '#2f7de1') };
  };
  const T = cast(town), B = cast(bath), R = cast(bedr), L = cast(living), S = cast(stairs);
  const bigPhone2 = phone(['MOM', 'calling']); bigPhone2.scale.setScalar(2.2); bigPhone2.visible = false; bedr.group.add(bigPhone2); PRE.push(() => { bigPhone2.visible = false; });
  const PHONE = { aR: [128, -32] };
  // reflection helper: a copy standing at the mirrored z, facing the other way
  const mirrorZ = (z, back = -6) => 2 * back - z - 0.3;
  let shatterT = 99;
  const glitch = (av, t, amt = 1) => { const f = Math.floor(t * 14); av.setFace(['creep', 'stare', 'scream', 'blank', 'creep', 'stare'][f % 6]); av.root.position.x += Math.sin(t * 97) * 0.15 * amt; av.head.rotation.z += Math.sin(t * 71) * 0.25 * amt; };
  const flash = (lt, t0) => { const d = lt - t0; return d < 0 ? 0 : Math.max(0, 1 - d / 0.25) * 0.85; };

  // ───────── HOOK: the town rule
  shot({ line: 'In this town,', set: town, sfx: [['whoosh', 0]], cam: { pos: [2, 4.4, 24], look: [0, 6.4, 0], fov: 60, blur: 0.1, push: 0.02 },
    act(lt, c) { T.nate.reset().place(-3 + lt * 4.5, 3.5, Math.PI / 2).walk(c.t).setFace('neutral'); T.lady.reset().place(6, 1, -0.5).setFace('worried').idle(c.t); } });
  shot({ line: "there's one rule everyone follows.", set: town, sfx: [['thud', 'rule']], cam: { pos: [12.5, 5.2, 17], look: [11, 4.6, 1.5], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { T.lady.reset().place(6.6, 3.2, 0.5).setFace('serious').idle(c.t); T.kid.reset().place(13.6, 3.4, -0.5).setFace('worried').pose('shy').idle(c.t); T.nate.reset().place(16.5, 3, -0.7).setFace('serious').idle(c.t);
      if (lt > c.w('follows')) for (const a of [T.lady, T.kid, T.nate]) a.head.rotation.x = 0.25 * Math.abs(Math.sin((lt - c.w('follows')) * 9)); } });
  shot({ line: 'NEVER look in a mirror', set: town, sfx: [['thud', 'never', 1.2], ['tick', 'mirror']], cam: { pos: [10, 6.2, 9.6], look: [10, 6.2, 1.5], fov: 58, blur: 0.5, push: 0.04 } });
  shot({ line: 'after midnight.', set: town, sfx: [['tick', 'after'], ['thud', 'midnight']], cam: { pos: [-5.6, 9.8, 9.8], look: [-6, 10.1, 1.5], fov: 58, blur: 0.6, push: 0.04 },
    act(lt, c) { clock(lt < c.w('midnight') ? 0 : 1); } });
  shot({ line: 'Because at exactly twelve-oh-one,', set: town, sfx: [['tick', 'exactly'], ['tick', 'twelve-oh-one'], ['thud', 'twelve-oh-one', 0.8]], cam: { pos: [-5.9, 9.9, 9.0], look: [-6, 10.1, 1.5], fov: 58, blur: 0.6, push: 0.06, roll: -4 },
    act(lt, c) { clock(lt < c.w('twelve-oh-one') ? 1 : 2); } });
  shot({ line: 'your reflection stops copying you.', set: bath, sfx: [['pop', 'stops', 0.7]], cam: { pos: [-6, 5.4, 2.5], look: [-0.5, 5.0, -9.7], fov: 56, blur: 0.25, push: 0.03 },
    act(lt, c) { const ts = c.w('stops'); B.nate.reset().place(-0.5, -2.6, Math.PI).setFace('smile');
      B.nateR.reset().place(-0.5, mirrorZ(-2.6), 0).setFace(lt < ts + 0.4 ? 'smile' : 'creep');
      const wave = Math.sin(c.t * 10) * 0.35; B.nate.pose('wave'); B.nate.armR.rotation.z += wave;
      if (lt < ts) { B.nateR.pose({ aL: [165, 28] }); B.nateR.armL.rotation.z -= wave; } else B.nateR.pose('idle'); } });

  // ───────── LAST NIGHT: the bathroom
  shot({ line: 'Last night, I forgot.', set: bedr, sfx: [['tick', 'forgot']], cam: frame(-3, 2.5, { size: 'medium', side: 16 }),
    act(lt, c) { R.me.reset().place(-3, 2.5, 0.3).setFace(lt < c.w('forgot') ? 'sleepy' : 'neutral').idle(c.t); if (lt < c.w('forgot')) R.me.pose('cheer'); else R.me.setFace('shock').pose('think'); } });
  shot({ line: 'I walked into my bathroom', set: bath, cam: { pos: [1, 6, 15], look: [2, 4, -2], fov: 60, blur: 0.15, push: 0.02 },
    act(lt, c) { B.me.reset().place(9 - lt * 4.6, -0.5, -Math.PI / 2 - 0.25).walk(c.t, 0.9).setFace('sleepy'); } });
  shot({ line: 'and looked in the mirror.', set: bath, cam: { pos: [-0.5, 5.0, -7.4], look: [-0.5, 4.8, -2.6], fov: 54, blur: 0.25, push: 0.03 },
    act(lt, c) { B.me.reset().place(-0.5, -2.6, 0).setFace(lt < c.w('mirror') ? 'sleepy' : 'neutral').idle(c.t); B.me.root.rotation.y = Math.PI; } });
  shot({ line: 'Everything seemed normal.', set: bath, cam: { pos: [-6, 5.4, 2.5], look: [-0.5, 5.0, -9.7], fov: 56, blur: 0.25, push: 0.03 },
    act(lt, c) { B.me.reset().place(-0.5, -2.6, Math.PI).setFace('smile').idle(c.t); B.copy.reset().place(-0.5, mirrorZ(-2.6), 0).setFace('smile');
      const sway = Math.sin(c.t * 2.2) * 0.12; B.me.head.rotation.y = sway; B.copy.head.rotation.y = -sway; } });
  shot({ line: 'Until I raised my right hand.', set: bath, sfx: [['whoosh', 'raised', 0.5]], cam: { pos: [-6.4, 5.8, 3.2], look: [-0.5, 5.4, -9.7], fov: 58, blur: 0.2, push: 0.02 },
    act(lt, c) { const k = E.out(remap(lt, c.w('raised'), c.w('raised') + 0.35)); B.me.reset().place(-0.5, -2.6, Math.PI).setFace(k < 1 ? 'neutral' : 'sus').pose({ aR: [170, 12] }, k);
      B.copy.reset().place(-0.5, mirrorZ(-2.6), 0).setFace('neutral'); } });
  shot({ line: "My reflection didn't move.", set: bath, sfx: [['thud', 'move', 1.2]], cam: { pos: [0.3, 5.0, -4.2], look: [-0.5, 4.8, -9.7], fov: 54, blur: 0.4, push: 0.05 },
    act(lt, c) { B.copy.reset().place(-0.5, mirrorZ(-2.6), 0).setFace('stare'); } });
  shot({ line: 'Instead, it slowly smiled.', set: bath, sfx: [['tick', 'slowly'], ['pop', 'smiled', 0.8]], cam: { pos: [-0.1, 5.0, -5.2], look: [-0.5, 4.8, -9.7], fov: 50, blur: 0.5, push: 0.08 },
    act(lt, c) { B.copy.reset().place(-0.5, mirrorZ(-2.6), 0).setFace(lt < c.w('smiled') ? 'stare' : 'creep'); B.copy.head.rotation.z = 0.15 * remap(lt, c.w('slowly'), c.w('smiled')); } });

  // ───────── THE CALL
  shot({ line: 'I ran downstairs', set: living, sfx: [['whoosh', 0]], cam: lt => frame(15 - lt * 10, 3, { size: 'full', side: 20, push: 0 }),
    act(lt, c) { L.me.reset().place(15 - lt * 10, 3, -Math.PI / 2).run(c.t).setFace('scream'); } });
  shot({ line: 'and called the police.', set: living, sfx: [['tick', 'called'], ['tick', 'police']], cam: frame(0, 3, { size: 'close', side: 30 }),
    act(lt, c) { const k = remap(lt, 0, c.w('called') + 0.1); L.me.reset().place(0, 3, 0.2).pose(PHONE, k).setFace('worried').idle(c.t); L.ph.visible = true; if (lt > c.w('police')) L.me.setFace('say').talk(c.t); } });
  shot({ line: 'They told me to cover every mirror', set: living, sfx: [['pop', 'cover', 0.7]], cam: frame(0, 3, { size: 'face', side: 22, push: 0.05 }),
    act(lt, c) { L.me.reset().place(0, 3, -0.1).pose(PHONE).setFace(lt < c.w('cover') ? 'worried' : 'shock').idle(c.t); L.ph.visible = true; L.bang.at(lt - c.w('cover'), L.me, 1.5); } });
  shot({ line: 'in my house immediately.', set: living, sfx: [['thud', 'immediately']], cam: { pos: [10.5, 5.4, 6], look: [6, 5, -9], fov: 58, blur: 0.2, push: 0.05 },
    act(lt, c) { L.me.reset().place(4.6, 1, Math.PI + 0.5).pose(PHONE).setFace('worried'); L.ph.visible = true; L.copy.reset().place(4.6, mirrorZ(1), -0.5).pose({ aL: [150, -14] }).setFace('worried'); } });
  shot({ line: 'But before I could,', set: bedr, cam: { pos: [3.5, 5.2, 9], look: [-1.5, 4.2, -4.5], fov: 58, blur: 0.2, push: 0.03 },
    act(lt, c) { R.me.reset().place(1.2 - lt * 0.8, 1.2, -2.6).pose('carry').setFace('worried').walk(c.t, 0.6, 16); sheet.visible = true; const p = R.me.root.position; sheet.position.set(p.x - 1.8, 4.1, p.z - 0.9); sheet.rotation.y = -2.6 + Math.PI; } });
  shot({ line: 'my phone rang.', set: bedr, sfx: [['ring', 'phone']], cam: frame(0.6, 1.2, { size: 'close', side: 22 }),
    act(lt, c) { R.me.reset().place(0.6, 1.2, -0.6).pose('idle').setFace(lt < c.w('rang') ? 'worried' : 'shock').idle(c.t); 
      if (lt >= c.w('rang')) { R.me.pose('idle', 1); R.bang.at(lt - c.w('rang'), R.me, 1.4); R.me.hip.position.x = Math.sin(c.t * 60) * 0.04; } } });
  shot({ line: 'It was my mom.', set: bedr, sfx: [['ring', 0, 0.7]], cam: { pos: [1.2, 5.4, 6.2], look: [1, 4.9, 2.4], fov: 52, blur: 0.8, push: 0.04 },
    act(lt, c) { R.me.reset().place(1, 0.4, 0).pose({ aR: [70, -10], aL: [70, -10] }).setFace('worried').idle(c.t); bigPhone2.visible = true; bigPhone2.position.set(1 + Math.sin(c.t * 70) * 0.03, 4.4, 2.3); bigPhone2.rotation.set(-0.15, 0, Math.sin(c.t * 50) * 0.03); } });
  shot({ line: 'She whispered,', set: momSt, light: 'night', cam: frame(-1.5, 5, { size: 'close', side: 26 }),
    act(lt, c) { T.mom.reset().place(-1.5, 5, 0.3).pose(PHONE).setFace('worried').idle(c.t); T.mph.visible = true; T.mom.head.rotation.y -= 0.25; } });
  shot({ line: '"Whatever you do,', set: momSt, cam: frame(-1.5, 5, { size: 'face', side: 24, push: 0.06 }),
    act(lt, c) { T.mom.reset().place(-1.5, 5, 0.1).pose(PHONE).setFace('say').talk(c.t, 0.4).idle(c.t); T.mph.visible = true; } });
  shot({ line: "don't let the person outside your bedroom see you.\"", set: bedr, sfx: [['thud', 'outside', 0.6], ['tick', 'see']], cam: frame(0.6, 1.2, { size: 'face', side: 24, push: 0.05 }),
    act(lt, c) { R.me.reset().place(0.6, 1.2, -0.2).pose(PHONE).setFace(lt < c.w('outside') ? 'worried' : 'shock', { lx: lt > c.w('bedroom') ? 1 : 0 }).idle(c.t, 0.5); R.ph.visible = true; } });
  shot({ line: 'I froze.', set: bedr, sfx: [['thud', 'froze', 1.2]], cam: frame(0.6, 1.2, { size: 'close', side: 30, low: 0.3 }),
    act(lt, c) { R.me.reset().place(0.6, 1.2, -0.2).pose(PHONE).setFace(lt < c.w('froze') ? 'worried' : 'scream'); R.ph.visible = true; } });
  shot({ line: 'Because I was home alone.', set: bedr, cam: { pos: [0, 11, 16], look: [1, 2, -1], fov: 62, blur: 0.15, push: 0.02 },
    act(lt, c) { R.me.reset().place(0.6, 1.2, -0.2).pose(PHONE).setFace('worried').idle(c.t, 0.3); R.ph.visible = true; R.dots.at(lt - c.w('alone'), R.me, 2); } });

  // ───────── THE VISITOR
  shot({ line: 'Then I heard footsteps', set: stairs, sfx: [['step', 'heard'], ['step', 'footsteps'], ['step', 'footsteps', 0.9]], cam: { pos: [14.5, 1.6, 5.5], look: [10, 1.4, -2.5], fov: 58, blur: 0.4, push: 0.03 },
    act(lt, c) { const x = 11 - lt * 2.2; S.copy.reset().place(x, -2.5, -Math.PI / 2, stepY(x)).walk(c.t, 0.7).setFace('stare'); } });
  shot({ line: 'coming up the stairs.', set: stairs, sfx: [['step', 0], ['step', 'up'], ['step', 'stairs']], cam: { pos: [6, 6.5, 14], look: [4, 5.5, -2], fov: 60, blur: 0.15, push: 0.02 },
    act(lt, c) { const x = 7 - lt * 3; S.copy.reset().place(x, -2.5, -Math.PI / 2, stepY(x)).walk(c.t, 0.7).setFace('stare'); } });
  shot({ line: 'My bedroom door slowly opened.', set: bedr, sfx: [['creak', 'slowly']], cam: { pos: [3.5, 5.2, 8], look: [8, 4.4, -6], fov: 58, blur: 0.25, push: 0.05 },
    act(lt, c) { doorPivot.rotation.y = 1.5 * E.inOut(remap(lt, c.w('slowly'), c.d)); R.me.reset().place(1, 1.2, 0.9).setFace('scream').idle(c.t, 0.3); R.ph.visible = true; R.me.pose(PHONE); } });
  shot({ line: 'And standing there...', set: bedr, sfx: [['thud', 'there']], cam: { pos: [5, 4, 9], look: [8.1, 4.2, -8], fov: 58, blur: 0.25, push: 0.03 },
    act(lt, c) { doorPivot.rotation.y = 1.5; R.copy.reset().place(8.1, -8.2, 0).setFace('stare'); } });
  shot({ line: 'Was me.', set: bedr, sfx: [['pop', 'me'], ['thud', 'me', 0.8]], cam: frame(8.1, -8.2, { size: 'close', side: -6, push: 0.04 }),
    act(lt, c) { doorPivot.rotation.y = 1.5; R.copy.reset().place(8.1, -8.2, 0).setFace('stare'); } });
  shot({ line: 'Same clothes.', set: bedr, cam: { pos: [7.4, 3.6, -3], look: [8.1, 3.2, -8.2], fov: 56, blur: 0.4, to: { pos: [7.4, 2.2, -3], look: [8.1, 2.0, -8.2] } },
    act(lt, c) { doorPivot.rotation.y = 1.5; R.copy.reset().place(8.1, -8.2, 0).setFace('stare'); } });
  shot({ line: 'Same face.', set: bedr, cam: frame(8.1, -8.2, { size: 'face', side: 4, push: 0.06 }),
    act(lt, c) { doorPivot.rotation.y = 1.5; R.copy.reset().place(8.1, -8.2, 0).setFace('neutral'); } });
  shot({ line: 'But something was wrong.', set: bedr, sfx: [['tick', 'wrong'], ['thud', 'wrong', 0.8]], cam: frame(8.1, -8.2, { size: 'face', side: -6, push: 0.09 }),
    act(lt, c) { doorPivot.rotation.y = 1.5; R.copy.reset().place(8.1, -8.2, 0).setFace(lt < c.w('wrong') ? 'neutral' : 'stare'); if (lt > c.w('wrong') && Math.floor(c.t * 8) % 5 === 0) glitch(R.copy, c.t, 0.4); } });
  shot({ line: 'It smiled and said...', set: bedr, sfx: [['pop', 'smiled', 0.8]], cam: frame(8.1, -8.2, { size: 'close', side: 10, low: 0.3 }),
    act(lt, c) { doorPivot.rotation.y = 1.5; R.copy.reset().place(8.1, -8.2, 0).setFace(lt < c.w('smiled') ? 'stare' : 'creep').idle(c.t, 0.2); } });
  shot({ line: '"Finally.', set: bedr, cam: frame(8.1, -8.2, { size: 'face', side: -8, low: 0.35, push: 0.05 }),
    act(lt, c) { doorPivot.rotation.y = 1.5; R.copy.reset().place(8.1, -8.2, 0).setFace(lt < c.d - 0.25 ? 'say' : 'creep').talk(c.t, 0.5); } });
  shot({ line: 'I get to live your life."', set: bedr, sfx: [['thud', 'life', 1.2]], cam: { pos: [3, 4.6, 8], look: [5.5, 3.8, -3], fov: 58, blur: 0.2, push: 0.02 },
    act(lt, c) { doorPivot.rotation.y = 1.5; const k = remap(lt, 0, c.d); R.copy.reset().place(8.1 - k * 3, -6.5 + k * 4.2, -0.6).walk(c.t, 0.6).setFace(lt < c.w('life') ? 'say' : 'creep'); if (lt < c.w('life')) R.copy.talk(c.t, 0.5);
      R.me.reset().place(1 - k * 1.5, 2 + k * 1.2, 2.3).setFace('scream').pose({ aL: [60, 30], aR: [60, 30] }); R.ph.visible = false; } });

  // ───────── SHATTER
  shot({ line: 'Then every mirror in the house shattered.', set: bath, sfx: [['shatter', 'shattered'], ['thud', 'shattered', 1.2]], cam: { pos: [1.2, 5.4, 1.5], look: [-1, 5.4, -6], fov: 60, blur: 0.2, push: 0.03 },
    flash(lt) { return flash(lt, shatterT); },
    act(lt, c) { const ts = shatterT = c.w('shattered'); B.copy.reset().place(-0.5, mirrorZ(-2.6), 0).setFace('creep').idle(c.t, 0.2); if (lt >= ts + 0.1) B.copy.root.visible = false; if (lt > c.w('every')) bMirror.cracked(); bMirror.shatter(lt - ts); } });
  // ───────── MORNING
  shot({ line: 'And the next morning...', set: living, light: 'morning', sfx: [['whoosh', 0, 0.6]], cam: { pos: [-5, 6, 16], look: [-5, 3.6, 2], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { table.visible = true; L.mom.reset().place(-1.5, 3.2, -0.8).setFace('happy').idle(c.t); L.copy.reset().place(-8.4, 3.0, 0.4).setFace('grin').idle(c.t); } });
  shot({ line: 'Nobody remembered', set: living, light: 'morning', sfx: [['pop', 'remembered', 0.6]], cam: { pos: [-4.2, 5.4, 10], look: [-4.8, 4.4, 2.6], fov: 58, blur: 0.35, push: 0.03 },
    act(lt, c) { table.visible = true; L.mom.reset().place(-3.6, 2.4, -1.4).pose('hug', 0.7).setFace('love').idle(c.t); L.copy.reset().place(-6.2, 2.4, 1.2).pose('hug', 0.7).setFace(lt < c.w('remembered') ? 'happy' : 'creep').idle(c.t);
      if (lt > c.w('remembered')) L.copy.head.rotation.y = 0.9 * remap(lt, c.w('remembered'), c.w('remembered') + 0.2); } });
  shot({ line: 'I ever existed.', set: living, light: 'morning', sfx: [['thud', 'ever'], ['thud', 'existed'], ['tick', 'existed']], cam: { pos: [6.5, 5.2, 3.2], look: [6.5, 5.0, -9], fov: 56, blur: 0.25, push: 0.07 },
    act(lt, c) { lMirror.cracked(); L.me.reset().place(6.5, -7.4, 0).pose({ aL: [150, 22], aR: [150, 22] }).setFace('cry'); const hit = Math.abs(Math.sin(c.t * 7)); L.me.root.position.z += hit * 0.25; L.me.head.rotation.x = 0.08; } });
});
