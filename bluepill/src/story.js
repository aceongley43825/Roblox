// story.js: "In this town, every year, everyone who turns 18 must attend a ceremony in the town square."
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import * as THREE from 'three';
import { start, shot, frame, LIGHTS } from './core.js';
import { makeAvatar, FACES } from './avatar.js';
import { SETS, room, TEX, floor, building, sky, lampPost, tree, bunting, table, bed as bedProp, chair } from './sets.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, at, grp, sign, glow, mat, rng, tmat } from './util.js';

FACES.stare = ['round', 'none', 'line'];
FACES.pale = ['small', 'sad', 'wavy'];
LIGHTS.dusk = { amb: 1.15, hemi: 0.9, sun: 1.5, dir: [10, 14, 12], sunColor: '#ffcf96', bg: '#f2b48a', exposure: 1.0 };
LIGHTS.frozen = { amb: 1.1, hemi: 0.9, sun: 1.2, dir: [10, 14, 12], sunColor: '#cfe0ff', bg: '#9fb0c8', exposure: 1.0 };
LIGHTS.hosp = { amb: 1.35, hemi: 1.0, sun: 1.0, dir: [-6, 18, 12], sunColor: '#f0f7ff', bg: '#dfeaf2', exposure: 1.0 };
LIGHTS.night = { amb: 0.3, hemi: 0.22, sun: 0.45, dir: [-6, 16, 8], sunColor: '#7f96ff', bg: '#05081a', exposure: 0.6 };

const SY = 1.6;          // stage floor height
const TF = 40.0;         // the instant time stops: every frozen shot samples motion at this time, so poses match across cuts
const FROZEN_SAT = 0.16;
const v = new THREE.Vector3();

// ── props
function pill(color) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.42, 6, 14), new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.35 })); m.rotation.z = Math.PI / 2; m.castShadow = true; return m; }
function pillTray() {
  const g = grp(at(box(1.7, 0.18, 1.1, '#8e1b2c', 0.05), 0, 0.09, 0), at(box(1.5, 0.05, 0.9, '#b3263a', 0.02), 0, 0.2, 0));
  const gold = pill('#ffc933'), blue = pill('#2f8bff'); gold.position.set(-0.4, 0.42, 0); blue.position.set(0.4, 0.42, 0); g.add(gold, blue);
  g.userData = { gold, blue }; return g;
}
function bird(seed) {
  const g = grp(at(box(0.7, 0.32, 1.1, '#2b2a33', 0.12), 0, 0, 0), at(box(0.34, 0.3, 0.34, '#2b2a33', 0.1), 0, 0.14, 0.62), at(box(0.12, 0.08, 0.26, '#f2b01e'), 0, 0.1, 0.86));
  const wl = grp(at(box(1.3, 0.07, 0.55, '#3a3944'), -0.65, 0, 0)), wr = grp(at(box(1.3, 0.07, 0.55, '#3a3944'), 0.65, 0, 0));
  wl.position.x = -0.3; wr.position.x = 0.3; g.add(wl, wr); g.userData.wings = [wl, wr]; return g;
}

start(() => {
  // ───────── TOWN SQUARE: stage at the back, crowd in front facing it (-z)
  const sq = { group: grp(), light: 'dusk', frozen: false, night: false };
  const G = sq.group, duskSky = sky('#5466c0', '#ffbb8a'), nightSky = sky('#03061a', '#111a3a');
  G.add(duskSky, nightSky, at(floor(220, 140, TEX.concrete('#d8ccb6'), 5), 0, 0, 0));
  const shops = [['BAKERY', '#f8c5c7', '#e84b6a'], ['BANK', '#fff0b8', '#c79a1e'], ['TOWN HALL', '#e9e3d6', '#2c5aa0'], ['DINER', '#bfe3ff', '#2f7de1'], ['BOOKS', '#d6f2c4', '#2e9e59'], ['PHARMACY', '#e4d0ff', '#7b3fc4']];
  shops.forEach((s, i) => G.add(at(building(15, 14 + (i % 2) * 4, 10, s[1], { sign: s[0], signFg: s[2], awning: s[2], windows: [2, 2], doorColor: s[2] }), (i - 2.5) * 16.5, 0, -17)));
  shops.forEach((s, i) => G.add(at(building(15, 13 + ((i + 1) % 2) * 3, 10, s[1], { windows: [2, 2], awning: s[2], doorColor: s[2] }), (i - 2.5) * 16.5, 0, 48, Math.PI)));
  const stage = tmat(TEX.wood('#b97a45')); stage.map.wrapS = stage.map.wrapT = THREE.RepeatWrapping; stage.map.repeat.set(4, 2);
  G.add(at(box(16, SY, 7, stage), 0, SY / 2, -2.5), at(box(16.4, 0.3, 7.4, '#7a4a26'), 0, SY + 0.02, -2.5));
  for (let i = 0; i < 3; i++) G.add(at(box(3, SY * (i + 1) / 3, 0.8, '#8a5628'), 6, SY * (i + 1) / 6, 2.6 - i * 0.8));
  G.add(at(box(16, 10, 0.4, '#7a1f2b'), 0, SY + 5, -6), at(box(16.6, 0.8, 0.6, '#d9a62e'), 0, SY + 10, -6));
  G.add(at(sign(['THE CEREMONY', 'OF EIGHTEEN'], 8.4, 2.6, { bg: '#f4e6c4', fg: '#7a1f2b', border: '#d9a62e' }), 0, 9.4, -5.75));
  G.add(at(bunting(16, ['#d9a62e', '#7a1f2b', '#ffffff']), 0, 12.2, -5.4));
  G.add(at(box(2.4, 3.1, 1.3, '#5a3a22', 0.05), -3.5, SY + 1.55, -0.6), at(box(2.7, 0.25, 1.6, '#d9a62e', 0.05), -3.5, SY + 3.2, -0.6), at(box(0.2, 1.1, 0.2, '#222'), -2.5, SY + 3.85, -0.9), at(box(0.4, 0.4, 0.4, '#333', 0.15), -2.5, SY + 4.45, -0.8));
  for (const x of [-11, 11]) G.add(at(lampPost(), x, 0, 2)); for (const x of [-24, 24, -40, 40]) G.add(at(tree(10), x, 0, -6));
  const trayPodium = at(pillTray(), -3.5, SY + 3.33, -0.4), trayHand = pillTray(), trayFloor = at(pillTray(), 1.1, SY + 0.16, 0.2, 0.5);
  trayFloor.userData.blue.visible = false; trayFloor.rotation.z = 0.08; G.add(trayPodium, trayHand, trayFloor);
  const handPill = pill('#2f8bff'); G.add(handPill);
  const birds = []; { const r = rng(31); for (let i = 0; i < 9; i++) { const b = bird(i); b.userData.u = { xT: -16 + i * 4 + r() * 1.5, y: 14 + r() * 7, z: -8 + r() * 12, v: 3 + r() * 2, p: r() * 6 }; G.add(b); birds.push(b); } }
  // the choice screen: built facing +z, then turned to face the stage
  const tile = (word, sub, bg, fg) => { const t = grp(at(box(5, 3.3, 0.12, glow(bg, 1.0)), 0, 0, -0.08)); const w = sign(word, 4.6, 1.3, { bg, fg, glowing: true, weight: 900 }), s = sign(sub, 4.6, 1.5, { bg, fg, glowing: true, weight: 700 }); w.position.set(0, 0.75, 0); s.position.set(0, -0.8, 0); t.add(w, s); t.userData.mats = [w.material, s.material]; return t; };
  const skip = at(tile('SKIP', ['KEEP YOUR', 'FUTURE'], '#4a5262', '#ffffff'), 0, 1.7, 0.1), yes = at(tile('YES', ['GIVE YOUR BROTHER', 'ALL YOUR', 'REMAINING YEARS'], '#c8262f', '#ffffff'), 0, -1.9, 0.1);
  const screenPanel = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 9.4), new THREE.MeshBasicMaterial({ color: '#0b1a3a', transparent: true, opacity: 0.9 }));
  const screen = grp(screenPanel, at(box(6.3, 0.25, 0.3, glow('#5ab0ff', 1.8)), 0, 4.8, 0), at(box(6.3, 0.25, 0.3, glow('#5ab0ff', 1.8)), 0, -4.8, 0), at(box(0.25, 9.8, 0.3, glow('#5ab0ff', 1.8)), -3.05, 0, 0), at(box(0.25, 9.8, 0.3, glow('#5ab0ff', 1.8)), 3.05, 0, 0),
    at(sign('CHOOSE ONE', 4.6, 0.8, { bg: '#0b1a3a', fg: '#8fd6ff', glowing: true }), 0, 4.0, 0.05), skip, yes);
  at(screen, 1.5, 10.6, 5, Math.PI); G.add(screen);
  const lit = (t, k) => { t.scale.setScalar(1 + 0.07 * k); for (const m of t.userData.mats) m.color.setScalar(1 + 0.9 * k); };
  sq.reset = () => { sq.frozen = false; sq.night = false; screen.visible = false; screen.scale.setScalar(1); lit(skip, 0); lit(yes, 0); trayPodium.visible = true; trayHand.visible = false; trayFloor.visible = false; handPill.visible = false; };
  sq.update = (t, c) => {
    const tt = sq.frozen ? TF : t; duskSky.visible = !sq.night; nightSky.visible = sq.night;
    for (const b of birds) { const u = b.userData.u, x = ((u.xT + 40 + (tt - TF) * u.v) % 80 + 80) % 80 - 40; b.position.set(x, u.y + Math.sin(tt * 1.3 + u.p) * 0.6, u.z); b.rotation.y = Math.PI / 2; const f = Math.sin(tt * 11 + u.p) * 0.75; b.userData.wings[0].rotation.z = -f; b.userData.wings[1].rotation.z = f; b.visible = !sq.night; }
    const pulse = sq.frozen ? 0 : Math.sin(t * 5) * 0.15; trayPodium.userData.gold.material.emissiveIntensity = 0.35 + pulse; trayPodium.userData.blue.material.emissiveIntensity = 0.35 - pulse;
  };

  // ───────── HOSPITAL
  const hosp = { group: room({ floorTex: TEX.checker('#ffffff', '#cfe6f2'), tile: 4, wallColor: '#e6f2f6', trim: '#7cc2b4', trimY: 4.2, w: 30, d: 22, lights: 2 }), light: 'hosp' };
  const bpm = sign('72 BPM', 2.4, 1.2, { bg: '#0d1712', fg: '#4cff7a', glowing: true }), ok = sign(['100%', 'HEALTHY'], 2.4, 1.2, { bg: '#0d1712', fg: '#4cff7a', glowing: true });
  hosp.group.add(at(bedProp('#9fd0f0'), -4, 0, -1.2), at(box(0.2, 6, 0.2, '#9aa0aa'), -0.6, 3, -4.2), at(box(2.8, 1.6, 0.5, '#2b2f38', 0.08), -0.6, 6.4, -4.2), at(bpm, -0.6, 6.4, -3.94), at(ok, -0.6, 6.4, -3.94),
    at(box(0.15, 7.5, 0.15, '#c8ccd4'), -7.4, 3.75, -3), at(box(0.8, 1.2, 0.3, glow('#cfefff', 1.0)), -7.4, 7, -3), at(sign('ROOM 7', 3, 1, { bg: '#2c5aa0', fg: '#fff' }), 6, 9.5, -5.85), at(chair('#7cc2b4'), 9, 0, -3));
  hosp.reset = () => { bpm.visible = true; ok.visible = false; };

  // ───────── HOME (living room)
  const home = SETS.livingRoom({ wall: '#f2dfc4' });
  const cake = grp(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.9, 24), mat('#ffd1e0')), at(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.18, 24), mat('#ff7aa8')), 0, 0.45, 0));
  for (const x of [-0.3, 0.3]) cake.add(at(box(0.12, 0.6, 0.12, '#7fd0ff'), x, 0.8, 0), at(box(0.14, 0.24, 0.14, glow('#ffcf4a', 2.0)), x, 1.25, 0));
  cake.children[0].castShadow = true; at(cake, -5, 2.7 + 0.13 + 0.45, 1.6);
  const bill = sign(['HOSPITAL BILL', '$250,000'], 2.6, 1.6, { bg: '#ffffff', fg: '#c0392b', border: '#9a9a9a' }); bill.rotation.x = -Math.PI / 2; bill.position.set(-4, 2.85, 1.7);
  home.group.add(at(table(4.4, 2.8, '#f4efe6'), -4, 0, 1.6), cake, bill, at(sign('HAPPY 18TH!', 6.4, 1.4, { bg: '#ffcf3f', fg: '#7a1f2b' }), 6, 11, -5.8));
  home.reset = () => { cake.visible = false; bill.visible = false; };

  // ───────── cast
  const OPT = {
    me: { seed: 1, skin: 'light', hair: 'messy', hairColor: '#4a2c18', top: 'hoodie', topColor: '#2f6fd8', bottom: 'jeans', bottomColor: '#3d5a80' },
    dad: { seed: 2, skin: 'tan', hair: 'short', hairColor: '#2a1a10', top: 'shirt', topColor: '#b8402e', sleeves: 'long', bottom: 'jeans', bottomColor: '#38465c', shoe: '#5a3a22', sole: '#2a1a10', height: 1.05 },
    bro: { seed: 3, skin: 'light', hair: 'short', hairColor: '#4a2c18', top: 'tee', topColor: '#f2b01e', bottom: 'shorts', bottomColor: '#2e6f9e', height: 0.75 },
    mayor: { seed: 4, skin: 'fair', hair: 'buzz', hairColor: '#c9c9c9', top: 'suit', topColor: '#23262f', tie: '#c0262d', sleeves: 'long', bottom: 'slacks', bottomColor: '#23262f', shoe: '#111', sole: '#000', glasses: true },
    doc: { seed: 5, skin: 'deep', hair: 'short', hairColor: '#17110f', top: 'shirt', topColor: '#f6f6f6', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a6fb0', glasses: true },
  };
  const SKN = ['fair', 'light', 'tan', 'brown', 'deep', 'dark'], HS = ['short', 'messy', 'curly', 'long', 'bob', 'ponytail', 'buzz', 'afro', 'wavy', 'spiky', 'buns', 'dreads'], TP = ['tee', 'hoodie', 'stripes', 'sweater', 'zip', 'vest', 'cardigan', 'dress', 'shirt'];
  const CC = ['#e8413c', '#2e9e59', '#f2b01e', '#7b3fc4', '#e0228c', '#19a7a0', '#f0892b', '#5b5f66', '#8a5628', '#ffffff'], BC = ['#2a3a5a', '#15151a', '#5b5f44', '#4f79a7', '#6b4a2a', '#3a2a3a'], BT = ['jeans', 'joggers', 'cargo', 'slacks', 'skirt'];
  const SPOTS = [[-12, 7], [-8, 7], [-4, 7], [7.5, 7], [11.5, 7], [-10, 11], [-6, 11], [-2, 11], [2, 11], [6, 11], [10, 11], [-12, 15], [-7, 15], [-1, 15], [4, 15], [9, 15], [13, 15]];
  const cr = rng(77), CROWD = SPOTS.map((p, i) => ({ x: p[0], z: p[1], ry: Math.PI + (cr() - 0.5) * 0.3, face: ['neutral', 'worried', 'smile', 'sus', 'neutral'][i % 5],
    o: { seed: 10 + i, skin: SKN[Math.floor(cr() * 6)], hair: HS[Math.floor(cr() * HS.length)], hairColor: ['#2b1b14', '#7a4a2e', '#17110f', '#d9a441', '#4a2c18'][Math.floor(cr() * 5)], top: TP[Math.floor(cr() * TP.length)], topColor: CC[Math.floor(cr() * CC.length)], sleeves: cr() < 0.5 ? 'long' : 'short', bottom: BT[Math.floor(cr() * BT.length)], bottomColor: BC[Math.floor(cr() * BC.length)], height: 0.95 + cr() * 0.1 } }));
  const cast = (set, keys, crowd = false) => {
    const c = {}; for (const k of keys) { c[k] = makeAvatar(OPT[k]); set.group.add(c[k].root); }
    if (crowd) c.crowd = CROWD.map(p => { const a = makeAvatar(p.o); set.group.add(a.root); return a; });
    return { ...c, sp: makeSparkles(set.group, 5, 16), sp2: makeSparkles(set.group, 9), puff: makePuff(set.group), bang: makeEmote(set.group, '!'), q: makeEmote(set.group, '?', '#2f7de1'), cash: makeEmote(set.group, '$', '#2e9e59') };
  };
  const A = cast(sq, ['me', 'dad', 'bro', 'mayor'], true), Hc = cast(hosp, ['dad', 'bro', 'doc']), Lc = cast(home, ['me', 'dad']);

  // ── square helpers. fz = frozen: motion layers are sampled at TF instead of the clock.
  const crowd = (t, fz, face, walkers = []) => A.crowd.forEach((a, i) => { const p = CROWD[i]; a.reset().place(p.x, p.z, p.ry).setFace(face || p.face); if (walkers.includes(i)) { a.place(p.x, p.z + 0.6, p.ry).walk(fz ? TF + i : t + i); } else a.idle(fz ? TF : t); });
  const dad = (t, fz, face = 'worried', ry = Math.PI) => A.dad.reset().place(0.5, 7, ry).setFace(face).idle(fz ? TF : t);
  const bro = (t, fz, face = 'pale') => A.bro.reset().place(3.6, 7, Math.PI + 0.2).pose('slump', 0.6).setFace(face).idle(fz ? TF : t, 0.6);
  const mayor = (t, fz, face = 'say') => { const m = A.mayor.reset().place(-3.5, -1.9, 0.1, SY).pose('open', 0.5).setFace(face); if (fz) m.idle(TF); else m.idle(t).talk(t, 0.6); return m; };
  const me = (x = 1.5, z = -0.8, ry = 0) => A.me.reset().place(x, z, ry, SY);
  const handPos = (av, side = 'R') => { av.root.updateMatrixWorld(true); return (side === 'R' ? av.handR : av.handL).getWorldPosition(v); };
  let HAND = null; const square = (t, fz, o = {}) => { sq.frozen = fz; if (HAND && t >= HAND.s) trayPodium.visible = false; crowd(t, fz, o.crowdFace, o.walkers); dad(t, fz, o.dadFace); bro(t, fz, o.broFace); mayor(t, fz, o.mayorFace); };
  const frozenSat = FROZEN_SAT;

  // ───────── HOOK
  shot({ line: 'In this town,', set: sq, sfx: [['whoosh', 0]], cam: { pos: [12, 15, 42], look: [0, 6, -2], fov: 55, blur: 0.05, push: 0.03 },
    act(lt, c) { square(c.t, false, { mayorFace: 'smile' }); A.mayor.pose('idle', 1); } });
  shot({ line: 'every year,', set: sq, sfx: [['tick', 'every'], ['tick', 'year']], cam: { pos: [0, 9.4, 4.5], look: [0, 9.4, -5.8], fov: 56, blur: 0.25, push: 0.05 } });
  shot({ line: 'everyone who turns 18', set: sq, sfx: [['pop', '18']], cam: { pos: [-2, 5.4, 1.2], look: [-4, 4.4, 11], fov: 60, blur: 0.35, push: 0.04 },
    act(lt, c) { square(c.t, false, { crowdFace: lt < c.w('18') ? 'neutral' : 'worried' }); } });
  shot({ line: 'must attend a ceremony in the town square.', set: sq, sfx: [['whoosh', 'ceremony', 0.7]], cam: { pos: [-26, 9, 20], look: [0, 4, -1], fov: 55, blur: 0.08, push: 0, to: { pos: [-15, 9, 27], look: [1, 4, -1] }, ease: 'lin' },
    act(lt, c) { square(c.t, false, { mayorFace: 'smile' }); } });
  shot({ line: "You're given two pills.", set: sq, sfx: [['pop', 'two'], ['sparkle', 'pills', 0.6]], cam: { pos: [-3.5, 6.6, 3.4], look: [-3.5, 5.3, -0.4], fov: 50, blur: 0.8, push: 0.04 },
    act(lt, c) { square(c.t, false); A.mayor.pose('idle', 1); A.sp2.at(lt - c.w('pills'), [-3.5, SY + 1.4, -0.4], 0.35); } });
  shot({ line: 'The gold pill makes you rich overnight.', set: sq, sfx: [['sparkle', 'rich']], cam: { pos: [-3.9, 6.3, 2.4], look: [-3.9, 5.35, -0.4], fov: 46, blur: 1.0, push: 0.05 },
    act(lt, c) { square(c.t, false); A.mayor.pose('idle', 1); A.sp.at(lt - c.w('rich'), [-3.9, SY + 1.5, -0.4], 0.35); } });
  shot({ line: 'But the blue pill?', set: sq, sfx: [['tick', 'blue'], ['tick', 'pill']], cam: { pos: [-3.1, 6.3, 2.4], look: [-3.1, 5.35, -0.4], fov: 46, blur: 1.0, push: 0.06 },
    act(lt, c) { square(c.t, false); A.mayor.pose('idle', 1); } });
  shot({ line: 'Nobody knows what happens when you take it.', set: sq, sfx: [['pop', 'nobody'], ['pop', 'happens', 0.6]], cam: { pos: [-5, 5.6, 2.4], look: [-6.5, 4.4, 11], fov: 58, blur: 0.4, push: 0.04 },
    act(lt, c) { square(c.t, false, { crowdFace: 'worried' }); A.q.at(lt - c.w('nobody'), A.crowd[1], 3); A.bang.at(lt - c.w('happens'), A.crowd[6], 3); } });

  // ───────── BACKSTORY
  shot({ line: 'This year, I turned 18.', set: home, sfx: [['ding', '18']], cam: frame(-3.2, -0.4, { size: 'medium', side: 10 }),
    act(lt, c) { cake.visible = true; Lc.me.reset().place(-2.6, -0.4, -0.2).setFace(lt < c.w('18') ? 'neutral' : 'smile').idle(c.t); } });
  shot({ line: 'My little brother had been sick for months,', set: hosp, sfx: [['sad', 'sick', 0.6]], cam: { pos: [-1.6, 8.6, 3.2], look: [-4, 2.8, -1.2], fov: 58, blur: 0.35, push: 0.03 },
    act(lt, c) { Hc.bro.reset().place(-4, 1.2, 0, 2.6).setFace(lt < c.w('sick') ? 'sleepy' : 'pale'); Hc.bro.root.rotation.x = -Math.PI / 2; Hc.bro.hip.position.y += Math.sin(c.t * 2) * 0.03;
      Hc.dad.reset().place(0.6, 1.8, -Math.PI / 2 - 0.3).setFace('sad').pose('slump', 0.5).idle(c.t, 0.5); } });
  shot({ line: "and the doctors said he didn't have much time left.", set: hosp, sfx: [['thud', 'left']], cam: { pos: [2.4, 4.6, 12], look: [2.2, 4.2, 1], fov: 58, blur: 0.3, push: 0.03 },
    act(lt, c) { Hc.bro.reset().place(-4, 1.2, 0, 2.6).setFace('sleepy'); Hc.bro.root.rotation.x = -Math.PI / 2;
      Hc.doc.reset().place(4, 1, -0.7).pose('open', 0.5).setFace(lt < c.w('said') ? 'serious' : 'say').talk(c.t, 0.8).idle(c.t); if (lt > c.w('time')) Hc.doc.setFace('sad');
      Hc.dad.reset().place(0.4, 1.6, 0.6).setFace(lt < c.w('left') ? 'worried' : 'cry').idle(c.t); } });
  shot({ line: 'My dad begged me to take the gold pill', set: home, sfx: [['pop', 'begged', 0.7], ['sparkle', 'gold', 0.5]], cam: frame(3.5, 2, { size: 'close', facing: Math.PI / 2, side: -50 }),
    act(lt, c) { Lc.dad.reset().place(3.5, 2, Math.PI / 2).pose({ aL: [72, -34], aR: [72, -34], head: [-8, 0, 0] }).setFace(lt < c.w('begged') ? 'worried' : 'cry').idle(c.t); if (lt > c.w('take')) Lc.dad.setFace('cry').talk(c.t, 0.5);
      Lc.me.reset().place(7.6, 2, -Math.PI / 2).setFace('worried').idle(c.t); } });
  shot({ line: 'so we could afford his treatment.', set: home, sfx: [['tick', 'afford'], ['thud', 'treatment', 0.7]], cam: { pos: [-4, 7, 5.2], look: [-4, 2.8, 1.6], fov: 52, blur: 0.5, push: 0.05 },
    act(lt, c) { bill.visible = true; Lc.dad.reset().place(-1, 3.2, -Math.PI / 2 - 0.3).pose({ aR: [70, 6] }).setFace('cry').idle(c.t); } });

  // ───────── CEREMONY DAY
  shot({ line: 'When ceremony day arrived,', set: sq, sfx: [['whoosh', 0, 0.8]], cam: { pos: [0, 12, 34], look: [0, 7, -6], fov: 55, blur: 0.05, push: 0.02 },
    act(lt, c) { sq.frozen = false; mayor(c.t, false, 'smile').pose('idle'); A.crowd.forEach((a, i) => { if (i % 3 === 0) { const p = CROWD[i]; a.reset().place(p.x + 12 - lt * 3, p.z + 4, -Math.PI / 2).walk(c.t + i).setFace('smile'); } }); } });
  shot({ line: 'the entire town gathered to watch.', set: sq, sfx: [['pop', 'gathered', 0.5], ['pop', 'watch', 0.5]], cam: { pos: [16, 14, 30], look: [0, 3, 5], fov: 55, blur: 0.05, push: 0.03 },
    act(lt, c) { sq.frozen = false; mayor(c.t, false, 'smile').pose('idle'); A.crowd.forEach((a, i) => { const p = CROWD[i], d0 = (i % 6) * 0.14, k = E.out(remap(lt, d0, d0 + c.d * 0.7)); a.reset().place(p.x, p.z + (1 - k) * 12, p.ry).setFace(p.face); if (k < 1) a.walk(c.t + i); else a.idle(c.t); });
      const k = E.out(remap(lt, 0.1, c.d * 0.8)); A.dad.reset().place(0.5, 7 + (1 - k) * 12, Math.PI).setFace('worried'); if (k < 1) A.dad.walk(c.t); A.bro.reset().place(3.6, 7 + (1 - k) * 12, Math.PI).setFace('pale'); if (k < 1) A.bro.walk(c.t, 0.8); } });
  shot({ line: 'I walked onto the stage,', set: sq, sfx: [['thud', 'stage', 0.6]], cam: { pos: [5.5, 6.2, 5.6], look: [3, 4.4, -0.8], fov: 60, blur: 0.3, push: 0.02 },
    act(lt, c) { square(c.t, false, { mayorFace: 'smile' }); A.mayor.pose('idle'); const k = remap(lt, 0, c.w('stage') + 0.2); const m = me(lerp(7.5, 1.5, k), -0.8, k < 1 ? -Math.PI / 2 : 0).setFace('serious'); if (k < 1) m.walk(c.t, 0.8); else m.idle(c.t); } });
  HAND = shot({ line: 'and the mayor handed me both pills.', set: sq, sfx: [['pop', 'handed'], ['sparkle', 'pills', 0.5]], cam: { pos: [0.2, 5.8, 5.4], look: [0.2, 5.0, -0.9], fov: 56, blur: 0.4, push: 0.03 },
    act(lt, c) { square(c.t, false); trayPodium.visible = false; trayHand.visible = true;
      A.mayor.reset().place(-1.6, -0.9, Math.PI / 2, SY).pose('carry').setFace(lt < c.w('handed') ? 'smile' : 'say').idle(c.t); if (lt > c.w('handed')) A.mayor.talk(c.t, 0.5);
      const m = me(1.8, -0.9, -Math.PI / 2).setFace('serious').idle(c.t); const k = E.inOut(remap(lt, c.w('handed'), c.w('handed') + 0.6)); if (k > 0.5) m.pose('carry', clamp((k - 0.5) * 2));
      trayHand.position.set(lerp(-1.6 + 1.75, 1.8 - 1.75, k), SY + 3.25, -0.9); trayHand.rotation.y = Math.PI / 2; A.sp2.at(lt - c.w('pills'), [trayHand.position.x, SY + 1.6, -0.9], 0.3); } });
  shot({ line: 'I decided to take the blue pill.', set: sq, sfx: [['pop', 'blue']], cam: frame(1.5, -0.8, { size: 'close', y: SY, side: -14 }),
    act(lt, c) { square(c.t, false); const m = me().setFace(lt < c.w('decided') ? 'worried' : 'serious').idle(c.t); if (lt > c.w('blue')) { m.pose({ aR: [112, 10] }, remap(lt, c.w('blue'), c.w('blue') + 0.2)); handPill.visible = true; const h = handPos(m); handPill.position.set(h.x, h.y + 0.25, h.z + 0.3); } } });
  shot({ line: 'But the second I swallowed it,', set: sq, sfx: [['whoosh', 'swallowed', 0.5], ['pop', 'it']], cam: frame(1.5, -0.8, { size: 'face', y: SY, side: 8, push: 0.05 }),
    act(lt, c) { square(c.t, false); const ts = c.w('swallowed'), m = me().setFace(lt < ts ? 'serious' : lt < c.w('it') + 0.1 ? 'sleepy' : 'shock').idle(c.t);
      const k = remap(lt, ts - 0.25, ts); m.pose({ aR: [150, -28] }, k); if (lt < ts + 0.05) { handPill.visible = true; const h = handPos(m); handPill.position.set(h.x, h.y + 0.25, h.z + 0.3); } } });
  shot({ line: 'everything stopped.', set: sq, sfx: [['thud', 'stopped', 1.3], ['tick', 'stopped']], cam: { pos: [8, 8, 26], look: [0, 4.5, -1], fov: 56, blur: 0.06, push: 0.0 },
    flash(lt) { return Math.max(0, 1 - Math.abs(lt - (this.ts || 99)) / 0.18) * 0.85; }, sat(lt) { return lt < (this.ts || 99) ? 1.24 : FROZEN_SAT; },
    act(lt, c) { c.shot.ts = c.w('stopped'); const fz = lt >= c.shot.ts; square(c.t, fz, { walkers: [0, 12] }); me().setFace('shock').idle(c.t); if (!fz) A.crowd[0].walk(c.t); } });
  // everything after this point is frozen except the narrator
  const FZ = { light: 'frozen', sat: FROZEN_SAT };
  shot({ line: 'The birds froze in the sky.', set: sq, ...FZ, sfx: [['tick', 'froze']], cam: { pos: [-1, 2.6, 4], look: [0, 18, -4], fov: 64, blur: 0.05, push: 0.03 },
    act(lt, c) { square(c.t, true, { walkers: [0, 12] }); } });
  shot({ line: 'People stopped moving.', set: sq, ...FZ, sfx: [['tick', 'stopped'], ['tick', 'moving']], cam: { pos: [-14, 5, 22], look: [-6, 3.6, 10], fov: 58, blur: 0.2, push: 0.03, to: { pos: [-10, 5, 22] }, ease: 'lin' },
    act(lt, c) { square(c.t, true, { walkers: [0, 12] }); } });
  shot({ line: 'Even the mayor was frozen in the middle of a sentence.', set: sq, ...FZ, sfx: [['tick', 'frozen'], ['pop', 'sentence', 0.6]], cam: frame(-3.5, -1.9, { size: 'face', y: SY, side: 14, push: 0.05 }),
    act(lt, c) { square(c.t, true); } });
  shot({ line: 'Then a giant screen appeared in front of me.', set: sq, ...FZ, sfx: [['whoosh', 'screen'], ['sparkle', 'appeared']], cam: { pos: [2.6, 7.4, -5.5], look: [1.2, 9.6, 5], fov: 64, blur: 0.1, push: 0.03 },
    act(lt, c) { square(c.t, true); me().setFace('shock').idle(c.t); const k = E.back(remap(lt, c.w('screen'), c.w('screen') + 0.4)); screen.visible = k > 0.001; screen.scale.set(Math.max(0.001, k), Math.max(0.001, k), 1); } });
  shot({ line: 'It showed two choices.', set: sq, ...FZ, sfx: [['pop', 'two', 0.7]], cam: { pos: [1.5, 9.4, -5.5], look: [1.5, 10.6, 5], fov: 60, blur: 0.05, push: 0.05 },
    act(lt, c) { square(c.t, true); me().setFace('worried').idle(c.t); screen.visible = true; } });
  shot({ line: 'SKIP. Keep your future.', set: sq, ...FZ, sfx: [['tick', 'skip']], cam: { pos: [1.5, 12.3, -4.6], look: [1.5, 12.3, 5], fov: 50, blur: 0.05, push: 0.05 },
    act(lt, c) { square(c.t, true); screen.visible = true; lit(skip, remap(lt, c.w('skip'), c.w('skip') + 0.15) * (0.7 + 0.3 * Math.sin(c.t * 8))); } });
  shot({ line: 'YES. Give your brother all your remaining years.', set: sq, ...FZ, sfx: [['thud', 'yes'], ['sad', 'years', 0.5]], cam: { pos: [1.5, 9.4, -4.6], look: [1.5, 8.9, 5], fov: 50, blur: 0.05, push: 0.05 },
    act(lt, c) { square(c.t, true); screen.visible = true; lit(yes, remap(lt, c.w('yes'), c.w('yes') + 0.15) * (0.7 + 0.3 * Math.sin(c.t * 8))); } });
  shot({ line: 'I realized I was the only person who could move.', set: sq, ...FZ, sfx: [['whoosh', 'only', 0.5]], cam: frame(1.5, -0.8, { size: 'medium', y: SY, side: 48 }),
    act(lt, c) { square(c.t, true); screen.visible = true; const m = me(1.5, -0.8, 0.3).setFace(lt < c.w('only') ? 'worried' : 'shock').idle(c.t); m.head.rotation.y += Math.sin(c.t * 2.6) * 0.7; } });
  shot({ line: 'I looked at my dad, frozen in the crowd,', set: sq, ...FZ, cam: frame(0.5, 7, { size: 'close', h: 1.05, facing: Math.PI, side: -12, push: 0.05 }),
    act(lt, c) { square(c.t, true); } });
  shot({ line: 'then thought about my little brother.', set: sq, ...FZ, sfx: [['sad', 'brother', 0.5]], cam: frame(3.6, 7, { size: 'face', h: 0.75, facing: Math.PI + 0.2, side: 10, push: 0.06 }),
    act(lt, c) { square(c.t, true); } });
  shot({ line: 'I pressed YES.', set: sq, ...FZ, sfx: [['ding', 'yes'], ['sparkle', 'yes'], ['whoosh', 'yes', 0.6]], cam: { pos: [2.4, 7.2, -5.5], look: [1.3, 8.6, 5], fov: 62, blur: 0.1, push: 0.04 },
    flash(lt) { return Math.max(0, 1 - Math.abs(lt - (this.ty || 99) - 0.15) / 0.2) * 0.6; },
    act(lt, c) { square(c.t, true); screen.visible = true; const ty = c.w('yes'); c.shot.ty = ty; lit(yes, remap(lt, ty - 0.1, ty) * 1.4);
      const m = me(1.5, -0.8, -0.1).setFace('serious').idle(c.t).pose({ aR: [100, 18] }, remap(lt, c.w('pressed') - 0.1, c.w('pressed') + 0.15));
      A.sp.at(lt - ty, [1.5, SY, -0.8], 1); const k = E.in(remap(lt, ty + 0.1, ty + 0.5)); if (k >= 1) m.root.visible = false; else m.size(1 - k * 0.999); A.puff.at(lt - ty - 0.35, [1.5, SY, -0.8]); } });
  // time starts again: the narrator is gone from here on (never reset() again in the square)
  shot({ line: 'Suddenly, everything started moving again.', set: sq, sfx: [['whoosh', 0], ['pop', 'moving', 0.6]], cam: { pos: [8, 8, 26], look: [0, 4.5, -1], fov: 56, blur: 0.06, push: 0.02 },
    sat(lt) { return lerp(FROZEN_SAT, 1.24, remap(lt, 0, 0.3)); }, flash(lt) { return Math.max(0, 0.5 - lt * 2.5); },
    act(lt, c) { square(c.t, false); trayPodium.visible = false; trayFloor.visible = true; } });
  shot({ line: 'My brother collapsed,', set: sq, sfx: [['thud', 'collapsed', 1.2]], cam: frame(2, 7, { size: 'full', facing: Math.PI, side: -16 }),
    act(lt, c) { square(c.t, false); trayPodium.visible = false; trayFloor.visible = true; const tc = c.w('collapsed'), k = E.in(remap(lt, tc, tc + 0.4));
      A.bro.reset().place(3.6, 7, Math.PI, k * 0.4).setFace(k > 0 ? 'sleepy' : 'pale'); A.bro.root.rotation.x = k * Math.PI / 2; if (k <= 0) A.bro.pose('slump', 0.6).idle(c.t);
      if (lt > tc) { A.dad.setFace('shock'); A.dad.head.rotation.y = -0.8; A.bang.at(lt - tc, A.dad, 2); } } });
  shot({ line: 'then opened his eyes.', set: sq, sfx: [['sparkle', 'eyes'], ['ding', 'eyes', 0.5]], cam: { pos: [3.6, 6.2, 7.3], look: [3.6, 0.6, 10.2], fov: 50, blur: 0.4, push: 0.05 },
    act(lt, c) { square(c.t, false); trayPodium.visible = false; trayFloor.visible = true; A.bro.reset().place(3.6, 7, Math.PI, 0.4).setFace(lt < c.w('opened') ? 'sleepy' : lt < c.w('eyes') + 0.2 ? 'wow' : 'smile'); A.bro.root.rotation.x = Math.PI / 2;
      A.sp2.at(lt - c.w('eyes'), [3.6, 0, 9.4], 0.6); A.dad.reset().place(0.4, 10.6, Math.PI / 2 + 0.3).setFace('worried').pose({ aR: [60, 10] }).idle(c.t); } });
  shot({ line: 'The doctors later confirmed he was completely healthy.', set: hosp, sfx: [['ding', 'healthy'], ['sparkle', 'healthy', 0.6]], cam: { pos: [-0.5, 5.2, 13], look: [-1, 3.8, 0], fov: 58, blur: 0.25, push: 0.03 },
    act(lt, c) { const th = c.w('healthy'); bpm.visible = lt < th; ok.visible = lt >= th;
      Hc.bro.reset().place(-4, -1.6, 0, 2.25 - 0.75).sit(1.0).setFace(lt < th ? 'smile' : 'grin').idle(c.t); if (lt > th) Hc.bro.pose('cheer', remap(lt, th, th + 0.2));
      Hc.doc.reset().place(6.2, 0.8, -0.6).pose('open', 0.6).setFace(lt < c.w('confirmed') ? 'smile' : 'say').idle(c.t); if (lt > c.w('confirmed') && lt < th + 0.3) Hc.doc.talk(c.t, 0.7);
      Hc.dad.reset().place(2.6, 2.6, -0.5).setFace(lt < th ? 'happy' : 'love').idle(c.t); } });

  // ───────── ENDING
  shot({ line: 'But when my dad turned around,', set: sq, sfx: [['whoosh', 'turned', 0.6]], cam: frame(0.5, 7, { size: 'medium', h: 1.05, facing: Math.PI, side: 14 }),
    act(lt, c) { square(c.t, false, { mayorFace: 'smile' }); trayPodium.visible = false; trayFloor.visible = true; const k = E.out(remap(lt, c.w('turned'), c.w('turned') + 0.45));
      A.dad.reset().place(0.5, 7, lerp(Math.PI / 2, Math.PI, k)).setFace(k < 1 ? 'happy' : 'smile').idle(c.t); A.bro.reset().place(3.6, 7, -Math.PI / 2 - 0.3).setFace('grin').idle(c.t); } });
  shot({ line: 'I was gone.', set: sq, sfx: [['sad', 'gone', 0.7]], cam: { pos: [0.8, 5.6, 6.2], look: [1.4, 2.6, -0.6], fov: 54, blur: 0.4, push: 0.06 },
    act(lt, c) { square(c.t, false); trayPodium.visible = false; trayFloor.visible = true; A.mayor.reset().place(-3.5, -1.9, 0.4, SY).setFace('worried').idle(c.t); A.mayor.head.rotation.y += Math.sin(c.t * 2) * 0.6; } });
  shot({ line: 'And nobody in town ever saw me again.', set: sq, light: 'night', sat: 0.85, sfx: [['whoosh', 0, 0.5], ['sad', 'again', 0.6]], cam: { pos: [0.5, 5.4, 14], look: [0.5, 3.6, 0], fov: 56, blur: 0.1, push: 0, to: { pos: [0.5, 17, 42], look: [0, 5, -2] }, ease: 'inOut' },
    act(lt, c) { sq.night = true; trayPodium.visible = false; trayFloor.visible = true; A.dad.reset().place(0.5, 5, Math.PI).setFace('sad').pose('slump', 0.5).idle(c.t, 0.4); A.bro.reset().place(2.6, 5.4, Math.PI + 0.3).setFace('sad').idle(c.t, 0.4); } });
});
