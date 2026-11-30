// story.js: "In this town, everyone who turns 18 must choose between two pills."
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import * as THREE from 'three';
import { start, shot, frame, LIGHTS } from './core.js';
import { makeAvatar, FACES } from './avatar.js';
import { SETS, room, TEX, floor, building, sky, lampPost, tree, bush, bunting, table, plant } from './sets.js';
import { makeSparkles, makeBulb, makePuff, makeEmote, grow } from './fx.js';
import { remap, E, lerp, clamp, box, at, grp, sign, glow, mat, rng, PRE } from './util.js';

FACES.stare = ['round', 'none', 'line'];
FACES.creep = ['round', 'none', 'grin'];
FACES.dead = ['blank', 'none', 'line'];
LIGHTS.square = { amb: 1.15, hemi: 0.85, sun: 1.35, dir: [9, 13, 10], sunColor: '#ffd49a', bg: '#f0b27a', exposure: 1.0 };
LIGHTS.dusk = { amb: 0.85, hemi: 0.6, sun: 1.0, dir: [9, 11, 10], sunColor: '#ff9f7a', bg: '#6a4a7a', exposure: 0.98 };
LIGHTS.stage = { amb: 0.55, hemi: 0.35, sun: 2.0, dir: [2, 20, 8], sunColor: '#ffffff', bg: '#1d1030', exposure: 1.0 };
LIGHTS.grave = { amb: 0.8, hemi: 0.6, sun: 0.95, dir: [-8, 16, 8], sunColor: '#a9bcff', bg: '#141c36', exposure: 1.0 };
LIGHTS.gloom = { amb: 1.0, hemi: 0.8, sun: 0.7, dir: [-6, 18, 10], sunColor: '#d8dee8', bg: '#9aa5b5', exposure: 0.98 };

// ── props
const pillMat = c => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.45 });
function pill(color, r = 0.32, len = 0.75) {
  const g = grp(), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 20), pillMat(color)); m.rotation.z = Math.PI / 2; m.castShadow = true; g.add(m);
  const hi = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.25, len * 0.8, 4, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 })); hi.rotation.z = Math.PI / 2; hi.position.set(0, r * 0.62, r * 0.45); g.add(hi);
  return g;
}
function cushion() { // velvet cushion with both pills
  const g = grp(at(box(2.6, 0.42, 1.7, '#7a1640', 0.2), 0, 0, 0)); for (const [x, z] of [[-1.2, -0.75], [1.2, -0.75], [-1.2, 0.75], [1.2, 0.75]]) g.add(at(box(0.22, 0.22, 0.22, '#e8b923', 0.08), x, 0, z));
  const red = at(pill('#ff2a2a'), -0.6, 0.5, 0.05), blue = at(pill('#2f7dff'), 0.6, 0.5, 0.05); g.add(red, blue); g.red = red; g.blue = blue; return g;
}
function tombstone(text = 'R.I.P.', h = 3) { return grp(at(box(2.2, h, 0.6, '#9aa0aa', 0.35), 0, h / 2, 0), at(sign(text, 1.7, 0.8, { bg: '#9aa0aa', fg: '#3b3f47' }), 0, h * 0.62, 0.31), at(box(2.6, 0.3, 1, '#7d828c'), 0, 0.15, 0)); }
function deadTree() { const g = grp(at(box(0.8, 8, 0.8, '#3b2a20'), 0, 4, 0)); for (const [y, a, l] of [[5.5, 0.7, 3.4], [6.6, -0.8, 3], [4.4, -0.6, 2.4], [7.4, 0.3, 2.2]]) { const b = box(l, 0.35, 0.35, '#3b2a20'); b.position.set(Math.cos(a) * l * 0.45 * Math.sign(a), y + Math.abs(a) * 0.8, 0); b.rotation.z = a; g.add(b); } return g; }
function fence(w = 60) { const g = grp(at(box(w, 0.25, 0.2, '#1a1a1f'), 0, 3.2, 0), at(box(w, 0.25, 0.2, '#1a1a1f'), 0, 1, 0)); for (let x = -w / 2; x <= w / 2; x += 1.2) g.add(at(box(0.18, 3.8, 0.18, '#1a1a1f'), x, 1.9, 0)); return g; }
function topHat() { const g = grp(); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.1, 24), mat('#141418')); c.position.y = 1.72; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.08, 28), mat('#141418')); b.position.y = 1.18; const band = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.51, 0.2, 24), mat('#b8202f')); band.position.y = 1.3; c.castShadow = b.castShadow = true; g.add(c, b, band); return g; }
function crown() { const g = grp(); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.4, 24, 1, true), new THREE.MeshLambertMaterial({ color: '#f5c518', emissive: '#a07000', emissiveIntensity: 0.5, side: THREE.DoubleSide })); c.position.y = 1.32; g.add(c); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, k = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.4, 6), mat('#f5c518')); k.position.set(Math.sin(a) * 0.58, 1.7, Math.cos(a) * 0.58); g.add(k); } return g; }

start(() => {
  // ── TOWN SQUARE: town hall at the back, fountain, bunting, lamp posts
  const square = { group: grp(sky('#ff9e6b', '#ffd9a8'), at(floor(200, 80, TEX.grass('#5fae4a'), 6), 0, -0.03, -20), at(floor(60, 34, TEX.checker('#e9dcc4', '#d6c4a4'), 3), 0, 0.01, 0)), light: 'square' };
  const hall = building(34, 20, 12, '#f1e6d2', { sign: 'TOWN HALL', signFg: '#7a1640', signBg: '#fff7e6', windows: [5, 3], doorColor: '#7a1640', signY: 9.6 });
  square.group.add(at(hall, 0, 0, -20), at(building(16, 13, 10, '#f8c5c7', { sign: 'BAKERY', signFg: '#e84b6a', awning: '#e84b6a', windows: [2, 2], doorColor: '#e84b6a' }), -27, 0, -15), at(building(16, 15, 10, '#bfe3ff', { sign: 'PHARMACY', signFg: '#2f7de1', awning: '#2f7de1', windows: [2, 2], doorColor: '#2f7de1' }), 27, 0, -15));
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 1.4, 32), mat('#cfc6b8')); basin.position.set(0, 0.7, -8); basin.castShadow = true;
  const water = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.1, 32), glow('#7fd0ff', 1.1)); water.position.set(0, 1.42, -8);
  const spout = at(box(0.8, 3.4, 0.8, '#cfc6b8', 0.2), 0, 2.4, -8);
  square.group.add(basin, water, spout, at(bunting(44, ['#ff2a2a', '#2f7dff', '#ffffff']), 0, 12.5, -6), at(lampPost(), -12, 0, -4), at(lampPost(), 12, 0, -4), at(tree(10), -19, 0, -6), at(tree(10), 19, 0, -6));
  square.group.add(at(sign(['HAPPY 18TH', 'CHOOSE WISELY'], 9, 2.6, { bg: '#7a1640', fg: '#ffe9a8' }), 0, 15.5, -13.7));
  const rule = grp(at(box(4.6, 6.2, 0.8, '#8d8f99', 0.3), 0, 3.1, 0), at(sign(['THE', 'RULE'], 3.6, 2.2, { bg: '#8d8f99', fg: '#2a2c33' }), 0, 4.6, 0.42), at(sign('NEVER BREAK IT', 3.8, 0.9, { bg: '#b8202f', fg: '#fff' }), 0, 2.4, 0.42));
  square.group.add(at(rule, 10, 0, -9, -0.3));
  const held = cushion(); square.group.add(held); held.visible = false; PRE.push(() => { held.visible = false; });
  const holdPill = (av, dist = 2.0, y = 3.35) => { const p = av.root.position, ry = av.root.rotation.y; held.visible = true; held.position.set(p.x + Math.sin(ry) * dist, y, p.z + Math.cos(ry) * dist); held.rotation.y = ry; };

  // ── PILL STAGE: dark void, velvet cushion on a pedestal, under a hard spotlight
  const stage = { group: grp(at(floor(80, 80, TEX.concrete('#2a1e3a'), 6), 0, 0, 0)), light: 'stage' };
  const ped = grp(at(box(3.4, 3, 2.4, '#e8dcc8', 0.2), 0, 1.5, 0), at(box(3.9, 0.4, 2.9, '#e8b923', 0.1), 0, 3.15, 0)); const shown = cushion(); at(shown, 0, 3.55, 0); stage.group.add(ped, shown);
  const ring = new THREE.Mesh(new THREE.CircleGeometry(4.5, 40), new THREE.MeshBasicMaterial({ color: '#ffe8b0', transparent: true, opacity: 0.18 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; stage.group.add(ring);
  stage.reset = () => { shown.red.rotation.set(0, 0, 0); shown.blue.rotation.set(0, 0, 0); shown.red.scale.setScalar(1); shown.blue.scale.setScalar(1); shown.red.position.y = shown.blue.position.y = 0.5; };

  // ── DREAM HOUSE: mansion, sports car, gold coins raining
  const dream = { group: grp(sky('#3fa9f5', '#bfe8ff'), at(floor(200, 120, TEX.grass('#5cc04c'), 6), 0, -0.02, -20), at(floor(14, 30, TEX.concrete('#f1e7cf'), 4), 0, 0.01, 4)), light: 'outdoor' };
  dream.group.add(at(building(40, 18, 12, '#ffffff', { sign: 'DREAM HOUSE', signFg: '#c99a06', signBg: '#fffbe8', windows: [6, 2], doorColor: '#c99a06' }), 0, 0, -16));
  const car = grp(at(box(7, 1.4, 3.2, '#e8202f', 0.4), 0, 1.2, 0), at(box(3.8, 1.2, 2.8, '#e8202f', 0.4), -0.4, 2.3, 0), at(box(3.4, 0.9, 2.9, glow('#bfe6ff', 1.0)), -0.4, 2.3, 0));
  for (const [x, z] of [[-2.3, 1.6], [2.3, 1.6], [-2.3, -1.6], [2.3, -1.6]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.5, 18), mat('#17181c')); w.rotation.x = Math.PI / 2; w.position.set(x, 0.75, z); car.add(w); }
  dream.group.add(at(car, -9, 0, -1, 0.5), at(bush(), 9, 0, -5), at(bush(), -14, 0, -6), at(tree(10), 18, 0, -7), at(tree(9), -21, 0, -8));
  const coins = [], cr = rng(31); for (let i = 0; i < 40; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 18), new THREE.MeshLambertMaterial({ color: '#f5c518', emissive: '#b08000', emissiveIntensity: 0.6 })); c.userData = { x: (cr() - 0.5) * 22, z: -4 + cr() * 9, ph: cr() * 16, sp: 4 + cr() * 3, rot: cr() * 6 }; dream.group.add(c); coins.push(c); }
  dream.update = t => { for (const c of coins) { const u = c.userData; c.position.set(u.x, 15 - ((t * u.sp + u.ph) % 16), u.z); c.rotation.set(t * 3 + u.rot, t * 2, u.rot); } };

  // ── GRAVEYARD at night
  const grave = { group: grp(sky('#0a1434', '#33447e'), at(floor(200, 120, TEX.grass('#2f6b3a'), 6), 0, -0.02, -20)), light: 'grave' };
  const moon = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff3c4').multiplyScalar(1.4), fog: false })); moon.position.set(30, 48, -120); grave.group.add(moon);
  const gr = rng(12); for (let i = 0; i < 14; i++) { const x = (i % 7 - 3) * 6 + (gr() - 0.5) * 1.5, z = -6 - Math.floor(i / 7) * 6; if (Math.abs(x) < 2.5 && z === -6) continue; const t = tombstone(['R.I.P.', '', ''][i % 3], 2.6 + gr() * 1.2); t.rotation.z = (gr() - 0.5) * 0.12; grave.group.add(at(t, x, 0, z, (gr() - 0.5) * 0.3)); }
  const hole = at(box(3, 0.1, 5, '#0d0906'), 0, 0.02, 0.5), dirt = at(box(3.4, 1.1, 2, '#4a3222', 0.5), 4, 0.4, 0.6), myStone = at(tombstone('R.I.P.', 3.4), 0, 0, -2.6);
  grave.group.add(hole, dirt, myStone, at(deadTree(), -15, 0, -10), at(fence(80), 0, 0, -18), at(lampPost(9), 11, 0, -3));
  const haze = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 9, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#9fd0ff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); haze.position.set(0, 4.5, 0.5); grave.group.add(haze);
  grave.reset = () => { haze.material.opacity = 0; };

  // ── FLASHBACK grave: grey day, one stone that says MOM
  const past = { group: grp(sky('#8d98a8', '#c9d0da'), at(floor(200, 120, TEX.grass('#6f9a6a'), 6), 0, -0.02, -20)), light: 'gloom' };
  past.group.add(at(tombstone(['MOM', '']), 0, 0, -1.6), at(tombstone('R.I.P.', 2.8), -7, 0, -4), at(tombstone('R.I.P.', 3.2), 7, 0, -5), at(deadTree(), 14, 0, -10), at(fence(80), 0, 0, -16));
  const flowers = grp(); for (let i = 0; i < 5; i++) flowers.add(at(box(0.3, 0.3, 0.3, ['#ff5fa8', '#ffffff', '#ffd23f'][i % 3], 0.1), -0.8 + i * 0.4, 0.3, -0.7)); past.group.add(flowers);

  // ── LIVING ROOM birthday
  const home = SETS.livingRoom({});
  const cake = grp(at(new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 1.1, 28), mat('#ffb3cf')), 0, 3.4, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(1.34, 1.34, 0.2, 28), mat('#ffffff')), 0, 3.9, 0));
  for (const x of [-0.35, 0.35]) cake.add(at(box(0.14, 0.7, 0.14, '#ffffff'), x, 4.35, 0), at(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), glow('#ffc44a', 1.8)), x, 4.82, 0));
  cake.add(at(sign('18', 1.2, 0.7, { bg: '#ffb3cf', fg: '#c2185b' }), 0, 3.4, 1.32));
  home.group.add(at(table(5, 3.2, '#ffffff'), 3, 0, 2), at(cake, 3, 0, 2), at(sign('HAPPY 18TH!', 8, 1.6, { bg: '#ffffff', fg: '#e8632b', border: '#e8632b' }), 6, 10.6, -5.85));
  for (const [x, y, c] of [[-1, 8, '#ff2a2a'], [0.6, 9, '#2f7dff'], [9, 8.4, '#ffd23f'], [10.4, 9.4, '#ff5fa8']]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.9, 18, 14), mat(c)); b.scale.y = 1.15; b.position.set(x, y, -4.8); home.group.add(b, at(box(0.04, 3, 0.04, '#ffffff'), x, y - 2.4, -4.8)); }

  // ── cast: identical options in every set
  const OPT = {
    me: { seed: 1, skin: 'light', hair: 'swoop', hairColor: '#3a2416', top: 'hoodie', topColor: '#f2b01e', bottom: 'jeans', bottomColor: '#3f5f8f' },
    mayor: { seed: 2, skin: 'fair', hair: 'buzz', hairColor: '#8a8a8a', top: 'suit', topColor: '#22263a', tie: '#b8202f', sleeves: 'long', bottom: 'slacks', bottomColor: '#22263a', shoe: '#17181c', sole: '#111', glasses: true },
    old: { seed: 3, skin: 'tan', hair: 'buzz', hairColor: '#e8e8e8', top: 'cardigan', topColor: '#7a5a3a', inner: '#e9e2d2', sleeves: 'long', bottom: 'slacks', bottomColor: '#4a4a52', shoe: '#3b2a20', glasses: '#5a4a3a', height: 0.95 },
    mom: { seed: 4, skin: 'fair', hair: 'long', hairColor: '#5a3420', top: 'dress', topColor: '#6fa8dc', sleeves: 'short', bottom: 'skirt', bottomColor: '#6fa8dc', shoe: '#f4f4f4' },
    kid: { seed: 5, skin: 'light', hair: 'swoop', hairColor: '#3a2416', top: 'tee', topColor: '#f2b01e', bottom: 'shorts', bottomColor: '#3f5f8f', height: 0.58 },
    a: { seed: 6, skin: 'deep', hair: 'bob', hairColor: '#17110f', top: 'sweater', topColor: '#7b3fc4', sleeves: 'long', bottom: 'skirt', bottomColor: '#22262b' },
    b: { seed: 7, skin: 'brown', hair: 'dreads', hairColor: '#1b1210', top: 'zip', topColor: '#2e9e59', sleeves: 'long', bottom: 'joggers', bottomColor: '#15151a' },
    c: { seed: 8, skin: 'tan', hair: 'ponytail', hairColor: '#e8a040', top: 'stripes', topColor: '#ffffff', stripe: '#e84b6a', bottom: 'jeans', bottomColor: '#274b8f' },
    d: { seed: 9, skin: 'light', hair: 'spiky', hairColor: '#e8632b', top: 'vest', topColor: '#19a7a0', sleeves: 'long', bottom: 'cargo', bottomColor: '#5b5f44' },
    e: { seed: 10, skin: 'dark', hair: 'curly', hairColor: '#120c0a', top: 'shirt', topColor: '#ff8f6a', bottom: 'slacks', bottomColor: '#3a4a6b' },
  };
  const cast = set => {
    const c = {}; for (const [k, o] of Object.entries(OPT)) { c[k] = makeAvatar(o); set.group.add(c[k].root); }
    c.mayor.head.add(topHat()); c.mayor.torso.add(at(box(0.3, 2.5, 1.08, '#e8b923'), 0, 0, 0)); c.mayor.torso.children[c.mayor.torso.children.length - 1].rotation.z = 0.75;
    return { ...c, sp: makeSparkles(set.group), sp2: makeSparkles(set.group, 5), puff: makePuff(set.group), bang: makeEmote(set.group, '!'), bang2: makeEmote(set.group, '!!'), q: makeEmote(set.group, '?', '#2f7de1') };
  };
  const Q = cast(square), G = cast(grave), Dm = cast(dream), H = cast(home), P = cast(past);
  Dm.me.head.add(crown());
  const CROWD = ['a', 'b', 'c', 'd', 'e'];
  // the standard square blocking: me centre-right, mayor centre-left, crowd in a ring behind and to the sides
  const RING = { a: [-8, -2, 0.9], b: [-10, 2.5, 1.2], c: [8, -2, -0.9], d: [10, 2.5, -1.2], e: [-4.5, -4.5, 0.4] };
  const crowd = (C, t, face = 'serious', skip = []) => { for (const k of CROWD) { if (skip.includes(k)) continue; const [x, z, ry] = RING[k]; C[k].reset().place(x, z, ry).setFace(face).idle(t); } };
  const ME = [1.7, 1.6, -0.55], MAYOR = [-1.7, 1.6, 0.55];
  const shake = (base, lt, t0, amt = 1) => lt => { const k = Math.max(0, 1 - (lt - t0) / 0.5) * (lt > t0 ? 1 : 0); const b = typeof base === 'function' ? base(lt) : base; return { ...b, pos: [b.pos[0] + Math.sin(lt * 90) * 0.18 * k * amt, b.pos[1] + Math.sin(lt * 77) * 0.15 * k * amt, b.pos[2]], roll: (b.roll || 0) + Math.sin(lt * 60) * 3 * k * amt }; };

  // ───────── HOOK: the town, the pills, the rule
  shot({ line: 'In this town,', set: square, sfx: [['whoosh', 0]], cam: { pos: [3, 7, 30], look: [0, 6, -6], fov: 60, blur: 0.1, push: 0.03 },
    act(lt, c) { crowd(Q, c.t, 'smile'); Q.mayor.reset().place(-1.7, -2, 0).setFace('smile').idle(c.t); } });
  shot({ line: 'everyone who turns 18', set: home, sfx: [['pop', '18']], cam: frame(-3, 2, { size: 'medium', side: -14 }),
    act(lt, c) { H.c.reset().place(-3, 2, 0.35).setFace(lt < c.w('18') ? 'smile' : 'grin').idle(c.t); if (lt > c.w('18')) { H.c.pose('cheer', remap(lt, c.w('18'), c.w('18') + 0.15)).jump(remap(lt, c.w('18'), c.w('18') + 0.45), 0.8); } } });
  shot({ line: 'must choose between two pills.', set: stage, sfx: [['pop', 'choose'], ['sparkle', 'pills', 0.7]], cam: { pos: [0, 5.6, 7.4], look: [0, 3.4, 0], fov: 50, blur: 0.5, push: 0.06 },
    act(lt, c) { shown.red.rotation.x = shown.blue.rotation.x = c.t * 1.2; const k = E.back(remap(lt, c.w('choose'), c.w('choose') + 0.3)); shown.red.scale.setScalar(Math.max(0.001, k)); shown.blue.scale.setScalar(Math.max(0.001, E.back(remap(lt, c.w('choose') + 0.12, c.w('choose') + 0.42)))); } });
  shot({ line: "But there's one rule", set: square, sfx: [['thud', 'rule', 1.2]], cam: { pos: [8.4, 4.2, 3], look: [10, 2.7, -9], fov: 58, blur: 0.4, push: 0.05 } });
  shot({ line: 'nobody is allowed to break.', set: square, sfx: [['tick', 'break']], cam: { pos: [-5, 4.6, 12], look: [-1, 4.2, 0], fov: 60, blur: 0.3, push: 0.03 },
    act(lt, c) { for (const [k, x, z] of [['a', -5, 1], ['b', -1.6, 0.4], ['e', 1.8, 0.8]]) { Q[k].reset().place(x, z, 0.2).setFace(lt < c.w('break') ? 'worried' : 'shock').idle(c.t); Q[k].head.rotation.y += Math.sin(c.t * 3 + x) * 0.4; } } });
  shot({ line: 'The red pill', set: stage, sfx: [['pop', 'red']], cam: { pos: [-1.4, 5.0, 4.4], look: [-0.5, 3.7, 0], fov: 46, blur: 0.8, push: 0.05 },
    act(lt, c) { shown.red.position.y = 0.5 + E.out(remap(lt, c.w('red'), c.w('red') + 0.3)) * 0.5; shown.red.rotation.y = c.t * 1.5; } });
  shot({ line: "gives you the life you've always dreamed of.", set: dream, sfx: [['sparkle', 'life'], ['ding', 'dreamed', 0.7]], cam: frame(2, 3, { size: 'full', side: 10, low: 0.3 }),
    act(lt, c) { Dm.me.reset().place(2, 3, -0.15).pose('cheer').setFace('grin').idle(c.t); Dm.me.jump((c.t * 1.8) % 1, 0.6); Dm.sp.at(lt - c.w('life'), [2, 0, 3]); } });
  shot({ line: 'The blue pill', set: stage, sfx: [['pop', 'blue']], cam: { pos: [1.4, 5.0, 4.4], look: [0.5, 3.7, 0], fov: 46, blur: 0.8, push: 0.05 },
    act(lt, c) { shown.blue.position.y = 0.5 + E.out(remap(lt, c.w('blue'), c.w('blue') + 0.3)) * 0.5; shown.blue.rotation.y = c.t * 1.5; } });
  shot({ line: 'lets you bring back one person from the dead...', set: grave, sfx: [['rise', 'bring'], ['sparkle', 'back']], cam: { pos: [3, 4.4, 13], look: [0, 3.6, 0.5], fov: 58, blur: 0.25, push: 0.03 },
    act(lt, c) { const k = E.out(remap(lt, c.w('bring'), c.w('person') + 0.3)); G.a.reset().place(0, 0.5, 0, lerp(-5.4, 0, k)).setFace(k < 1 ? 'dead' : 'stare').pose({ aL: [150, 10], aR: [150, 10] }, 1 - k * 0.8); haze.material.opacity = 0.35 * Math.sin(Math.min(1, k * 1.2) * Math.PI * 0.5) * (1 - remap(lt, c.w('dead'), c.w('dead') + 0.6) * 0.5); G.sp.at(lt - c.w('back'), [0, 0, 0.5]); } });
  shot({ line: 'but someone alive must take their place.', set: grave, sfx: [['fall', 'take'], ['thud', 'place', 0.7]], cam: frame(0, 0.5, { size: 'medium', side: -12, low: 0.3 }),
    act(lt, c) { const k = E.in(remap(lt, c.w('take'), c.w('place') + 0.2)); G.d.reset().place(0, 0.5, 0, lerp(0, -5.6, k)).setFace(lt < c.w('alive') ? 'worried' : 'scream').pose({ aL: [165, 30], aR: [165, 30] }, remap(lt, c.w('alive'), c.w('alive') + 0.2)); G.d.armL.rotation.z += Math.sin(c.t * 18) * 0.2; G.d.armR.rotation.z -= Math.sin(c.t * 18) * 0.2; G.puff.at(lt - c.w('take'), [0, 0, 0.8]); haze.material.opacity = 0.2 * k; } });

  // ───────── MY TURN
  shot({ line: 'Yesterday, I turned 18.', set: home, sfx: [['ding', '18']], cam: frame(0, 2.5, { size: 'medium', side: 18 }),
    act(lt, c) { H.me.reset().place(0, 2.5, 0.3).setFace(lt < c.w('18') ? 'smile' : 'grin').idle(c.t); if (lt > c.w('18')) H.me.pose('cheer', remap(lt, c.w('18'), c.w('18') + 0.15)); H.sp.at(lt - c.w('18'), [0, 0, 2.5]); } });
  shot({ line: 'I stood in the middle of the town square', set: square, sfx: [['whoosh', 0, 0.7]], cam: { pos: [0, 16, 26], look: [0, 3, 0], fov: 55, blur: 0.1, push: 0.05 },
    act(lt, c) { Q.me.reset().place(0, 1.6, 0).setFace('worried').idle(c.t); crowd(Q, c.t, 'serious'); Q.mayor.reset().place(...MAYOR).setFace('smile').idle(c.t); Q.old.reset().place(-6.5, 5.5, 2).setFace('serious').idle(c.t); } });
  shot({ line: 'as the mayor handed me both pills.', set: square, sfx: [['pop', 'pills']], cam: frame(0, 1.6, { size: 'medium', side: 8, dist: 1.3 }),
    act(lt, c) { Q.mayor.reset().place(...MAYOR).pose('carry', remap(lt, 0, c.w('handed') + 0.3)).setFace(lt < c.w('handed') ? 'smile' : 'say').idle(c.t); if (lt > c.w('handed')) Q.mayor.talk(c.t, 0.4); holdPill(Q.mayor, lerp(1.2, 2.0, E.out(remap(lt, 0, c.w('handed') + 0.3)))); Q.me.reset().place(...ME).setFace('worried').idle(c.t); } });
  shot({ line: 'Everyone was watching.', set: square, sfx: [['tick', 'watching']], cam: { pos: [-7, 4.6, 7.5], look: [-6, 4.4, 0], fov: 55, blur: 0.4, push: 0, to: { pos: [7, 4.6, 7.5], look: [6, 4.4, 0] }, ease: 'lin' },
    act(lt, c) { [['a', -7], ['b', -3.5], ['e', 0], ['c', 3.5], ['d', 7]].forEach(([k, x], i) => Q[k].reset().place(x, 0, 0).setFace(lt < c.w('watching') ? 'serious' : 'stare').idle(c.t, 0.3)); } });
  shot({ line: 'I reached for the blue pill.', set: square, sfx: [['whoosh', 'reached', 0.5]], cam: { pos: [3.2, 5.6, 6.6], look: [0, 3.6, 2.6], fov: 55, blur: 0.6, push: 0.04 },
    act(lt, c) { Q.mayor.reset().place(...MAYOR).pose('carry').setFace('smile').idle(c.t, 0.3); holdPill(Q.mayor); Q.me.reset().place(...ME).setFace('serious').idle(c.t, 0.3); const k = E.inOut(remap(lt, c.w('reached'), c.w('blue') + 0.2)); Q.me.pose({ aR: [lerp(0, 82, k), lerp(5, 30, k)] }); Q.me.head.rotation.x = 0.25; held.blue.position.y = 0.5 + Math.sin(c.t * 4) * 0.08; } });
  shot({ line: 'But suddenly, the mayor grabbed my wrist', set: square, sfx: [['thud', 'grabbed', 1.2]], cam: shake(frame(0, 1.6, { size: 'close', side: 0, dist: 1.25 }), 0, 99),
    act(lt, c) { const g = c.w('grabbed'), k = E.out(remap(lt, g, g + 0.12)); Q.mayor.reset().place(...MAYOR).setFace(lt < g ? 'serious' : 'angry').pose({ aL: [78, -6], aR: [lerp(78, 92, k), lerp(-6, -30, k)] }); holdPill(Q.mayor); Q.me.reset().place(...ME).pose({ aR: [82, 30] }).setFace(lt < g ? 'serious' : 'shock'); Q.bang.at(lt - g, Q.me, 0.9); } });
  shot({ line: 'and screamed,', set: square, sfx: [['whoosh', 'screamed', 0.6]], cam: frame(-1.7, 1.6, { size: 'close', side: 14 }),
    act(lt, c) { Q.mayor.reset().place(...MAYOR).setFace('angry').pose({ aL: [10, 20], aR: [20, 30] }).idle(c.t); } });
  shot({ line: "DON'T!", set: square, sfx: [['thud', 0, 1.4], ['pop', 0]], flash: lt => Math.max(0, 0.6 - lt * 2.4), cam: shake(frame(-1.7, 1.6, { size: 'close', side: 24, low: 0.25, push: 0.1 }), 0, 0, 1.6),
    act(lt, c) { Q.mayor.reset().place(...MAYOR).setFace('scream').pose({ aL: [30, 70], aR: [30, 70] }); Q.mayor.head.rotation.x = -0.12; Q.bang2.at(lt, Q.mayor, 1.4); } });
  shot({ line: 'I asked him why.', set: square, sfx: [['pop', 'why', 0.6]], cam: frame(1.7, 1.6, { size: 'close', side: -22 }),
    act(lt, c) { Q.me.reset().place(...ME).setFace(lt < c.w('asked') ? 'shock' : 'worried').pose('shrug', remap(lt, c.w('why'), c.w('why') + 0.15)).idle(c.t); if (lt > c.w('asked')) Q.me.talk(c.t, 0.6); Q.q.at(lt - c.w('why'), Q.me); } });
  shot({ line: 'He looked terrified', set: square, sfx: [['sad', 'terrified', 0.5]], cam: frame(-1.7, 1.6, { size: 'face', side: 18, push: 0.06 }),
    act(lt, c) { Q.mayor.reset().place(...MAYOR).setFace(lt < c.w('terrified') ? 'serious' : 'worried').idle(c.t); Q.mayor.hip.position.x += Math.sin(c.t * 40) * 0.02; } });
  shot({ line: 'and whispered...', set: square, light: 'dusk', cam: frame(-1.7, 1.6, { size: 'face', side: 38, push: 0.05, blur: 1.2 }),
    act(lt, c) { Q.mayor.reset().place(...MAYOR).setFace('worried').pose({ head: [12, -20, 6] }, remap(lt, 0, 0.4)); } });
  shot({ line: 'Because the last person who took that pill', set: square, light: 'dusk', cam: frame(-1.7, 1.6, { size: 'face', side: 8, low: 0.2, push: 0.04 }),
    act(lt, c) { Q.mayor.reset().place(...MAYOR).setFace('say').talk(c.t, 0.4).pose({ head: [10, -6, 4] }); if (Math.floor(c.t * 3) % 3 === 0) Q.mayor.setFace('worried'); } });
  shot({ line: 'brought back someone who was supposed to stay dead.', set: grave, sfx: [['rise', 'brought', 0.7], ['sad', 'dead', 0.6]], cam: frame(0, 0.5, { size: 'medium', side: 10, low: 0.12, push: 0.05 }),
    act(lt, c) { const k = E.out(remap(lt, 0, c.w('someone'))); G.b.reset().place(0, 0.5, 0, lerp(-3, 0, k)).setFace(lt < c.w('dead') ? 'dead' : 'creep').idle(c.t, 0.2); haze.material.opacity = 0.25; } });

  // ───────── THE OLD MAN
  shot({ line: 'Then an old man stepped out of the crowd.', set: square, sfx: [['thud', 'stepped', 0.6], ['thud', 'out', 0.6]], cam: { pos: [-1, 5, 17], look: [-5.5, 3.6, 3], fov: 58, blur: 0.2, push: 0.02 },
    act(lt, c) { crowd(Q, c.t, 'serious'); const k = remap(lt, c.w('old'), c.w('crowd')); Q.old.reset().place(lerp(-8.5, -4.6, k), lerp(2, 3.4, k), 1.2).setFace('serious'); if (k > 0 && k < 1) Q.old.walk(c.t, 0.7); else Q.old.idle(c.t); } });
  shot({ line: 'He looked directly at me and said...', set: square, sfx: [['tick', 'directly']], cam: frame(-4.6, 3.4, { size: 'face', side: 70, h: 0.95, push: 0.06 }),
    act(lt, c) { Q.old.reset().place(-4.6, 3.4, 1.4).setFace(lt < c.w('directly') ? 'serious' : 'sus').idle(c.t, 0.4); } });
  shot({ line: 'Your mother was brought back with that pill.', set: square, light: 'dusk', sfx: [['thud', 'mother'], ['tick', 'pill']], cam: frame(-4.6, 3.4, { size: 'close', side: -8, h: 0.95, low: 0.3, push: 0.05 }),
    act(lt, c) { Q.old.reset().place(-4.6, 3.4, 0.25).setFace('say').pose('open', remap(lt, c.w('mother'), c.w('mother') + 0.15)).talk(c.t, 0.5).idle(c.t); } });
  shot({ line: 'I froze.', set: square, light: 'dusk', sfx: [['tick', 'froze'], ['sad', 'froze', 0.4]], cam: frame(1.7, 1.6, { size: 'face', side: -10, push: 0 }),
    act(lt, c) { Q.me.reset().place(1.7, 1.6, -0.2).setFace(lt < c.w('froze') ? 'worried' : 'shock'); } });
  shot({ line: 'Because my mother had died when I was three.', set: past, sfx: [['sad', 'died', 0.7]], cam: { pos: [-4.2, 3.0, 6.8], look: [0.4, 2.2, -1.2], fov: 58, blur: 0.4, push: 0.03 },
    act(lt, c) { P.kid.reset().place(1.2, 0.6, Math.PI + 0.7).setFace('cry').pose('shy').idle(c.t); P.kid.hip.position.y += Math.abs(Math.sin(c.t * 5)) * 0.02; P.old.reset().place(4.6, -3.2, -0.5).setFace('sad').idle(c.t, 0.3); } });

  // ───────── THE REVEAL
  shot({ line: 'And she was standing', set: square, light: 'dusk', sfx: [['tick', 'standing']], cam: frame(1.7, 1.6, { size: 'close', side: 4, push: 0.06 }),
    act(lt, c) { Q.me.reset().place(1.7, 1.6, 0).setFace('shock', { lx: 1 }).idle(c.t, 0.3); Q.mom.reset().place(-0.6, -3.4, 0.3).setFace('stare'); } });
  shot({ line: 'right behind me.', set: square, light: 'dusk', sfx: [['thud', 'behind', 1.3], ['whoosh', 'behind', 0.6]], cam: lt => ({ pos: [3.2, 5.4, 10.5], look: [0.6, 4.4, -0.8], fov: 52, focus: [-0.4, 4.8, -1.4], blur: 0.5, push: 0.05 }),
    act(lt, c) { Q.me.reset().place(1.7, 1.6, 0).setFace('shock', { lx: 1 }).idle(c.t, 0.3); const b = c.w('behind'); Q.mom.reset().place(-0.6, lerp(-3.4, -1.4, E.out(remap(lt, b, b + 0.25))), 0.3).setFace(lt < b + 0.3 ? 'stare' : 'creep'); } });
});
