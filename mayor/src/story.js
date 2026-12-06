// story.js: "In this town, your birthday decides what job you'll have for the rest of your life."
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import * as THREE from 'three';
import { start, shot, frame, LIGHTS } from './core.js';
import { makeAvatar, FACES, drawFace, FW, FH } from './avatar.js';
import { SETS, room, TEX, floor, building, sky, lampPost, tree, bush, bunting, plant, trashCan, windowPane } from './sets.js';
import { makeSparkles, makeEmote, makePuff } from './fx.js';
import { remap, E, lerp, box, at, grp, sign, glow, mat, canvasTex, rng, PRE } from './util.js';

FACES.stare = ['round', 'none', 'line'];
FACES.creep = ['round', 'none', 'grin'];
LIGHTS.shade = { amb: 0.85, hemi: 0.6, sun: 1.25, dir: [12, 10, 6], sunColor: '#ffd2a0', bg: '#2a2030', exposure: 1.0 };
LIGHTS.hall = { amb: 0.95, hemi: 0.7, sun: 1.0, dir: [-6, 18, 12], sunColor: '#ffe2b8', bg: '#2a1a14', exposure: 1.0 };

// ── job tag: a rounded billboard that pops in above a head ("DOCTOR", "MAYOR")
function makeTag(parent, text, bg, o = {}) {
  const W = 640, H = 220, t = canvasTex(W, H, g => {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.roundRect(14, 22, W - 28, H - 64, 40); g.fill();
    g.fillStyle = bg; g.beginPath(); g.roundRect(10, 10, W - 20, H - 64, 40); g.fill();
    g.lineWidth = 12; g.strokeStyle = '#ffffff'; g.stroke();
    g.beginPath(); g.moveTo(W / 2 - 26, H - 56); g.lineTo(W / 2 + 26, H - 56); g.lineTo(W / 2, H - 14); g.closePath(); g.fillStyle = '#ffffff'; g.fill();
    let size = 112; g.textAlign = 'center'; g.textBaseline = 'middle';
    const fit = () => { g.font = `900 ${size}px Montserrat`; return g.measureText(text).width; }; while (fit() > W - 90) size *= 0.94;
    g.lineJoin = 'round'; g.lineWidth = size * 0.16; g.strokeStyle = 'rgba(0,0,0,0.45)'; g.strokeText(text, W / 2, (H - 54) / 2 + 6);
    g.fillStyle = o.fg || '#ffffff'; g.fillText(text, W / 2, (H - 54) / 2 + 6);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
  if (o.gold) s.material.color.setRGB(1.18, 1.14, 1.05); s.visible = false; parent.add(s); PRE.push(() => { s.visible = false; });
  return { sprite: s, at(dt, av, big = 1) { s.visible = dt >= 0; if (!s.visible) return; const sc = av.root.scale.x, p = av.root.position, k = Math.max(0.001, E.back(remap(dt, 0, 0.28)));
    s.position.set(p.x, p.y + (7.1 + Math.sin(dt * 3) * 0.08) * sc, p.z); const w = 4.2 * big * k * sc; s.scale.set(w, w * H / W, 1); } };
}
// mayor's top hat + sash + mustache, added to an avatar
function dressMayor(av) {
  const hat = grp(at(new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.08, 28), mat('#17171c')), 0, 1.16, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.64, 1.05, 28), mat('#17171c')), 0, 1.68, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.2, 28), mat('#c0392b')), 0, 1.3, 0));
  hat.traverse(m => { if (m.isMesh) m.castShadow = true; }); av.head.add(hat); av.hair.visible = false;
  const stache = box(0.62, 0.14, 0.12, '#f2f2f2', 0.05); stache.position.set(0, 0.47, 0.63); av.head.add(stache);
  const sash = box(0.42, 2.9, 0.06, '#c0392b'); sash.position.set(0, 1, 0.53); sash.rotation.z = 0.78; av.hip.add(sash);
  const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 20), glow('#ffcf3f', 1.15)); medal.rotation.x = Math.PI / 2; medal.position.set(-0.35, 0.7, 0.58); av.hip.add(medal);
  return av;
}
// painted portrait of a past mayor (blocky bust with top hat), for the hall of mayors
function portrait(seed, o) {
  const fc = document.createElement('canvas'); fc.width = FW; fc.height = FH; drawFace(fc.getContext('2d'), o.face || 'smile', { lx: 0, ly: 0 });
  const t = canvasTex(384, 480, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, o.bg); gr.addColorStop(1, '#2b1a12'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#20222a'; g.beginPath(); g.roundRect(46, 330, w - 92, 200, 30); g.fill();                         // suit
    g.fillStyle = '#f4f4f4'; g.beginPath(); g.moveTo(w / 2 - 40, 330); g.lineTo(w / 2 + 40, 330); g.lineTo(w / 2, 420); g.fill();
    g.fillStyle = '#c0392b'; g.save(); g.translate(w / 2, 400); g.rotate(0.75); g.fillRect(-120, -14, 240, 28); g.restore();   // sash
    g.fillStyle = o.skin; g.beginPath(); g.roundRect(w / 2 - 92, 140, 184, 196, 46); g.fill();                        // head
    g.drawImage(fc, w / 2 - 128, 170, 256, 192);
    g.fillStyle = '#17171c'; g.fillRect(w / 2 - 128, 128, 256, 22); g.fillRect(w / 2 - 78, 30, 156, 104); g.fillStyle = '#c0392b'; g.fillRect(w / 2 - 78, 104, 156, 20);  // top hat
    if (o.stache) { g.fillStyle = o.stache; g.beginPath(); g.roundRect(w / 2 - 50, 262, 100, 22, 10); g.fill(); }
  });
  const g = grp(at(box(4.4, 5.4, 0.3, '#c89b3c', 0.08), 0, 0, 0), at(new THREE.Mesh(new THREE.PlaneGeometry(3.7, 4.6), new THREE.MeshLambertMaterial({ map: t })), 0, 0, 0.17));
  g.add(at(sign(o.name, 3.6, 0.7, { bg: '#f4ead2', fg: '#3a2410', weight: 900 }), 0, -3.35, 0.05), at(sign('BORN FEB 29', 3.6, 0.6, { bg: '#f4ead2', fg: '#c0392b', weight: 900 }), 0, -4.0, 0.05));
  const stamp = sign('MISSING', 4.2, 1.2, { bg: '#d62828', fg: '#ffffff', weight: 900, border: '#ffffff' }); stamp.position.set(0, 0.2, 0.3); stamp.rotation.z = 0.22; g.add(stamp);
  return { group: g, stamp };
}
// birthday cake with "16"
function cake(n = '16') {
  const g = grp(at(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.2, 28), mat('#ffb3cf')), 0, 0.6, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.9, 28), mat('#ffffff')), 0, 1.65, 0));
  g.add(at(sign(n, 1.2, 0.8, { bg: '#ffb3cf', fg: '#ffffff', weight: 900 }), 0, 0.62, 1.52));
  for (let i = 0; i < 5; i++) { const a = i * 1.256; g.add(at(box(0.14, 0.7, 0.14, i % 2 ? '#3d8ee8' : '#ffcf3f'), Math.sin(a) * 0.7, 2.45, Math.cos(a) * 0.7), at(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), glow('#ffb43a', 1.9)), Math.sin(a) * 0.7, 2.95, Math.cos(a) * 0.7)); }
  g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g;
}

start(() => {
  // ── TOWN SQUARE: plaza, stage with podium and a big screen, town hall behind
  const sq = { group: grp(sky(), at(floor(220, 120, TEX.grass(), 6), 0, -0.03, -30), at(floor(70, 44, TEX.checker('#e9e2d2', '#d6cdb8'), 4), 0, 0.01, 0)), light: 'outdoor' };
  const G = sq.group, Y = 2.2;   // stage top
  G.add(at(building(40, 21, 10, '#f4efe6', { sign: 'TOWN HALL', signFg: '#7a2c2c', windows: [6, 2], doorColor: '#7a2c2c', signY: 9.2 }), 0, 0, -22));
  const clk = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.3, 28), mat('#ffffff')); clk.rotation.x = Math.PI / 2; clk.position.set(0, 18, -16.7); G.add(clk, at(box(0.15, 1.3, 0.1, '#222'), 0, 18.5, -16.5), at(box(0.9, 0.15, 0.1, '#222'), 0.4, 18, -16.5));
  G.add(at(box(24, Y, 8, '#b9783f', 0.1), 0, Y / 2, -3), at(box(24.4, 0.3, 8.4, '#8a5628'), 0, Y, -3), at(box(24, 0.9, 0.2, '#c0392b'), 0, Y - 0.7, 1.05));
  for (let i = 0; i < 3; i++) G.add(at(box(3, Y * (i + 1) / 3, 1.2, '#d8d2c4'), 13.4, Y * (i + 1) / 6, -0.2 - i * 1.2));
  G.add(at(box(2.4, 3.2, 1.5, '#7a2c2c', 0.08), -5, Y + 1.6, -1.2), at(box(2.7, 0.25, 1.8, '#c89b3c'), -5, Y + 3.25, -1.2), at(sign('★', 1.2, 1.2, { bg: '#7a2c2c', fg: '#ffcf3f' }), -5, Y + 1.9, -0.44));
  const list = canvasTex(320, 420, (g, w, h) => { g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2410'; g.font = '900 34px Montserrat'; g.textAlign = 'center'; g.fillText('BIRTHDAYS', w / 2, 52); g.font = '800 27px Montserrat'; g.textAlign = 'left';
    ['AVA ...... JAN 3', 'MAX ...... MAR 9', 'SAM ...... JUL 21', 'ZOE ...... DEC 12', 'YOU ...... FEB 29'].forEach((l, i) => { g.fillStyle = i === 4 ? '#d62828' : '#3a2410'; g.fillText(l, 30, 118 + i * 58); });
    g.strokeStyle = '#d62828'; g.lineWidth = 6; g.beginPath(); g.ellipse(w / 2, 348, 140, 30, -0.04, 0, 7); g.stroke(); g.font = '900 60px Montserrat'; g.fillStyle = '#d62828'; g.fillText('?', 260, 300); });
  const clip = grp(at(box(2.2, 0.08, 2.8, '#8a5628'), 0, 0, 0), at(new THREE.Mesh(new THREE.PlaneGeometry(2, 2.6), new THREE.MeshLambertMaterial({ map: list })), 0, 0.05, 0)); clip.children[1].rotation.x = -Math.PI / 2; clip.position.set(-5, Y + 3.9, -1.0); clip.rotation.x = 0.38; G.add(clip);
  // screen at the back of the stage: one sign per message, shot shows the one it needs
  G.add(at(box(11, 6, 0.4, '#1d1f26', 0.1), 4, Y + 5, -6.7), at(box(0.4, 3, 0.4, '#1d1f26'), 1, Y + 1, -6.7), at(box(0.4, 3, 0.4, '#1d1f26'), 7, Y + 1, -6.7));
  const scr = {}; for (const [k, txt] of Object.entries({ def: ['YOUR BIRTHDAY', '= YOUR JOB'], jan: 'JANUARY', mar: 'MARCH', jul: 'JULY', dec: 'DECEMBER', feb: 'FEB 29' })) { scr[k] = sign(txt, 10.2, 5.2, { bg: '#1d2f5e', fg: k === 'feb' ? '#ff5a5a' : '#ffd84a', glowing: true, weight: 900 }); scr[k].material.color.setRGB(1.12, 1.12, 1.12); G.add(at(scr[k], 4, Y + 5, -6.45)); }
  const screen = k => { for (const x in scr) scr[x].visible = x === k; };
  G.add(at(box(0.4, 13, 0.4, '#f4f4f4'), -11.5, 6.5, -5.5), at(box(0.4, 13, 0.4, '#f4f4f4'), 11.5, 6.5, -5.5), at(sign('BIRTHDAY CEREMONY', 21, 2.2, { bg: '#c0392b', fg: '#ffffff', border: '#ffcf3f', weight: 900 }), 0, 12.4, -5.4), at(bunting(26, ['#ffcf3f', '#c0392b', '#ffffff', '#3d8ee8']), 0, 11, -5.2));
  const cakeTable = grp(at(box(4, 0.25, 2.6, '#ffffff', 0.05), 0, 2.7, 0), at(box(0.2, 2.6, 0.2, '#7a7e86'), -1.7, 1.3, -1.1), at(box(0.2, 2.6, 0.2, '#7a7e86'), 1.7, 1.3, -1.1), at(box(0.2, 2.6, 0.2, '#7a7e86'), -1.7, 1.3, 1.1), at(box(0.2, 2.6, 0.2, '#7a7e86'), 1.7, 1.3, 1.1), at(cake('16'), 0, 2.82, 0));
  G.add(at(cakeTable, -16, 0, 4));
  for (const x of [-22, 22]) G.add(at(lampPost(), x, 0, 3)); G.add(at(tree(11), -30, 0, -8), at(tree(10), 30, 0, -6), at(tree(9), -26, 0, 14), at(bush(), -18, 0, -6), at(bush(), 18, 0, -6), at(trashCan('#2aa86a'), 10, Y, -5.4));
  sq.reset = () => screen('def');

  // ── HALL OF MAYORS: dark wood interior, a row of portraits
  const hall = { group: room({ floorTex: TEX.wood('#9c6a3c'), tile: 6, wallColor: '#e8d7b5', trim: '#7a2c2c', trimY: 3.4, ceiling: '#3a2a20', w: 40, d: 26, lights: 2 }), light: 'hall' };
  hall.group.add(at(box(40, 0.06, 4, '#a32a2a'), 0, 0.03, 2), at(sign('HALL OF MAYORS', 12, 1.6, { bg: '#7a2c2c', fg: '#ffcf3f', weight: 900 }), 0, 11.8, -5.85), at(plant(), -18, 0, -4.4), at(plant(), 18, 0, -4.4));
  const PM = [['MAYOR EDWIN', '#5a7fa8', '#f6cfa9', 'smile', '#8a5a34'], ['MAYOR RUTH', '#7a8f58', '#d99a6c', 'grin', null], ['MAYOR OTTO', '#9a5a7a', '#eeb98f', 'neutral', '#3a2410'], ['MAYOR LUCY', '#a8865a', '#a36a45', 'smile', null], ['MAYOR FINN', '#5a8a8f', '#f6cfa9', 'grin', null]];
  const ports = PM.map((p, i) => { const q = portrait(i, { name: p[0], bg: p[1], skin: p[2], face: p[3], stache: p[4] }); q.group.position.set((i - 2) * 6.6, 7.6, -5.75); hall.group.add(q.group); return q; });
  hall.reset = () => ports.forEach(p => { p.stamp.visible = false; p.stamp.scale.setScalar(1); });
  const stamps = (lt, times) => ports.forEach((p, i) => { const dt = lt - times[i]; p.stamp.visible = dt >= 0; if (dt >= 0) p.stamp.scale.setScalar(lerp(2.2, 1, E.out(remap(dt, 0, 0.14)))); });

  // ── cast
  const OPT = {
    me: { seed: 1, skin: 'light', hair: 'swoop', hairColor: '#5a3420', top: 'hoodie', topColor: '#2f7de1', bottom: 'jeans', bottomColor: '#3c4f7a' },
    mayor: { seed: 2, skin: 'fair', hair: 'short', hairColor: '#e8e8e8', top: 'suit', topColor: '#20222a', tie: '#c0392b', sleeves: 'long', bottom: 'slacks', bottomColor: '#20222a', shoe: '#17171c', sole: '#0c0c0e', height: 1.05 },
    ava: { seed: 3, skin: 'tan', hair: 'ponytail', hairColor: '#2a1a10', top: 'shirt', topColor: '#ffffff', sleeves: 'long', bottom: 'slacks', bottomColor: '#3d8ee8', glasses: true },
    max: { seed: 4, skin: 'brown', hair: 'buzz', hairColor: '#1b1210', top: 'shirt', topColor: '#2d4a8a', sleeves: 'short', bottom: 'slacks', bottomColor: '#1d2f5e', cap: '#1d2f5e', shoe: '#17171c' },
    sam: { seed: 5, skin: 'light', hair: 'short', hairColor: '#b5651d', top: 'vest', topColor: '#ff8a1e', inner: '#4f79a7', sleeves: 'long', bottom: 'jeans', bottomColor: '#3f74c8', cap: '#ffcf3f', shoe: '#6b4a2a' },
    zoe: { seed: 6, skin: 'deep', hair: 'buns', hairColor: '#17110f', top: 'stripes', topColor: '#7aa05a', stripe: '#3f5a2c', bottom: 'cargo', bottomColor: '#5b5f44' },
  };
  const EXTRA = [['fair', 'long', '#e0b050', 'sweater', '#e84b6a'], ['tan', 'curly', '#2a1a10', 'tee', '#2e9e59'], ['brown', 'short', '#1b1210', 'zip', '#7b3fc4'], ['light', 'bob', '#7a4a2e', 'dress', '#19a7a0'], ['deep', 'afro', '#17110f', 'hoodie', '#f2b01e'], ['fair', 'messy', '#4a2c18', 'jersey', '#e8632b'], ['light', 'spiky', '#2b1b14', 'tee', '#d6336c'], ['tan', 'wavy', '#3a2410', 'cardigan', '#9fd3c7'], ['brown', 'dreads', '#1b1210', 'stripes', '#f4f4f4'], ['fair', 'short', '#c9c9c9', 'shirt', '#a8865a']];
  const cast = set => {
    const c = {}; for (const [k, o] of Object.entries(OPT)) { c[k] = makeAvatar(o); set.group.add(c[k].root); }
    dressMayor(c.mayor);
    c.crowd = EXTRA.map((e, i) => { const a = makeAvatar({ seed: 20 + i, skin: e[0], hair: e[1], hairColor: e[2], top: e[3], topColor: e[4], bottom: i % 3 ? 'jeans' : 'slacks', bottomColor: ['#3f74c8', '#22262b', '#5b5f44'][i % 3], height: 0.92 + (i % 4) * 0.04 }); set.group.add(a.root); return a; });
    return { ...c, sp: makeSparkles(set.group), sp2: makeSparkles(set.group, 9), q: makeEmote(set.group, '?', '#2f7de1'), bang: makeEmote(set.group, '!'), puff: makePuff(set.group),
      tags: { doc: makeTag(set.group, 'DOCTOR', '#e84b6a'), cop: makeTag(set.group, 'POLICE OFFICER', '#1d4fa8'), build: makeTag(set.group, 'CONSTRUCTION WORKER', '#f08a1e'), trash: makeTag(set.group, 'GARBAGE COLLECTOR', '#5b6b3a'),
        baker: makeTag(set.group, 'BAKER', '#c97a2e'), teacher: makeTag(set.group, 'TEACHER', '#2e9e59'), farmer: makeTag(set.group, 'FARMER', '#7a8f2e'), dentist: makeTag(set.group, 'DENTIST', '#19a7a0'),
        mayor: makeTag(set.group, 'MAYOR', '#d4a017', { gold: true }), mayor2: makeTag(set.group, 'MAYOR', '#d4a017', { gold: true }) } };
  };
  const Q = cast(sq), H = cast(hall);
  // crowd slots in front of the stage, facing it. dz/face/turn let a shot push them back or show their faces.
  const SLOTS = [[-7, 6.5], [-3.5, 7], [0, 6.4], [3.6, 7.2], [7.2, 6.6], [-5.4, 10.2], [-1.8, 10.6], [1.8, 10], [5.4, 10.4], [9, 9.6]];
  const crowd = (c, o = {}) => Q.crowd.forEach((a, i) => { const [x, z] = SLOTS[i]; a.reset().place(x, z + (o.dz || 0), o.ry === undefined ? Math.PI : o.ry).setFace(o.face || ['smile', 'neutral', 'grin', 'happy'][i % 4]); if (o.walk) a.walk(-c.t * 0.8 - i, 0.8, 22); else a.idle(c.t + i, o.still ? 0.15 : 1); });
  const onStage = (av, x = 1, z = -2, ry = 0) => av.reset().place(x, z, ry, Y);

  // ───────── HOOK
  shot({ line: 'In this town,', set: sq, sfx: [['whoosh', 0]], cam: { pos: [6, 18, 40], look: [0, 6, 0], fov: 58, blur: 0.05, push: 0, to: { pos: [3, 10, 26] }, ease: 'out' },
    act(lt, c) { crowd(c); onStage(Q.mayor, -5, -2.6).setFace('grin').idle(c.t); } });
  shot({ line: 'your birthday decides', set: sq, sfx: [['pop', 'birthday']], cam: { pos: [3, Y + 5.6, 4], look: [4, Y + 5, -6.5], fov: 58, blur: 0.4, push: 0.06 } });
  shot({ line: "what job you'll have for the rest of your life.", set: sq, sfx: [['pop', 'job', 0.7], ['pop', 'rest', 0.6], ['pop', 'life', 0.7]],
    cam: { pos: [-14, 4.4, 26], look: [-14, 4.2, 14], fov: 58, blur: 0.15, push: 0, to: { pos: [10, 4.4, 26], look: [10, 4.2, 14] }, ease: 'lin' },
    act(lt, c) { const who = [['baker', -12, 'grin'], ['teacher', -4, 'smile'], ['farmer', 4, 'happy'], ['dentist', 12, 'grin']];
      who.forEach(([k, x, f], i) => { const a = Q.crowd[i]; a.reset().place(x, 15, 0).setFace(f).idle(c.t + i); Q.tags[k].at(lt - [0.1, c.w('job'), c.w('rest'), c.w('life')][i], a); }); } });
  shot({ line: 'When you turn 16,', set: sq, sfx: [['sparkle', '16', 0.7]], cam: { pos: [-13.4, 6.4, 13.5], look: [-14.3, 4.4, 3.8], fov: 56, blur: 0.3, push: 0.05 },
    act(lt, c) { Q.ava.reset().place(-12.6, 3.6, -0.35).setFace(lt < c.w('16') ? 'smile' : 'grin').idle(c.t); if (lt > c.w('16')) Q.ava.pose('cheer', remap(lt, c.w('16'), c.w('16') + 0.2)); Q.sp.at(lt - c.w('16'), [-12.6, 0, 3.6], 0.8); } });
  shot({ line: 'everyone must attend a ceremony in the town square.', set: sq, sfx: [['whoosh', 0, 0.6]], cam: { pos: [1, 8.5, 24], look: [0, 6, -2], fov: 60, blur: 0.1, push: 0, to: { pos: [1, 5.2, 16], look: [0, 5.4, -3] }, ease: 'inOut' },
    act(lt, c) { crowd(c); onStage(Q.mayor, -5, -2.6).setFace('smile').idle(c.t); } });
  shot({ line: 'The mayor announces your birthday,', set: sq, cam: frame(-5, -2.6, { size: 'medium', y: Y, side: 12, h: 1.05 }),
    act(lt, c) { onStage(Q.mayor, -5, -2.6).pose('open', 0.7).setFace(lt < c.w('announces') ? 'smile' : 'talk').idle(c.t); if (lt > c.w('announces')) Q.mayor.talk(c.t); } });
  // ───────── THE JOBS
  shot({ line: 'and a job appears above your head.', set: sq, sfx: [['sparkle', 'appears'], ['pop', 'appears', 0.6]], cam: frame(1, -2, { size: 'medium', y: Y, side: -10, dist: 1.25 }),
    act(lt, c) { screen('jan'); onStage(Q.ava).setFace('smile').idle(c.t); const t0 = c.w('appears'); if (lt > t0) Q.ava.setFace('grin'); Q.tags.doc.at(lt - t0, Q.ava); Q.sp.at(lt - t0, [1, Y, -2]); } });
  shot({ line: 'People born in January become doctors.', set: sq, sfx: [['pop', 'doctors', 0.6]], cam: { pos: [-2, Y + 4.6, 8.5], look: [2.2, Y + 4.6, -3], fov: 60, blur: 0.25, push: 0.03 },
    act(lt, c) { screen('jan'); onStage(Q.ava, 0, -2, 0.2).pose(lt > c.w('doctors') ? 'cheer' : 'open', 0.6).setFace('grin').idle(c.t); Q.tags.doc.at(1, Q.ava); } });
  shot({ line: 'People born in March become police officers.', set: sq, sfx: [['sparkle', 'police'], ['pop', 'police', 0.6]], cam: frame(1, -2, { size: 'medium', y: Y, side: 18, dist: 1.25 }),
    act(lt, c) { screen('mar'); onStage(Q.max, 1, -2, 0.1).setFace(lt < c.w('police') ? 'neutral' : 'smirk').idle(c.t); const t0 = c.w('police'); if (lt > t0) Q.max.pose('hips', remap(lt, t0, t0 + 0.2)); Q.tags.cop.at(lt - t0, Q.max); Q.sp.at(lt - t0, [1, Y, -2]); } });
  shot({ line: 'People born in July become construction workers.', set: sq, sfx: [['sparkle', 'construction'], ['pop', 'construction', 0.6]], cam: frame(1, -2, { size: 'medium', y: Y, side: -16, dist: 1.25 }),
    act(lt, c) { screen('jul'); onStage(Q.sam, 1, -2, -0.1).setFace(lt < c.w('construction') ? 'smile' : 'grin').idle(c.t); const t0 = c.w('construction'); if (lt > t0) Q.sam.pose('flex', remap(lt, t0, t0 + 0.2)); Q.tags.build.at(lt - t0, Q.sam); Q.sp.at(lt - t0, [1, Y, -2]); } });
  shot({ line: 'And people born in December become garbage collectors.', set: sq, sfx: [['sad', 'garbage', 0.8], ['pop', 'garbage', 0.5]], cam: frame(1, -2, { size: 'medium', y: Y, side: 10, dist: 1.25 }),
    act(lt, c) { screen('dec'); onStage(Q.zoe, 1, -2, 0).setFace(lt < c.w('garbage') ? 'smile' : 'sad').idle(c.t); const t0 = c.w('garbage'); if (lt > t0) Q.zoe.pose('slump', remap(lt, t0, t0 + 0.3)); Q.tags.trash.at(lt - t0, Q.zoe); } });
  shot({ line: 'Nobody gets to choose.', set: sq, cam: frame(1, -2, { size: 'face', y: Y, side: -8, push: 0.06 }),
    act(lt, c) { screen('dec'); onStage(Q.zoe, 1, -2, 0).setFace('cry').pose('slump').idle(c.t, 0.4); Q.tags.trash.at(1, Q.zoe); } });
  // ───────── MY TURN
  shot({ line: 'When I turned 16,', set: sq, cam: frame(0, 6.4, { size: 'close', side: 160, low: 0.3 }),
    act(lt, c) { crowd(c); Q.crowd[2].root.visible = false; Q.me.reset().place(0, 6.4, Math.PI).setFace('grin').idle(c.t); Q.me.head.rotation.x = -0.18; } });
  shot({ line: 'I walked onto the stage.', set: sq, sfx: [['whoosh', 'stage', 0.5]], cam: { pos: [4, Y + 4.2, 12], look: [6, Y + 3, -2], fov: 60, blur: 0.15, push: 0.02 },
    act(lt, c) { const k = remap(lt, 0, c.d); const x = lerp(12.5, 3, k); Q.me.reset().place(x, -1.6, -Math.PI / 2, Y * remap(x, 13.4, 11.8)).walk(c.t).setFace('grin'); screen('def'); onStage(Q.mayor, -5, -2.6).setFace('smile').idle(c.t); } });
  shot({ line: 'The mayor checked his list,', set: sq, sfx: [['tick', 'list']], cam: { pos: [-5, Y + 7.2, 2.4], look: [-5, Y + 3.0, -2.2], fov: 50, blur: 0.5, push: 0.06 },
    act(lt, c) { onStage(Q.mayor, -5, -2.6).pose({ aL: [60, 10], aR: [60, 10], head: [30, 0, 0] }).setFace('neutral'); } });
  shot({ line: 'looked confused,', set: sq, sfx: [['boing', 'confused', 0.6]], cam: frame(-5, -2.6, { size: 'face', y: Y, side: 10, h: 1.05, push: 0.05 }),
    act(lt, c) { onStage(Q.mayor, -5, -2.6).setFace(lt < c.w('confused') ? 'neutral' : 'sus').idle(c.t, 0.4); Q.mayor.head.rotation.z = lt > c.w('confused') ? 0.15 : 0; Q.q.at(lt - c.w('confused'), Q.mayor, 2); } });
  shot({ line: 'and announced my birthday.', set: sq, sfx: [['thud', 'birthday', 1.2]], cam: { pos: [1.2, Y + 4.6, 17], look: [1.2, Y + 4.4, -3], fov: 60, blur: 0.1, push: 0.04 },
    act(lt, c) { screen(lt < c.w('birthday') ? 'def' : 'feb'); onStage(Q.mayor, -3.3, -2.8, 0.35).pose('open', 0.7).setFace('say').talk(c.t).idle(c.t); } });
  shot({ line: 'Suddenly, everyone started backing away.', set: sq, sfx: [['whoosh', 'backing']], cam: { pos: [0.5, Y + 4.4, -1], look: [0, 4.2, 10], fov: 62, blur: 0.15, push: 0.02 },
    act(lt, c) { const k = E.out(remap(lt, c.w('backing') - 0.3, c.d)); crowd(c, { dz: k * 5, face: lt < c.w('suddenly') + 0.3 ? 'neutral' : 'shock', walk: k > 0 && k < 0.98 }); } });
  shot({ line: 'My job appeared above my head.', set: sq, sfx: [['sparkle', 'appeared'], ['pop', 'appeared', 0.6]], cam: frame(1, -2, { size: 'medium', y: Y, side: 8, dist: 1.25 }),
    act(lt, c) { screen('feb'); const t0 = c.w('appeared'); onStage(Q.me).setFace(lt < t0 ? 'worried' : 'shock').idle(c.t); Q.tags.mayor.at(lt - t0, Q.me); Q.sp.at(lt - t0, [1, Y, -2]); } });
  shot({ line: 'MAYOR.', set: sq, sfx: [['thud', 0, 1.3], ['ding', 0, 0.7]], flash: lt => 0.6 * Math.max(0, 1 - lt / 0.25), cam: { pos: [1, Y + 5.6, 4.4], look: [1, Y + 7.1, -2], fov: 52, blur: 0.5, push: 0.08 },
    act(lt, c) { screen('feb'); onStage(Q.me).setFace('wow').idle(c.t, 0.3); Q.tags.mayor.at(1 + lt, Q.me); Q.sp.at(lt, [1, Y + 2, -2]); } });
  shot({ line: 'Everyone went silent.', set: sq, sfx: [['tick', 'silent', 0.6]], cam: { pos: [1, Y + 4.6, -1.2], look: [1, 4, 12], fov: 62, blur: 0.12, push: 0.03 },
    act(lt, c) { crowd(c, { dz: 5, face: 'stare', still: true }); onStage(Q.me, 1, -2, Math.PI).setFace('worried'); Q.tags.mayor.at(2, Q.me); } });
  shot({ line: 'I thought I was getting the most important job in town.', set: sq, sfx: [['sparkle', 'important', 0.7]], cam: frame(1, -2, { size: 'medium', y: Y, side: -14, low: 0.4 }),
    act(lt, c) { screen('feb'); onStage(Q.me).setFace(lt < c.w('important') ? 'smirk' : 'grin').idle(c.t); if (lt > c.w('important')) Q.me.pose('cheer', remap(lt, c.w('important'), c.w('important') + 0.2)); Q.tags.mayor.at(2, Q.me); Q.sp2.at(lt - c.w('important'), [1, Y, -2]); } });
  // ───────── THE WHISPER
  shot({ line: 'But then the mayor grabbed my arm and whispered,', set: sq, sfx: [['thud', 'grabbed', 1.1]], cam: { pos: [-0.6, Y + 4.4, 8.6], look: [-0.6, Y + 4.2, -2], fov: 58, blur: 0.3, push: 0.04 },
    act(lt, c) { screen('feb'); const g = c.w('grabbed'), k = E.out(remap(lt, g - 0.25, g)); onStage(Q.mayor, lerp(-5, -2.3, k), -2, 0.5 * k).setFace(lt < g ? 'serious' : 'mad').idle(c.t, 0.3); if (k > 0) Q.mayor.pose({ aL: [72, -24] }, k);
      onStage(Q.me, 1, -2, -0.3 * k).setFace(lt < g ? 'grin' : 'shock').idle(c.t); if (lt < g) Q.me.pose('cheer', 1 - k); Q.tags.mayor.at(2, Q.me); Q.bang.at(lt - g, Q.me, 1.4); } });
  shot({ line: "You're not supposed to become mayor until I die.", set: sq, light: 'shade', cam: frame(-2.3, -2, { size: 'face', y: Y, side: 24, low: 0.3, h: 1.05, push: 0.05 }),
    act(lt, c) { onStage(Q.mayor, -2.3, -2, 0.5).pose({ aL: [72, -24] }).setFace(lt < c.w('die') ? 'serious' : 'angry').talk(c.t, 0.4); } });
  shot({ line: 'I laughed,', set: sq, sfx: [['boing', 'laughed', 0.5]], cam: frame(1, -2, { size: 'close', y: Y, side: -18 }),
    act(lt, c) { screen('feb'); onStage(Q.me, 1, -2, -0.4).setFace('laugh').idle(c.t); Q.me.hip.position.y += Math.abs(Math.sin(c.t * 12)) * 0.08; Q.tags.mayor.at(2, Q.me); } });
  shot({ line: "but he wasn't joking.", set: sq, light: 'shade', sfx: [['sad', 'joking', 0.5]], cam: frame(-2.3, -2, { size: 'face', y: Y, side: 12, h: 1.05, push: 0.08 }),
    act(lt, c) { onStage(Q.mayor, -2.3, -2, 0.5).setFace('stare'); } });
  // ───────── THE HALL
  shot({ line: 'Then I noticed something.', set: hall, sfx: [['pop', 'noticed', 0.8]], cam: frame(0, 3, { size: 'close', side: -20 }),
    act(lt, c) { H.me.reset().place(0, 3, -0.2).setFace(lt < c.w('noticed') ? 'neutral' : 'shock').idle(c.t); if (lt > c.w('noticed')) H.me.head.rotation.y = 0.35; H.tags.mayor.at(2, H.me); H.bang.at(lt - c.w('noticed'), H.me, 1.6); } });
  shot({ line: 'Every previous mayor had been born on my exact birthday.', set: hall, sfx: [['tick', 'previous'], ['tick', 'born'], ['thud', 'exact', 0.9]],
    cam: { pos: [-13.2, 6.8, 7], look: [-13.2, 6.4, -5.8], fov: 56, blur: 0.25, push: 0, to: { pos: [6.6, 6.8, 7], look: [6.6, 6.4, -5.8] }, ease: 'inOut' } });
  shot({ line: 'And every single one disappeared', set: hall, sfx: [['thud', 0.02, 0.9], ['thud', 0.36, 0.9], ['thud', 0.76, 0.9], ['thud', 1.15, 0.9], ['thud', 1.5, 0.9]], cam: { pos: [13.2, 6.6, 8], look: [13.2, 6.6, -5.8], fov: 58, blur: 0.2, push: 0, to: { pos: [-13.2, 6.6, 8], look: [-13.2, 6.6, -5.8] }, ease: 'lin' },
    act(lt, c) { const t = i => Math.max(0, (4 - i) / 4 * c.d - 0.12); stamps(lt, [0, 1, 2, 3, 4].map(t)); } });
  shot({ line: 'the day they turned 17.', set: hall, sfx: [['thud', '17', 1.3]], cam: frame(0, 3, { size: 'close', side: 8, push: 0.07, blur: 0.25 }),
    act(lt, c) { stamps(lt, [-9, -9, -9, -9, -9]); H.me.reset().place(0, 3, 0).setFace(lt < c.w('17') ? 'worried' : 'scream').idle(c.t, 0.4); H.tags.mayor.at(2, H.me);
      if (lt > c.w('17')) { H.mayor.reset().place(-2.3, -0.4, 0.3).setFace('creep').idle(c.t, 0.2); } } });
});
