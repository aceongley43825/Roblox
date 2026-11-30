// story.js: "In this town, when you turn 16, you must choose between two doors."
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import * as THREE from 'three';
import { start, shot, frame, LIGHTS, renderer, scene } from './core.js';
import { makeAvatar, FACES } from './avatar.js';
import { SETS, room, TEX, floor, building, sky, lampPost, bunting, tree, bush, table, chair, sofa } from './sets.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, at, grp, sign, glow, mat, rng, canvasTex, PRE } from './util.js';

FACES.zombie = ['blank', 'none', 'line'];     // the people in the chairs: glassy eyes, no expression
FACES.creep = ['round', 'none', 'grin'];
FACES.stare = ['round', 'none', 'line'];
LIGHTS.dusk = { amb: 1.15, hemi: 0.9, sun: 1.45, dir: [10, 15, 10], sunColor: '#ffd6a8', bg: '#ffc59a', exposure: 1.0 };
LIGHTS.hall = { amb: 1.05, hemi: 0.7, sun: 0.85, dir: [-4, 18, 10], sunColor: '#a9b8ff', bg: '#0b0e1a', exposure: 1.0 };
PRE.push(() => { scene.fog = null; });

// ── "perfect life" pictures for the screens: sky, ground, a happy blocky person and the thing they always wanted
const PALS = [['#7fd0ff', '#5cc04c'], ['#ffb27a', '#f2d08a'], ['#9fb8ff', '#d9d0ff'], ['#7fe0d0', '#f7e6a8'], ['#ff9ec4', '#ffe0ec'], ['#8fd8ff', '#bfe8ff']];
function lifeTex(v) {
  return canvasTex(320, 200, (g, w, h) => {
    const [s, gr] = PALS[v % PALS.length], gd = g.createLinearGradient(0, 0, 0, h); gd.addColorStop(0, s); gd.addColorStop(1, '#ffffff'); g.fillStyle = gd; g.fillRect(0, 0, w, h);
    g.fillStyle = gr; g.fillRect(0, h * 0.68, w, h); g.fillStyle = '#fff36a'; g.beginPath(); g.arc(w * 0.84, h * 0.2, 22, 0, 7); g.fill();
    const person = (x, y, c, sc = 1) => { g.fillStyle = c; g.fillRect(x - 18 * sc, y - 30 * sc, 36 * sc, 38 * sc); g.fillStyle = '#f6cfa9'; g.fillRect(x - 13 * sc, y - 58 * sc, 26 * sc, 26 * sc); g.fillStyle = '#17120f'; g.fillRect(x - 7 * sc, y - 50 * sc, 4 * sc, 5 * sc); g.fillRect(x + 3 * sc, y - 50 * sc, 4 * sc, 5 * sc); g.strokeStyle = '#17120f'; g.lineWidth = 2.5 * sc; g.beginPath(); g.arc(x, y - 43 * sc, 6 * sc, 0.2, Math.PI - 0.2); g.stroke(); g.fillStyle = '#3f74c8'; g.fillRect(x - 18 * sc, y + 8 * sc, 36 * sc, 22 * sc); };
    if (v % 6 === 0) { g.fillStyle = '#f4efe6'; g.fillRect(150, 64, 130, 74); g.fillStyle = '#d9634f'; g.beginPath(); g.moveTo(140, 66); g.lineTo(215, 26); g.lineTo(290, 66); g.fill(); g.fillStyle = '#9fd8ff'; g.fillRect(166, 84, 26, 22); g.fillRect(242, 84, 26, 22); person(90, 150, '#e84b6a'); }
    if (v % 6 === 1) { g.fillStyle = '#2e9e59'; for (let i = 0; i < 4; i++) g.fillRect(170 + i * 30, 120 - i * 14, 26, 30 + i * 14); g.fillStyle = '#fff'; g.font = '900 42px Montserrat'; g.fillText('$', 196, 70); person(90, 150, '#f2b01e'); }
    if (v % 6 === 2) { g.fillStyle = 'rgba(255,255,220,0.7)'; for (const x of [60, 160, 260]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x - 40, 140); g.lineTo(x + 40, 140); g.fill(); } g.fillStyle = '#e0222f'; g.fillRect(0, 136, w, 64); person(160, 150, '#7b3fc4', 1.2); }
    if (v % 6 === 3) { person(80, 150, '#2f7de1'); person(140, 150, '#e84b6a'); person(200, 156, '#2fae3a', 0.8); g.fillStyle = '#ff3b6b'; g.font = '900 40px Montserrat'; g.fillText('♥', 238, 74); }
    if (v % 6 === 4) { g.fillStyle = '#e0222f'; g.fillRect(150, 120, 140, 34); g.fillRect(176, 96, 80, 30); g.fillStyle = '#222'; for (const x of [178, 262]) { g.beginPath(); g.arc(x, 156, 14, 0, 7); g.fill(); } person(90, 150, '#19a7a0'); }
    if (v % 6 === 5) { g.fillStyle = '#3aa6e0'; g.fillRect(0, 120, w, 80); g.fillStyle = '#8a5a34'; g.fillRect(244, 60, 10, 70); g.fillStyle = '#3f9b3f'; g.beginPath(); g.ellipse(249, 58, 40, 14, 0, 0, 7); g.fill(); person(130, 150, '#ff8a3a'); }
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  });
}
const LIFE = [0, 1, 2, 3, 4, 5].map(lifeTex);
const STATIC = canvasTex(256, 160, (g, w, h) => { const r = rng(17); for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = Math.floor(r() * 200); g.fillStyle = `rgb(${v},${v},${v + 20})`; g.fillRect(x, y, 2, 2); } }, { repeat: [1, 1] });
const screenMat = map => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.3, 1.3, 1.3), toneMapped: false });

// ── people
const HERO = { seed: 11, skin: 'tan', hair: 'messy', hairColor: '#3b2416', top: 'hoodie', topColor: '#f07a1a', bottom: 'jeans', bottomColor: '#34495e', face: 'smile' };
const MAYOR = { seed: 12, skin: 'fair', hair: 'buzz', hairColor: '#a7a7ad', top: 'suit', topColor: '#1d1f26', tie: '#c0392b', sleeves: 'long', bottom: 'slacks', bottomColor: '#1d1f26', shoe: '#111', sole: '#000', glasses: true, height: 1.08 };
const SKINS = ['fair', 'light', 'tan', 'brown', 'deep', 'dark'], HAIRS = ['short', 'messy', 'curly', 'long', 'bob', 'ponytail', 'buzz', 'spiky', 'wavy', 'buns', 'dreads', 'afro'];
const TOPS = ['tee', 'hoodie', 'stripes', 'sweater', 'zip', 'shirt', 'cardigan', 'jersey'], COLS = ['#2f7de1', '#e84b6a', '#2fae3a', '#f2b01e', '#7b3fc4', '#19a7a0', '#ff8a3a', '#f4f4f4', '#d0202a'];
const HAIRC = ['#2b1b14', '#7a4a2e', '#17110f', '#e8b04a', '#c0602a', '#3b2416'];
function townie(i) { const r = rng(100 + i * 13); const p = a => a[Math.floor(r() * a.length)]; return { seed: 20 + i, skin: p(SKINS), hair: p(HAIRS), hairColor: p(HAIRC), top: p(TOPS), topColor: p(COLS), sleeves: r() < 0.5 ? 'long' : 'short', bottom: p(['jeans', 'joggers', 'cargo', 'slacks']), bottomColor: p(['#3f74c8', '#22262b', '#5b5f44', '#4f79a7', '#15151a']), stripe: '#15151a', face: 'smile' }; }
function mayorize(av) { // top hat, grey moustache, red sash
  const hat = grp(at(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.08, 28), mat('#111114')), 0, 1.22, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.64, 1.2, 28), mat('#111114')), 0, 1.84, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.22, 28), mat('#c0392b')), 0, 1.38, 0));
  hat.traverse(m => { m.castShadow = true; }); av.head.add(hat); av.hair.visible = false;
  av.head.add(at(box(0.56, 0.14, 0.1, '#b8b8be', 0.05), 0, 0.47, 0.63));
  const sash = box(0.36, 2.8, 1.06, '#c0392b'); sash.rotation.z = 0.72; av.torso.add(sash); return av;
}
const add = (set, o) => { const a = makeAvatar(o); set.group.add(a.root); return a; };

start(() => {
  // ───────── SETS
  // Town square at golden hour. A wooden stage with two free-standing doors. Stage top y = 0.8.
  const SQ = { group: grp(sky('#7d8fe8', '#ffc59a'), at(floor(220, 140, TEX.concrete('#e2d3b8'), 5), 0, 0, -30)), light: 'dusk' };
  SQ.group.add(at(building(26, 19, 12, '#efe6d6', { sign: 'TOWN HALL', signFg: '#7a5634', windows: [5, 2], doorColor: '#7a5634', signY: 9.4 }), 0, 0, -22));
  for (const [x, c, s] of [[-26, '#f8c5c7', 'BAKERY'], [26, '#bfe3ff', 'TOYS'], [-44, '#d6f2c4', 'BOOKS'], [44, '#fff0b8', 'CAFE']]) SQ.group.add(at(building(16, 14, 10, c, { sign: s, signFg: '#2c3e50', awning: '#e8632b', windows: [2, 2] }), x, 0, -20));
  SQ.group.add(at(box(24, 0.8, 9, '#b9783f', 0.05), 0, 0.4, -3.5), at(box(24.4, 0.2, 9.4, '#8a5628'), 0, 0.82, -3.5), at(box(6, 0.4, 1.2, '#a56a3a'), -5, 0.2, 1.6), at(box(6, 0.4, 1.2, '#a56a3a'), 5, 0.2, 1.6));
  SQ.group.add(at(bunting(30, ['#e84b6a', '#ffd84a', '#2f7de1']), 0, 13.5, -6), at(lampPost(), -14, 0, 3), at(lampPost(), 14, 0, 3), at(tree(10), -20, 0, -6), at(tree(11), 20, 0, -7), at(bush(), -13, 0, -7), at(bush(), 13, 0, -7));
  SQ.group.add(at(sign(['TURN 16?', 'CHOOSE', 'YOUR DOOR'], 3.6, 2.6, { bg: '#fff', fg: '#7a5634', border: '#7a5634' }), -15, 6, -6.5));
  function makeDoor(x, gold) { // returns { group, pivot }: frame posts + lintel, panel hinged on its left edge, light behind it
    const fr = gold ? glow('#ffcf3a', 1.25) : mat('#3c3f4a'), g = grp(at(box(0.6, 9.2, 0.9, fr), -2.4, 4.6, 0), at(box(0.6, 9.2, 0.9, fr), 2.4, 4.6, 0), at(box(5.4, 0.7, 0.9, fr), 0, 9.5, 0));
    const behind = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 9), glow(gold ? '#fff2b0' : '#3a5cff', gold ? 1.6 : 1.5)); behind.position.set(0, 4.5, -0.25); g.add(behind);
    const pivot = grp(); pivot.position.set(-2.1, 0, 0.05); g.add(pivot);
    const panel = box(4.2, 9, 0.35, gold ? '#f2c230' : '#2b2d35', 0.06); panel.position.set(2.1, 4.5, 0); pivot.add(panel);
    pivot.add(at(box(0.32, 0.32, 0.3, gold ? '#fff7c0' : '#8d8f99', 0.1), 3.6, 4.4, 0.3));
    if (gold) pivot.add(at(sign('★', 2.2, 2.2, { bg: '#f2c230', fg: '#fff7c0' }), 2.1, 6.4, 0.19));
    else pivot.add(at(sign(['DO NOT', 'OPEN'], 2.6, 1.5, { bg: '#c0392b', fg: '#fff' }), 2.1, 6.2, 0.19));
    g.add(at(sign(gold ? 'DREAM LIFE' : 'THE TRUTH', 5, 1.1, gold ? { bg: '#fff7c0', fg: '#b07800', border: '#b07800' } : { bg: '#17181c', fg: '#c9ccd6', border: '#555' }), 0, 10.6, 0.1));
    at(g, x, 0.8, -5); SQ.group.add(g); return { group: g, pivot };
  }
  const GOLD = makeDoor(-5.5, true), TRUTH = makeDoor(5.5, false);
  SQ.reset = () => { GOLD.pivot.rotation.y = 0; TRUTH.pivot.rotation.y = 0; };
  const Q = { hero: add(SQ, HERO), mayor: mayorize(add(SQ, MAYOR)), walk: [0, 1, 2, 3, 4, 5].map(i => add(SQ, townie(i))), puff: makePuff(SQ.group), bang: makeEmote(SQ.group, '!'), q: makeEmote(SQ.group, '?', '#2f7de1') };
  Q.sp = Q.walk.map((_, i) => makeSparkles(SQ.group, 30 + i, 9));
  // queue into the golden door: walker i is p units along the path (0 = start of the plaza, 13 = through the door)
  const queue = (lt, speed = 3.4, lead = 9) => Q.walk.forEach((av, i) => {
    const p = lt * speed + lead - i * 3.1;
    if (p >= 13) { Q.sp[i].at((p - 13) / speed, [-5.5, 0.8, -5], 0.9); return; }
    const z = 8.5 - p, y = z < 1.1 ? 0.8 : z < 2.2 ? 0.4 : 0; av.reset().place(-5.5 + Math.sin(i * 2.3) * 0.5 * clamp((z + 4) / 6), z, Math.PI, y).walk(lt + i * 0.3).setFace('grin');
  });

  // Birthday bedroom
  const BED = SETS.bedroom({ poster: ['HAPPY', '16TH!'], bed: '#f07a1a', wall: '#d7e6ff' });
  const flames = grp(); const cake = grp(at(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.8, 28), mat('#ff9ec4')), 0, 0.4, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.6, 28), mat('#ffffff')), 0, 1.1, 0), at(sign('16', 0.9, 0.5, { bg: '#ffffff', fg: '#e84b6a' }), 0, 1.1, 0.86));
  for (const x of [-0.3, 0.3]) { cake.add(at(box(0.12, 0.6, 0.12, '#7fd0ff'), x, 1.7, 0)); flames.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), glow('#ffb020', 2)), x, 2.12, 0)); } cake.add(flames);
  BED.group.add(at(table(4.6, 2.8, '#ffffff', 2.7), 6.2, 0, -1.2), at(cake, 6.2, 2.83, -1.2));
  const r0 = rng(5); for (let i = 0; i < 5; i++) { const x = -3 + i * 1.6 + r0() * 0.4, y = 9 + r0() * 1.5; BED.group.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), mat(['#e84b6a', '#ffd84a', '#2f7de1', '#2fae3a', '#7b3fc4'][i])), x, y, -3.5), at(box(0.03, 3.5, 0.03, '#ffffff'), x, y - 2.4, -3.5)); }
  BED.reset = () => { flames.visible = true; };
  const B = { hero: add(BED, HERO), bang: makeEmote(BED.group, '!') };

  // Dream life: mansion living room with falling cash, red carpet, family in the park
  const LUX = SETS.livingRoom({ wall: '#fff1c8', sofa: '#7b3fc4' });
  LUX.group.add(at(sign(['DREAM', 'HOUSE'], 3, 2.6, { bg: '#ffd84a', fg: '#7a5634' }), 6, 9, -5.85));
  const cash = [], rc = rng(9); for (let i = 0; i < 60; i++) { const b = box(1.1, 0.05, 0.55, '#3fbf5a'); b.userData = { x: -4 + (rc() - 0.5) * 18, z: 1 + (rc() - 0.5) * 9, v: 3 + rc() * 2, ph: rc() * 16, s: rc() * 6 }; LUX.group.add(b); cash.push(b); }
  for (let i = 0; i < 6; i++) LUX.group.add(at(box(1.2, 0.5 + (i % 3) * 0.4, 0.7, '#2e9e59'), -10 + i * 1.5, (0.5 + (i % 3) * 0.4) / 2, 4.5 + (i % 2)));
  LUX.update = (t, c) => { for (const b of cash) { const u = b.userData, y = 14 - ((c.lt * u.v + u.ph) % 15); b.position.set(u.x + Math.sin(c.lt * 2 + u.s) * 0.4, y, u.z); b.rotation.set(Math.sin(c.lt * 3 + u.s) * 0.8, c.lt * 2 + u.s, Math.cos(c.lt * 2.5 + u.s) * 0.6); } };
  const L = { hero: add(LUX, HERO), sp: makeSparkles(LUX.group, 4), money: makeEmote(LUX.group, '$', '#2e9e59') };

  const STAR = SETS.street({ shops: [['STUDIO', '#e4d0ff', '#7b3fc4'], ['CINEMA', '#bfe3ff', '#2f7de1'], ['SUPERSTAR', '#fff0b8', '#e8632b'], ['RECORDS', '#f8c5c7', '#e84b6a'], ['GALLERY', '#d6f2c4', '#2e9e59']] });
  STAR.group.add(at(box(40, 0.06, 4, '#d0202a'), 0, 0.05, 4.6));
  for (const x of [-12, -6, 6, 12]) STAR.group.add(at(box(0.25, 2.4, 0.25, '#d8c070'), x, 1.2, 2.3)); STAR.group.add(at(box(24, 0.12, 0.12, '#8a0f1a'), 0, 2.1, 2.3));
  const F = { hero: add(STAR, HERO), fans: [0, 1, 2, 3, 4].map(i => add(STAR, townie(10 + i))) };

  const PARK = SETS.park();
  const P = { hero: add(PARK, HERO), mom: add(PARK, { seed: 31, skin: 'brown', hair: 'long', hairColor: '#17110f', top: 'dress', topColor: '#ff8fbd', bottom: 'skirt', bottomColor: '#ff8fbd' }), dad: add(PARK, { seed: 32, skin: 'brown', hair: 'short', hairColor: '#17110f', top: 'shirt', topColor: '#9fd3ff', bottom: 'slacks', bottomColor: '#3a4a6b', height: 1.08 }), sis: add(PARK, { seed: 33, skin: 'tan', hair: 'buns', hairColor: '#2b1b14', top: 'tee', topColor: '#ffd84a', bottom: 'shorts', bottomColor: '#2f7de1', height: 0.75 }), love: makeEmote(PARK.group, '♥', '#ff3b6b') };

  // The truth: an endless dark hall. Seat (c, r) at x = c*4.6, z = -r*6, facing +z; its screen stands 2.6 in front, facing the sitter.
  // Columns c = -3..3 (no 0: the aisle), rows 0..2 are real avatars; everything else is cheap instanced figures fading into fog.
  const HALL = { group: grp(at(floor(400, 400, TEX.concrete('#30333f'), 6), 0, 0, -150)), light: 'hall' };
  const seat = (c, r) => [c * 4.6, -r * 6];
  const screens = [];
  const addScreen = (c, r, v) => { const [x, z] = seat(c, r); HALL.group.add(at(box(0.2, 2.3, 0.2, '#15161c'), x, 1.15, z + 2.75), at(box(2.9, 1.8, 0.2, '#15161c', 0.05), x, 3.0, z + 2.7)); const s = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5), screenMat(LIFE[v])); s.position.set(x, 3.0, z + 2.58); s.rotation.y = Math.PI; HALL.group.add(s); s.userData.v = v; screens.push(s); return s; };
  const H = { hero: add(HALL, HERO), mayor: mayorize(add(HALL, MAYOR)), copy: add(HALL, HERO), people: [], puff: makePuff(HALL.group), bang: makeEmote(HALL.group, '!'), q: makeEmote(HALL.group, '?', '#2f7de1') };
  const ME = [1, 0], COPY = [-2, 2]; let k = 0, meScreen = null;
  for (let r = 0; r <= 2; r++) for (const c of [-3, -2, -1, 1, 2, 3]) {
    const [x, z] = seat(c, r); HALL.group.add(at(chair('#4a4e5a'), x, 0, z)); const s = addScreen(c, r, (k * 5 + r) % 6);
    if (c === ME[0] && r === ME[1]) { meScreen = s; continue; }                     // the empty chair: its screen shows ME
    if (c === COPY[0] && r === COPY[1]) continue;                                    // where I am really sitting
    const av = add(HALL, townie(40 + k++)); av.userData = { x, z, i: k }; H.people.push(av);
  }
  // instanced crowd
  const SEATS = []; for (let r = 0; r <= 44; r++) for (let c = -26; c <= 26; c++) if (c !== 0 && !(Math.abs(c) <= 3 && r <= 2)) SEATS.push(seat(c, r));
  const N = SEATS.length, inst = (geo, material, color) => { const m = new THREE.InstancedMesh(geo, material, N); m.castShadow = false; m.receiveShadow = true; HALL.group.add(m); return m; };
  const parts = [
    [new THREE.BoxGeometry(2, 2, 1), mat('#ffffff'), [0, 3, 0], 'top'], [new THREE.CylinderGeometry(0.62, 0.62, 1.2, 16), mat('#ffffff'), [0, 4.6, 0], 'skin'],
    [new THREE.BoxGeometry(2, 1, 2), mat('#ffffff'), [0, 1.6, 0.6], 'pants'], [new THREE.BoxGeometry(1.9, 3.4, 0.25), mat('#4a4e5a'), [0, 2.4, -0.85]],
    [new THREE.BoxGeometry(2.9, 1.8, 0.2), mat('#15161c'), [0, 3, 2.7]], [new THREE.BoxGeometry(0.2, 2.3, 0.2), mat('#15161c'), [0, 1.15, 2.75]],
    [new THREE.PlaneGeometry(2.6, 1.5), new THREE.MeshBasicMaterial({ map: LIFE[0], toneMapped: false }), [0, 3, 2.58], 'screen'],
  ];
  const ri = rng(77), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), ONE = new THREE.Vector3(1, 1, 1), I4 = new THREE.Quaternion();
  const SK = ['#f6cfa9', '#eeb98f', '#d99a6c', '#a36a45', '#7b4a31'], screenTints = [];
  for (const [geo, m, off, kind] of parts) {
    const im = inst(geo, m);
    SEATS.forEach(([x, z], i) => {
      M4.compose(new THREE.Vector3(x + off[0], off[1], z + off[2]), kind === 'screen' ? Q4 : I4, ONE); im.setMatrixAt(i, M4);
      if (kind === 'top') im.setColorAt(i, new THREE.Color(COLS[Math.floor(ri() * COLS.length)]));
      if (kind === 'skin') im.setColorAt(i, new THREE.Color(SK[Math.floor(ri() * SK.length)]));
      if (kind === 'pants') im.setColorAt(i, new THREE.Color(['#3f74c8', '#22262b', '#5b5f44', '#4f79a7'][Math.floor(ri() * 4)]));
      if (kind === 'screen') { const c = new THREE.Color(PALS[i % 6][0]).multiplyScalar(1.3); im.setColorAt(i, c); }
    });
    if (kind === 'screen') H.farScreens = im;
  }
  // live feed for the ME screen: a webcam in front of the chair where I really sit
  const rt = new THREE.WebGLRenderTarget(512, 296), rtCam = new THREE.PerspectiveCamera(34, 2.6 / 1.5, 0.1, 300), meLive = screenMat(rt.texture), meStatic = screenMat(STATIC);
  const [cx, cz] = seat(...COPY); rtCam.position.set(cx + 0.3, 4.7, cz + 2.3); rtCam.lookAt(cx, 4.2, cz);
  const fog = new THREE.Fog('#0b0e1a', 26, 150);
  for (const s of screens) s.material = screenMat(LIFE[s.userData.v]);
  const meNormal = meScreen.material;
  HALL.reset = () => { scene.fog = fog; HALL.live = false; HALL.staticAll = 0; for (const s of screens) s.material.map = LIFE[s.userData.v]; meScreen.material = meNormal; H.farScreens.material.map = LIFE[0]; };
  HALL.update = (t, c) => {
    STATIC.offset.set((Math.floor(t * 24) * 0.37) % 1, (Math.floor(t * 24) * 0.61) % 1);
    if (HALL.staticAll) { for (const s of screens) s.material.map = STATIC; H.farScreens.material.map = STATIC; }
    if (HALL.live) { meScreen.material = meLive; meScreen.visible = false; renderer.setRenderTarget(rt); renderer.render(scene, rtCam); meScreen.visible = true; }
  };
  const seated = (lt, c, face = 'zombie') => { for (const av of H.people) { av.reset().place(av.userData.x, av.userData.z, 0).sit(1.5).setFace(face); av.pose({ head: [12, 0, 0], aL: [70, 6], aR: [70, 6] }); } H.copy.reset().place(cx, cz, 0).sit(1.5).setFace('zombie').pose({ head: [12, 0, 0], aL: [70, 6], aR: [70, 6] }); };
  const glitchScreen = (s, t) => { s.material.map = Math.floor(t * 12) % 3 ? STATIC : LIFE[s.userData.v]; };

  // ───────── HOOK: the town and its rule
  shot({ line: 'In this town,', set: SQ, sfx: [['whoosh', 0]], cam: { pos: [0, 14, 40], look: [0, 5, -4], fov: 58, blur: 0.08, push: 0, to: { pos: [0, 8, 28] }, ease: 'out' },
    act(lt, c) { Q.walk.forEach((av, i) => av.reset().place(-10 + i * 4, 7 + (i % 2) * 2.5, Math.PI, 0).idle(c.t).setFace('smile')); Q.mayor.reset().place(0, -3, 0, 0.8).pose('open').setFace('grin').idle(c.t); } });
  shot({ line: 'when you turn 16,', set: BED, sfx: [['pop', '16'], ['sparkle', '16', 0.5]], cam: frame(2.6, -1.5, { size: 'medium', side: -14 }),
    act(lt, c) { B.hero.reset().place(2.6, -1.5, 0.3).setFace(lt < c.w('16') ? 'smile' : 'grin').idle(c.t); if (lt > c.w('16')) B.hero.pose('cheer', remap(lt, c.w('16'), c.w('16') + 0.15)); } });
  shot({ line: 'you must choose between two doors.', set: SQ, sfx: [['thud', 'two', 0.8], ['thud', 'doors']], cam: { pos: [0, 6, 22], look: [0, 6, -5], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { Q.hero.reset().place(0, 6, Math.PI).idle(c.t); } });
  shot({ line: 'The first door gives you your dream life.', set: SQ, sfx: [['sparkle', 'dream']], cam: { pos: [-4.5, 6.5, 8], look: [-5.5, 5.6, -5], fov: 58, blur: 0.4, push: 0.05 },
    act(lt, c) { GOLD.pivot.rotation.y = 0.9 * E.out(remap(lt, c.w('dream'), c.w('dream') + 0.6)); Q.sp[0].at(lt - c.w('dream'), [-5.5, 0.8, -4.4], 1.2); } });
  shot({ line: 'Money,', set: LUX, sfx: [['pop', 0], ['ding', 0, 0.6]], cam: frame(-4, 1.5, { size: 'medium', side: 10, low: 0.3 }),
    act(lt, c) { L.hero.reset().place(-4, 1.5, 0).pose('cheer').setFace('love').idle(c.t); L.money.at(lt, L.hero, 2); } });
  shot({ line: 'fame,', set: STAR, sfx: [['pop', 0], ['tick', 0.15], ['tick', 0.3]], flash: lt => Math.max(0, 0.6 - ((lt * 5) % 1) * 2) * 0.6, cam: frame(0, 4.6, { size: 'medium', side: -14 }),
    act(lt, c) { F.hero.reset().place(lt * 1.2 - 0.5, 4.6, 0.25).pose('wave').setFace('grin').idle(c.t); F.hero.armR.rotation.z += Math.sin(c.t * 14) * 0.25; F.fans.forEach((av, i) => av.reset().place(-9 + i * 4.5, 1, 0.1).pose(i % 2 ? 'cheer' : 'wave').setFace(i % 2 ? 'wow' : 'grin').jump(((c.t * 2 + i * 0.3) % 1), 0.6)); } });
  shot({ line: 'a perfect family,', set: PARK, sfx: [['pop', 'family', 0.7]], cam: { pos: [0.5, 5.2, 15], look: [0.5, 4, 1.5], fov: 58, blur: 0.3, push: 0.03 },
    act(lt, c) { P.mom.reset().place(-3, 1.5, 0.2).pose('hug', 0.5).setFace('love').idle(c.t); P.hero.reset().place(0, 1.8, 0).pose('cheer').setFace('grin').idle(c.t); P.dad.reset().place(3.4, 1.5, -0.2).pose('hug', 0.5).setFace('happy').idle(c.t); P.sis.reset().place(1.6, 3.4, 0).pose('wave').setFace('cute').jump((c.t * 1.8) % 1, 0.6); P.love.at(lt - c.w('family'), P.hero, 2); } });
  shot({ line: "and everything you've ever wanted.", set: LUX, sfx: [['sparkle', 'everything'], ['rise', 'wanted', 0.6]], cam: frame(-4, 1.5, { size: 'full', side: -12, low: 0.4 }),
    act(lt, c) { L.hero.reset().place(-4, 1.5, 0).pose('flex').setFace(lt < c.w('everything') ? 'grin' : 'love').idle(c.t); L.hero.jump(remap(lt, c.w('everything'), c.w('everything') + 0.5), 1.2); L.sp.at(lt - c.w('everything'), [-4, 0, 1.5]); } });
  shot({ line: 'The second door shows you the truth about your future.', set: SQ, sfx: [['sad', 'truth', 0.6], ['thud', 'future', 0.8]], cam: { pos: [6.6, 5.2, 14], look: [5.5, 6, -5], fov: 58, blur: 0.3, push: 0.05, to: { pos: [6, 6.8, 6] }, ease: 'inOut' },
    act(lt, c) { TRUTH.pivot.rotation.y = Math.sin(c.t * 40) * 0.01 * (lt > c.w('truth') ? 1 : 0); } });
  shot({ line: 'Nobody has ever chosen the second door.', set: SQ, sfx: [['sparkle', 'nobody', 0.5], ['tick', 'second']], cam: { pos: [12, 7, 17], look: [0, 4, -3], fov: 60, blur: 0.15, push: 0.02 },
    act(lt, c) { GOLD.pivot.rotation.y = 1.3; queue(lt); } });
  shot({ line: 'Until I turned 16.', set: BED, sfx: [['whoosh', 'turned', 0.5], ['thud', '16']], cam: frame(3.4, -1.2, { size: 'close', side: 30, push: 0.06 }),
    act(lt, c) { flames.visible = lt < c.w('turned'); B.hero.reset().place(3.4, -1.2, 0.9).setFace(lt < c.w('turned') ? 'smile' : lt < c.w('16') ? 'happy' : 'serious').idle(c.t); if (lt > c.w('turned') && lt < c.w('16')) B.hero.pose({ head: [18, 0, 0] }); } });
  shot({ line: 'When I arrived at the town square,', set: SQ, sfx: [['whoosh', 0, 0.6]], cam: { pos: [-8, 4.5, 18], look: [0, 4, 4], fov: 60, blur: 0.15, push: 0, to: { pos: [-2, 4.8, 15], look: [0, 4.4, 2] } },
    act(lt, c) { Q.hero.reset().place(-6 + lt * 2.4, 6, 0.9).walk(c.t).setFace('smile'); Q.walk.forEach((av, i) => av.reset().place((i % 2 ? 1 : -1) * (9 + i * 2), 4 + (i % 3) * 1.5, Math.PI * (0.8 + i * 0.1)).idle(c.t).setFace(i % 2 ? 'smile' : 'neutral')); } });
  shot({ line: 'the mayor warned me', set: SQ, sfx: [['pop', 'mayor'], ['thud', 'warned', 0.8]], cam: frame(0, -2, { size: 'close', y: 0.8, h: 1.08, side: 10, low: 0.35 }),
    act(lt, c) { Q.mayor.reset().place(0, -2, 0.1, 0.8).setFace(lt < c.w('warned') ? 'serious' : 'mad').idle(c.t, 0.4); if (lt > c.w('warned')) Q.mayor.pose('point', remap(lt, c.w('warned'), c.w('warned') + 0.15)).talk(c.t); } });
  shot({ line: 'never to open the second door.', set: SQ, sfx: [['pop', 'never'], ['thud', 'second']], cam: { pos: [-3, 5.5, 12], look: [3, 5.5, -4], fov: 60, blur: 0.25, push: 0.03 },
    act(lt, c) { Q.mayor.reset().place(0.5, -1.5, 0.9, 0.8).setFace('angry').pose({ aR: [90, -40] }).talk(c.t); Q.bang.at(lt - c.w('never'), Q.mayor, 1.6); } });
  shot({ line: "But I didn't listen.", set: SQ, sfx: [['boing', 'listen', 0.5]], cam: frame(0, 4, { size: 'close', side: 18 }),
    act(lt, c) { Q.hero.reset().place(0, 4, 0.3).setFace(lt < c.w('listen') ? 'sus' : 'smug').idle(c.t); if (lt > c.w('listen')) Q.hero.pose('shrug', remap(lt, c.w('listen'), c.w('listen') + 0.2)); } });
  shot({ line: 'I opened it.', set: SQ, sfx: [['whoosh', 'opened'], ['rise', 'it', 0.6]], flash: lt => Math.max(0, 1 - Math.abs(lt - 0.7) * 3) * 0.6, cam: { pos: [8.5, 5.8, 8], look: [5.5, 5, -5], fov: 60, blur: 0.25, push: 0.05 },
    act(lt, c) { const k = E.inOut(remap(lt, c.w('opened'), c.w('opened') + 0.55)); TRUTH.pivot.rotation.y = 1.6 * k; Q.hero.reset().place(4.4, -2.6, Math.PI, 0.8).pose('reach', 0.7 * (1 - k)).idle(c.t).setFace('shock'); } });

  // ───────── THE ROOM
  shot({ line: 'Behind the door was a giant room', set: HALL, sfx: [['whoosh', 0], ['fall', 'giant', 0.5]], cam: { pos: [0, 6, 14], look: [0, 4.5, -10], fov: 60, blur: 0.08, push: 0, to: { pos: [0, 22, 30], look: [0, 2, -40] }, ease: 'inOut' },
    act(lt, c) { seated(lt, c); H.hero.reset().place(0, 8, Math.PI).idle(c.t).setFace('shock'); } });
  shot({ line: 'filled with thousands of people sitting in chairs.', set: HALL, cam: { pos: [-14, 6.2, 10], look: [-14, 4.2, -1], fov: 58, blur: 0.25, push: 0, to: { pos: [12, 6.2, 10], look: [12, 4.2, -1] }, ease: 'lin' },
    act(lt, c) { seated(lt, c); } });
  shot({ line: 'They were all watching screens.', set: HALL, sfx: [['tick', 'watching']], cam: { pos: [-4.4, 4.9, 2.3], look: [-4.6, 4.5, 0], fov: 58, blur: 0.8, push: 0.05 },
    act(lt, c) { seated(lt, c); } });
  shot({ line: 'Every screen showed someone living their perfect life.', set: HALL, sfx: [['sparkle', 'perfect', 0.4]], cam: { pos: [-15, 7.6, -3.2], look: [-15, 3.2, 2.6], fov: 58, blur: 0.2, push: 0, to: { pos: [-3, 7.6, -3.2], look: [-3, 3.2, 2.6] }, ease: 'lin' },
    act(lt, c) { seated(lt, c); } });
  shot({ line: 'Then I saw something terrifying.', set: HALL, sfx: [['pop', 'terrifying'], ['thud', 'terrifying', 0.8]], cam: frame(2.2, -2.2, { size: 'close', side: -24 }),
    act(lt, c) { seated(lt, c); H.hero.reset().place(2.2, -2.2, 0.4).setFace(lt < c.w('terrifying') ? 'worried' : 'shock').idle(c.t); H.bang.at(lt - c.w('terrifying'), H.hero, 1.4); } });
  shot({ line: 'One screen showed ME.', set: HALL, sfx: [['tick', 'screen'], ['thud', 'me', 1.2]], cam: { pos: [5.4, 5.6, -3.4], look: [4.6, 3.2, 2.6], fov: 52, blur: 0.35, push: 0.1 },
    act(lt, c) { seated(lt, c); HALL.live = true; H.hero.reset().place(2.2, -1.4, 0.5).setFace('shock').idle(c.t); } });
  shot({ line: "But I wasn't living my dream life.", set: HALL, sfx: [['sad', 'dream', 0.6]], cam: frame(2.2, -1.4, { size: 'close', side: -20 }),
    act(lt, c) { seated(lt, c); HALL.live = true; H.hero.reset().place(2.2, -1.4, 0.5).setFace(lt < c.w('dream') ? 'worried' : 'sad').idle(c.t); } });
  shot({ line: 'I was sitting in a chair, completely motionless.', set: HALL, sfx: [['tick', 'chair'], ['fall', 'motionless', 0.5]], cam: frame(cx, cz, { size: 'face', side: 8, low: -0.25, push: 0, to: { pos: [cx + 3, 6.5, cz + 9] }, ease: 'inOut' }),
    act(lt, c) { seated(lt, c); } });
  shot({ line: "That's when I realized the truth.", set: HALL, sfx: [['pop', 'realized'], ['ding', 'truth', 0.5]], cam: frame(2.2, -1.4, { size: 'face', side: -12, push: 0.06 }),
    act(lt, c) { seated(lt, c); HALL.live = true; H.hero.reset().place(2.2, -1.4, 0.1).setFace(lt < c.w('realized') ? 'sad' : 'shock').idle(c.t, 0.4); H.bang.at(lt - c.w('realized'), H.hero, 1.4); } });
  shot({ line: 'Everyone who chose the first door', set: SQ, sfx: [['sparkle', 'first', 0.5]], cam: { pos: [-2, 4.5, 12], look: [-5.5, 5, -4], fov: 60, blur: 0.2, push: 0.03 },
    act(lt, c) { GOLD.pivot.rotation.y = 1.3; queue(lt, 3.4, 7); } });
  shot({ line: 'had been trapped inside a fake life.', set: HALL, sfx: [['thud', 'trapped'], ['tick', 'fake'], ['tick', 'life']], cam: { pos: [-3.2, 6.1, -2.4], look: [-4.6, 3.3, 2.6], fov: 54, blur: 0.4, push: 0.06 },
    act(lt, c) { seated(lt, c); if (lt > c.w('fake')) glitchScreen(screens[2], c.t); } });
  shot({ line: 'I tried running,', set: HALL, sfx: [['whoosh', 'running']], cam: { pos: [0, 4.6, 20], look: [0, 4, 0], fov: 58, blur: 0.2, push: 0.02 },
    act(lt, c) { seated(lt, c); H.hero.reset().place(0, -6 + lt * 7, 0).run(c.t).setFace('scream'); } });
  shot({ line: 'but the mayor appeared behind me.', set: HALL, sfx: [['pop', 'appeared'], ['whoosh', 'appeared', 0.6], ['thud', 'behind', 1.2]], cam: frame(0, 6, { size: 'full', side: 6, low: 0.25 }),
    act(lt, c) { seated(lt, c); const a = c.w('appeared'); H.hero.reset().place(0, 6, 0).setFace(lt < a ? 'worried' : 'shock').idle(c.t); if (lt > a) { H.mayor.reset().place(0, 3.4, 0).setFace('creep').idle(c.t, 0.2); } H.puff.at(lt - a, [0, 0, 3.4]); } });
  shot({ line: 'He grabbed my shoulder and whispered...', set: HALL, sfx: [['thud', 'grabbed', 0.8]], cam: { pos: [2.6, 6, 11], look: [0.2, 5.4, 4.6], fov: 50, blur: 0.5, push: 0.05 },
    act(lt, c) { seated(lt, c); H.hero.reset().place(0, 6, 0).setFace('shock').idle(c.t, 0.3); H.mayor.reset().place(-0.3, 3.6, 0.1).setFace('creep'); H.mayor.pose({ aR: [84, -8], head: [8, -10, 8] }, E.out(remap(lt, c.w('grabbed'), c.w('grabbed') + 0.2))); if (lt > c.w('whispered')) H.mayor.talk(c.t, 0.3); } });
  shot({ line: '"You\'re not supposed to find out."', set: HALL, sfx: [['tick', 'not'], ['thud', 'out', 1]], cam: frame(-0.3, 3.6, { size: 'face', h: 1.08, side: -10, low: 0.4, push: 0.06 }),
    act(lt, c) { seated(lt, c); H.mayor.reset().place(-0.3, 3.6, 0.15).setFace(lt < c.w('out') ? 'say' : 'creep').pose({ head: [6, -6, 10] }); if (lt < c.w('out') + 0.2) H.mayor.talk(c.t, 0.4); } });
  shot({ line: 'Then I looked back at the screens.', set: HALL, sfx: [['whoosh', 'looked', 0.6]], cam: { pos: [1.6, 6.2, 12.5], look: [0, 4.8, -2], fov: 58, blur: 0.3, push: 0.03 },
    act(lt, c) { seated(lt, c); const k = E.out(remap(lt, c.w('looked'), c.w('looked') + 0.4)); H.hero.reset().place(0, 6, lerp(0, Math.PI, k)).setFace('worried').idle(c.t, 0.3); } });
  shot({ line: 'Every single person in town was already trapped.', set: HALL, sfx: [['fall', 'single', 0.5], ['thud', 'trapped', 1.2], ['tick', 'trapped']], cam: { pos: [0, 7, 14], look: [0, 4, -8], fov: 60, blur: 0.08, push: 0, to: { pos: [0, 40, 40], look: [0, 0, -60] }, ease: 'inOut' },
    act(lt, c) { seated(lt, c); H.hero.reset().place(0, 6, Math.PI).setFace('shock'); if (lt > c.w('trapped')) { HALL.staticAll = 1; H.people.forEach(av => av.setFace('creep')); H.copy.setFace('creep'); } } });
});
