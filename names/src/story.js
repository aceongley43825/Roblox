// story.js: "In this town, hearing someone say your real name could be the last thing you ever hear."
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import * as THREE from 'three';
import { start, shot, frame, LIGHTS } from './core.js';
import { makeAvatar, FACES } from './avatar.js';
import { SETS, room, TEX, desk, chair, table, windowPane, bookshelf, plant, sky } from './sets.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, box, at, grp, sign, glow, canvasTex, rng, PRE } from './util.js';

FACES.stare = ['round', 'none', 'line'];
FACES.creep = ['round', 'none', 'grin'];
FACES.oops = ['round', 'up', 'o'];
LIGHTS.under = { amb: 1.35, hemi: 0.9, sun: 1.3, dir: [-6, 18, 12], sunColor: '#ff9a8a', bg: '#170809', exposure: 1.0 };
LIGHTS.dim = { amb: 0.95, hemi: 0.7, sun: 0.95, dir: [-6, 18, 12], sunColor: '#dfe4ff', bg: '#1b2236', exposure: 1.0 };

// "HELLO my name is" sticker on the chest. tag.ink(k): 0 = clean, 1 = soaked black.
function nameTag(av, name) {
  const t = canvasTex(256, 192, (g, w, h) => {
    g.fillStyle = '#e8322e'; g.beginPath(); g.roundRect(0, 0, w, h, 22); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 46px Montserrat'; g.fillText('HELLO', w / 2, 34); g.font = '700 22px Montserrat'; g.fillText('my name is', w / 2, 68);
    g.fillRect(14, 88, w - 28, 90); g.fillStyle = '#111'; let s = 60; g.font = `900 ${s}px Montserrat`;
    while (g.measureText(name).width > w - 44 && s > 12) { s -= 2; g.font = `900 ${s}px Montserrat`; } g.fillText(name, w / 2, 134);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.79), new THREE.MeshLambertMaterial({ map: t, transparent: true }));
  m.position.set(0.45, 0.42, 0.506); av.torso.add(m);
  PRE.push(() => m.material.color.setScalar(1));
  return { mesh: m, ink(k) { m.material.color.setScalar(1 - 0.93 * E.out(k)); } };
}
// rows of trapped blocky people, for the screens
const crowdTex = (live = true) => canvasTex(640, 360, (g, w, h) => {
  g.fillStyle = '#1e070a'; g.fillRect(0, 0, w, h); const r = rng(31), cs = ['#2f7de1', '#e8632b', '#2e9e59', '#f2b01e', '#7b3fc4', '#e0228c', '#19a7a0', '#d9dde3'];
  for (let row = 0; row < 7; row++) { const s = 8 + row * 5, y = 60 + row * 36, n = Math.floor(w / (s * 2.2));
    for (let i = 0; i < n; i++) { const x = (i + (row % 2) * 0.5) * s * 2.2 + r() * 3; g.fillStyle = cs[Math.floor(r() * cs.length)]; g.fillRect(x, y, s * 1.6, s * 1.6); g.fillStyle = '#eeb98f'; g.fillRect(x + s * 0.3, y - s, s, s); } }
  if (live) { g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(34, 30, 11, 0, 7); g.fill(); g.font = '900 30px Montserrat'; g.textBaseline = 'middle'; g.fillText('LIVE', 52, 31); }
  g.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
});
const hole = (r = 2.6) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: '#050304' })); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; return m; };

start(() => {
  // ── sets
  const street = SETS.street({ shops: [['BURGERS', '#f8c5c7', '#e84b6a'], ['TOYS', '#bfe3ff', '#2f7de1'], ['TOWN HALL', '#fff0b8', '#e8632b'], ['BOOKS', '#d6f2c4', '#2e9e59'], ['PETS', '#e4d0ff', '#7b3fc4']] });
  const horn = grp(at(box(0.5, 0.5, 0.9, '#5a5f6b'), 0, 0, 0)); { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.3, 1.6, 20, 1, true), new THREE.MeshLambertMaterial({ color: '#c9ced8', side: THREE.DoubleSide })); c.rotation.x = Math.PI / 2; c.position.z = 1.2; horn.add(c); const d = new THREE.Mesh(new THREE.CircleGeometry(0.95, 20), new THREE.MeshBasicMaterial({ color: '#2a2d33' })); d.position.z = 0.6; horn.add(d); }
  at(horn, 8, 10.2, 8.6); horn.rotation.x = 0.2; street.group.add(horn);
  const offTex = canvasTex(64, 36, g => { g.fillStyle = '#15161b'; g.fillRect(0, 0, 64, 36); });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshBasicMaterial({ map: offTex, toneMapped: false })), onTex = crowdTex();
  street.group.add(at(box(17, 10, 0.6, '#22252c'), 0, 21, -1.8), at(box(0.6, 8, 0.6, '#22252c'), -5, 13, -2), at(box(0.6, 8, 0.6, '#22252c'), 5, 13, -2)); at(screen, 0, 21, -1.45); street.group.add(screen);
  const sHole = hole(); at(sHole, -6, 0, 3); street.group.add(sHole);
  street.reset = () => { screen.material.map = offTex; screen.material.color.setScalar(1); horn.position.x = 8; sHole.visible = false; sHole.scale.setScalar(1); };

  const cls = SETS.classroom({ board: ['CLASS RULES', '1. FAKE NAMES ONLY', '2. NEVER SAY A REAL NAME'] });
  const myDesks = grp(); const SEAT = { kid1: -6, buddy: -2, me: 2, kid2: 6 };
  for (const x of Object.values(SEAT)) myDesks.add(at(desk(), x, 0, 6), at(chair('#2b7de0'), x, 0, 4.1));
  cls.group.add(myDesks); cls.reset = () => { cls.desks.visible = false; };

  const home = SETS.livingRoom({ sofa: '#6b8fd8' });
  const homeTv = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.6), new THREE.MeshBasicMaterial({ map: crowdTex(), toneMapped: false })); at(homeTv, 11.78, 3.3, 0, -Math.PI / 2); home.group.add(homeTv);

  const cave = { group: room({ floorTex: TEX.concrete('#6a5458'), tile: 5, wallColor: '#5a3a46', trim: '#7a3a44', trimY: 3, ceiling: '#1a0c10', w: 40, d: 28, lights: 0 }), light: 'under' };
  const eyes = [-1, 1].map(s => at(box(2.6, 1.1, 0.2, glow('#ff2a2a', 2.2), 0.3), s * 2.6, 9.5, -5.8)); cave.group.add(...eyes, at(sign('SIGN HERE', 2.6, 0.8, { bg: '#f1e2c0', fg: '#5a1010' }), -6, 4.2, -5.8));
  const cHole = hole(2.4); at(cHole, 1.0, 0, 2); cave.group.add(cHole);
  const shade = '#2a1030', hand = grp(at(box(1.5, 7, 1.5, shade, 0.3), 0, -0.5, 0), at(box(1.9, 1.6, 1.1, shade, 0.3), 0, 3.6, 0), ...[-0.65, -0.2, 0.25, 0.7].map(x => at(box(0.38, 1.1, 0.4, shade, 0.15), x, 4.8, 0)), at(box(0.4, 0.9, 0.4, shade, 0.15), -1.1, 3.9, 0));
  hand.rotation.y = Math.PI / 2; at(hand, 0.9, -8, 2, Math.PI / 2); cave.group.add(hand);
  cave.reset = () => { hand.position.y = -8; for (const e of eyes) e.scale.y = 1; };

  const office = { group: room({ floorTex: TEX.wood('#8a5a34'), tile: 6, wallColor: '#e8d9b8', trim: '#7a4a2a', trimY: 4.4, w: 32, d: 22, lights: 1 }), light: 'indoor' };
  const list = sign(['CHOSEN THIS WEEK', 'TOMMY  X', 'SARAH  X', 'DEV  X', 'ROSA', '???'], 5, 5.4, { bg: '#fbfbf8', fg: '#b01818', border: '#5a3a20', weight: 800 });
  office.group.add(at(table(8, 3, '#6b3e22', 2.7), 0, 0, 2.6), at(box(0.2, 1.2, 0.2, '#222'), 2.6, 3.4, 2.4), at(box(0.45, 0.6, 0.45, '#333', 0.2), 2.6, 4.2, 2.5),
    at(sign("MAYOR'S OFFICE", 7, 1.4, { bg: '#7a4a2a', fg: '#ffe7a0' }), 0, 10.4, -5.85), at(list, 7.5, 6.4, -5.84), at(windowPane(5, 5), -7.5, 6.5, -5.85), at(bookshelf(5, 7), 12, 0, -5), at(plant(), -13, 0, -4.6),
    at(box(0.25, 10, 0.25, '#d9dde3'), -12, 5, -3), at(box(3, 1.9, 0.1, '#2f6fd8'), -10.4, 9, -3));
  const xMark = at(box(0.9, 0.14, 0.05, '#d00'), 8.7, 5.7, -5.78); xMark.rotation.z = 0.6; office.group.add(xMark);

  const under = { group: room({ floorTex: TEX.concrete('#6e5a5c'), tile: 6, wallColor: '#4a2c34', trim: '#5a2a34', trimY: 3, ceiling: '#1a0c10', w: 120, d: 90, back: -70, lights: 0 }), light: 'under' };
  { // the missing: hundreds of instanced blocky people fading into the dark
    const r = rng(77), pts = []; for (let z = -4; z > -64; z -= 3.2) for (let x = -54; x <= 54; x += 2.8) { if (Math.abs(x) < 11 && z > -6) continue; pts.push([x + (r() - 0.5) * 1.2, z + (r() - 0.5) * 1.2]); }
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 4, 1), new THREE.MeshLambertMaterial(), pts.length), head = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.62, 0.62, 1.2, 16), new THREE.MeshLambertMaterial(), pts.length);
    const M = new THREE.Matrix4(), cs = ['#2f7de1', '#e8632b', '#2e9e59', '#f2b01e', '#7b3fc4', '#e0228c', '#19a7a0', '#d9dde3', '#c0392b'], sk = ['#f6cfa9', '#eeb98f', '#d99a6c', '#a36a45', '#7b4a31'];
    pts.forEach(([x, z], i) => { M.makeRotationY((r() - 0.5) * 0.4).setPosition(x, 2, z); body.setMatrixAt(i, M); M.makeRotationY(0).setPosition(x, 4.6, z); head.setMatrixAt(i, M); body.setColorAt(i, new THREE.Color(cs[Math.floor(r() * cs.length)])); head.setColorAt(i, new THREE.Color(sk[Math.floor(r() * sk.length)])); });
    body.receiveShadow = true; under.group.add(body, head, at(sign('LIVE', 2.4, 1, { bg: '#ff2a2a', fg: '#fff', glowing: true }), 0, 11, -10));
  }

  // ── cast: identical options in every set
  const OPT = {
    me: { seed: 1, skin: 'light', hair: 'messy', hairColor: '#5a3418', top: 'hoodie', topColor: '#f28c28', bottom: 'jeans', bottomColor: '#3f5f8f', tag: 'PICKLES' },
    buddy: { seed: 3, skin: 'tan', hair: 'spiky', hairColor: '#17110f', top: 'tee', topColor: '#2f7de1', bottom: 'joggers', bottomColor: '#22262b', tag: 'NOODLE' },
    dad: { seed: 2, skin: 'light', hair: 'short', hairColor: '#2b1b14', top: 'shirt', topColor: '#8fb0d8', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a3f4a', shoe: '#2a2a30', sole: '#111', glasses: true, height: 1.1, tag: 'MEATLOAF' },
    mom: { seed: 4, skin: 'fair', hair: 'long', hairColor: '#7a4a2e', top: 'cardigan', topColor: '#f4f1ea', inner: '#2e9e59', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a4a6b', shoe: '#2a2a30', sole: '#111', tag: 'SPOON' },
    teacher: { seed: 5, skin: 'deep', hair: 'bob', hairColor: '#17110f', top: 'sweater', topColor: '#7b3fc4', sleeves: 'long', bottom: 'skirt', bottomColor: '#22262b', glasses: '#b01818', height: 1.05, tag: 'MRS. GLUE' },
    mayor: { seed: 6, skin: 'fair', hair: 'short', hairColor: '#b9bcc4', top: 'suit', topColor: '#23252c', tie: '#c0392b', sleeves: 'long', bottom: 'slacks', bottomColor: '#23252c', shoe: '#111', sole: '#000', height: 1.1, tag: 'MAYOR' },
    bigmac: { seed: 7, skin: 'brown', hair: 'buzz', hairColor: '#1b1210', top: 'jersey', topColor: '#e84b4b', number: '99', bottom: 'cargo', bottomColor: '#5b5f44', tag: 'BIG MAC' },
    wetsock: { seed: 8, skin: 'light', hair: 'curly', hairColor: '#e8632b', top: 'stripes', topColor: '#f4f4f4', stripe: '#2f7de1', bottom: 'shorts', bottomColor: '#274b8f', tag: 'WET SOCK' },
    cheese: { seed: 9, skin: 'tan', hair: 'ponytail', hairColor: '#f2c94c', top: 'vest', topColor: '#f2b01e', sleeves: 'long', bottom: 'jeans', bottomColor: '#4f79a7', tag: 'CHEESE STICK' },
    grandpa: { seed: 10, skin: 'light', hair: 'bald', top: 'cardigan', topColor: '#7a8a5a', inner: '#e9e3d0', sleeves: 'long', bottom: 'slacks', bottomColor: '#6b5a44', glasses: true, height: 0.95, tag: 'GRANDPA TOES' },
    wifi: { seed: 11, skin: 'deep', hair: 'afro', hairColor: '#17110f', top: 'zip', topColor: '#19a7a0', sleeves: 'long', bottom: 'joggers', bottomColor: '#15151a', tag: 'WIFI PASSWORD' },
    moth: { seed: 12, skin: 'fair', hair: 'buns', hairColor: '#9a9aa2', top: 'dress', topColor: '#e0228c', bottom: 'skirt', bottomColor: '#e0228c', height: 0.95, tag: 'MOTHBALL' },
    kid1: { seed: 13, skin: 'brown', hair: 'dreads', hairColor: '#1b1210', top: 'hoodie', topColor: '#2e9e59', bottom: 'jeans', bottomColor: '#274b8f', height: 0.95, tag: 'TATER TOT' },
    kid2: { seed: 14, skin: 'light', hair: 'wavy', hairColor: '#f2c94c', top: 'tee', topColor: '#e0228c', bottom: 'skirt', bottomColor: '#7b3fc4', height: 0.95, tag: 'GLITTER' },
  };
  const cast = (set, keys) => {
    const c = {}; for (const k of keys) { c[k] = makeAvatar(OPT[k]); c[k].tag = nameTag(c[k], OPT[k].tag); set.group.add(c[k].root); }
    return { ...c, sp: makeSparkles(set.group), puff: makePuff(set.group), bang: makeEmote(set.group, '!'), bang2: makeEmote(set.group, '!!'), q: makeEmote(set.group, '?', '#2f7de1'), shh: makeEmote(set.group, '...', '#555') };
  };
  const S = cast(street, ['bigmac', 'wetsock', 'cheese', 'grandpa', 'wifi', 'moth', 'me', 'buddy']);
  const C = cast(cls, ['me', 'buddy', 'teacher', 'kid1', 'kid2']);
  const H = cast(home, ['me', 'dad', 'mom']);
  const V = cast(cave, ['mayor']), O = cast(office, ['mayor']);
  const U = cast(under, ['buddy', 'moth', 'wifi', 'kid1', 'grandpa']);
  const glitch = (av, t, amt = 1) => { const f = Math.floor(t * 14); av.setFace(['shock', 'stare', 'scream', 'blank', 'creep', 'shock'][f % 6]); av.root.position.x += Math.sin(t * 97) * 0.18 * amt; av.head.rotation.z += Math.sin(t * 71) * 0.25 * amt; };
  const vanish = (av, sp, puff, lt, t0, pos) => { const dt = lt - t0; if (dt < 0) return; sp.at(dt, pos); av.setFace('scream'); av.pose({ aL: [20, 70], aR: [20, 70] }); const k = E.in(remap(dt, 0.15, 0.5)); if (k >= 1) av.root.visible = false; else av.size(av.baseHeight * (1 - k * 0.999)); puff.at(dt - 0.35, pos); };
  const seat = (av, x) => av.reset().place(x, 4.1, 0).sit(1.5);
  const townies = (c, skip = []) => { const P = { bigmac: [-9, 1.5, 0.3], wetsock: [-4.5, 3, -0.2], cheese: [3.5, 2.5, 0.2], wifi: [9, 1.2, -0.3] }; for (const [k, p] of Object.entries(P)) if (!skip.includes(k)) S[k].reset().place(p[0], p[1], p[2]).setFace('smile').idle(c.t); };

  // ───────── HOOK: the rule
  shot({ line: 'In this town,', set: street, sfx: [['whoosh', 0]], cam: { pos: [2, 5, 26], look: [0, 6.5, 0], fov: 60, blur: 0.1, push: 0.02 },
    act(lt, c) { S.bigmac.reset().place(-10 + lt * 4, 3.5, Math.PI / 2).walk(c.t).setFace('grin'); S.wetsock.reset().place(6 - lt * 3.5, 1.5, -Math.PI / 2).walk(c.t).setFace('smile'); S.cheese.reset().place(1.5, 4.5, 0.2).setFace('happy').idle(c.t); } });
  shot({ line: 'hearing someone say your real name', set: street, cam: frame(-1.2, 2.5, { size: 'medium', side: -18, dist: 1.25 }),
    act(lt, c) { S.bigmac.reset().place(-3.4, 2.5, 0.9).pose('open', 0.5).setFace(lt < c.w('say') ? 'smirk' : 'say').idle(c.t); if (lt > c.w('say')) S.bigmac.talk(c.t); S.wetsock.reset().place(1.2, 2.5, -0.9).setFace(lt < c.w('real') ? 'smile' : 'worried').idle(c.t); } });
  shot({ line: 'could be the last thing you ever hear.', set: street, sfx: [['tick', 'last'], ['thud', 'hear', 0.8]], cam: frame(1.2, 2.5, { size: 'face', side: -24, push: 0.07 }),
    act(lt, c) { S.wetsock.reset().place(1.2, 2.5, -0.6).setFace(lt < c.w('hear') ? 'worried' : 'shock').idle(c.t, 0.4); } });
  shot({ line: 'Because the second anyone says your real name out loud,', set: street, cam: { pos: [0, 4.6, 13.5], look: [0, 4.2, 2], fov: 58, blur: 0.35 },
    act(lt, c) { S.cheese.reset().place(-2.4, 2, 0.5).setFace(lt < c.w('says') ? 'smirk' : 'say').idle(c.t); if (lt > c.w('says')) { S.cheese.talk(c.t); S.cheese.pose('point', remap(lt, c.w('says'), c.w('says') + 0.15)); } S.moth.reset().place(2.4, 2, -0.5).setFace(lt < c.w('name') ? 'smile' : 'shock').idle(c.t); } });
  shot({ line: 'you disappear.', set: street, sfx: [['sparkle', 'disappear'], ['whoosh', 'disappear', 0.7], ['pop', 'disappear', 0.6]], cam: frame(2.4, 2, { size: 'full', side: 8 }),
    act(lt, c) { S.moth.reset().place(2.4, 2, -0.3).setFace('shock').idle(c.t, 0.4); vanish(S.moth, S.sp, S.puff, lt, c.w('disappear'), [2.4, 0, 2]); } });
  shot({ line: "It doesn't matter who says it.", set: street, cam: frame(0, 2, { size: 'full', side: -6 }),
    act(lt, c) { S.wifi.reset().place(-2, 2, 0.3).setFace('serious').pose('shrug', remap(lt, c.w('matter'), c.w('matter') + 0.2)).idle(c.t); S.bigmac.reset().place(2, 2, -0.3).setFace('worried').idle(c.t); } });
  shot({ line: 'Your parents,', set: home, cam: { pos: [-4, 4.6, 9], look: [-4, 3.6, -3], fov: 58, blur: 0.3 },
    act(lt, c) { H.dad.reset().place(-6, -3.1, 0).sit(1.6).setFace('smile').idle(c.t); H.mom.reset().place(-2, -3.1, 0).sit(1.6).setFace('smile').idle(c.t); H.mom.pose('wave'); H.mom.armR.rotation.z += Math.sin(c.t * 14) * 0.25; } });
  shot({ line: 'your friends,', set: cls, cam: frame(0, 4.1, { size: 'medium', y: -0.6, side: 4, dist: 1.2 }),
    act(lt, c) { seat(C.buddy, -2).setFace('grin').idle(c.t); seat(C.me, 2).setFace('happy').idle(c.t); C.buddy.pose({ aR: [150, 20] }); } });
  shot({ line: 'even a stranger.', set: street, sfx: [['pop', 'stranger', 0.7]], cam: frame(5, 3, { size: 'close', side: 16 }),
    act(lt, c) { S.wifi.reset().place(5, 3, 0.4).setFace(lt < c.w('stranger') ? 'neutral' : 'sus').idle(c.t); S.q.at(lt - c.w('stranger'), S.wifi, 2); } });
  shot({ line: "That's why everyone has to use fake names.", set: street, cam: { pos: [0, 5, 17], look: [0, 4.2, 2], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { townies(c); S.me.reset().place(0, 4, 0).setFace('smile').idle(c.t); S.me.pose('open', remap(lt, c.w('fake'), c.w('fake') + 0.2)); } });
  // the roll call: tag + face for each fake name
  const roll = (key, line, side, face = 'grin', sfx = []) => shot({ line, set: street, sfx: [['pop', 0, 0.8], ...sfx], cam: frame(0, 2.5, { size: 'close', side, y: -0.1 }),
    act(lt, c) { S[key].reset().place(0, 2.5, 0).setFace(face).pose('open', 0.6).idle(c.t); S[key].hip.position.y += Math.sin(remap(lt, 0, 0.25) * Math.PI) * 0.4; } });
  roll('bigmac', 'Some people go by Big Mac,', 10);
  roll('wetsock', 'Wet Sock,', -12, 'cute');
  roll('cheese', 'Cheese Stick,', 14, 'wink');
  roll('grandpa', 'Grandpa Toes,', -10, 'happy');
  roll('wifi', 'and WiFi Password.', 12, 'smug');

  // ───────── CLASS: the slip
  shot({ line: 'But yesterday,', set: cls, sfx: [['whoosh', 0]], cam: { pos: [-2, 7.5, 21], look: [0, 4, 3], fov: 58, blur: 0.12, push: 0.03 },
    act(lt, c) { seat(C.kid1, -6).setFace('neutral').idle(c.t); seat(C.buddy, -2).setFace('smile').idle(c.t); seat(C.me, 2).setFace('smile').idle(c.t); seat(C.kid2, 6).setFace('sleepy').idle(c.t); C.teacher.reset().place(12, 1.5, -0.9).pose('point').setFace('talk').talk(c.t); } });
  shot({ line: 'my best friend accidentally said my real name in class.', set: cls, sfx: [['pop', 'name', 0.8]], cam: frame(0, 4.1, { size: 'medium', y: -0.6, side: -6, dist: 1.1 }),
    act(lt, c) { const tn = c.w('name'); seat(C.me, 2).setFace(lt < tn ? 'smile' : 'shock').idle(c.t); seat(C.buddy, -2).idle(c.t);
      C.buddy.head.rotation.y = 0.5; if (lt < tn + 0.1) { C.buddy.setFace(lt < c.w('accidentally') ? 'grin' : 'say').talk(c.t); } else { C.buddy.setFace('oops').pose({ aL: [150, -38], aR: [150, -38] }, remap(lt, tn, tn + 0.15)); } } });
  shot({ line: 'Everyone went silent.', set: cls, sfx: [['tick', 'silent']], cam: { pos: [3, 6, 17], look: [0, 3.6, 3], fov: 56, blur: 0.15, push: 0.05 },
    act(lt, c) { seat(C.kid1, -6).setFace('shock'); C.kid1.head.rotation.y = 0.6; seat(C.buddy, -2).setFace('oops').pose({ aL: [150, -38], aR: [150, -38] }); seat(C.me, 2).setFace('shock'); seat(C.kid2, 6).setFace('shock'); C.kid2.head.rotation.y = -0.6; C.teacher.reset().place(12, 1.5, -1.1).setFace('shock'); C.shh.at(lt - 0.2, C.me, 3); } });
  shot({ line: 'I looked down at my desk,', set: cls, cam: frame(2, 4.1, { size: 'close', y: -0.6, side: 12 }),
    act(lt, c) { seat(C.me, 2).setFace('worried').idle(c.t, 0.3); C.me.pose({ head: [26, 0, 0] }, E.out(remap(lt, c.w('down'), c.w('down') + 0.3))); } });
  shot({ line: 'and my name tag started turning black.', set: cls, sfx: [['sad', 'black', 0.6], ['tick', 'turning']], cam: { pos: [2.6, 4.4, 7.2], look: [2.45, 3.4, 4.5], fov: 54, blur: 0.7, push: 0.06 },
    act(lt, c) { seat(C.me, 2).setFace('worried'); C.me.pose({ head: [26, 0, 0] }); C.me.tag.ink(remap(lt, c.w('turning'), c.d)); } });
  shot({ line: 'My teacher screamed,', set: cls, sfx: [['whoosh', 'screamed', 0.7]], cam: frame(11, 2, { size: 'close', side: -40 }),
    act(lt, c) { C.teacher.reset().place(11, 2, -0.9).setFace(lt < c.w('screamed') ? 'shock' : 'scream').idle(c.t); if (lt > c.w('screamed')) C.teacher.pose({ aL: [20, 70], aR: [20, 70] }, remap(lt, c.w('screamed'), c.w('screamed') + 0.12)); } });
  shot({ line: "Don't let anyone say it again!", set: cls, sfx: [['thud', 0, 1.2], ['pop', 'again']], cam: frame(11, 2, { size: 'face', side: -30, low: 0.3, push: 0.08 }),
    act(lt, c) { C.teacher.reset().place(11, 2, -0.7).setFace(lt < c.w('again') ? 'angry' : 'scream').pose('point').talk(c.t, 1.4); C.bang2.at(lt, C.teacher, c.d + 1); } });

  // ───────── HOME: the truth
  shot({ line: 'I ran home', set: home, sfx: [['whoosh', 0]], cam: { pos: [10, 4.2, 14], look: [10, 3.8, 1], fov: 60, blur: 0.2, push: 0, to: { pos: [2, 4.2, 14], look: [2, 3.8, 1] }, ease: 'lin' },
    act(lt, c) { H.me.reset().place(12 - lt * 14, 2, -Math.PI / 2).run(c.t).setFace('cry'); H.me.tag.ink(1); } });
  shot({ line: 'and begged my parents to explain.', set: home, cam: { pos: [6, 5, 10], look: [-2.5, 3.4, -2], fov: 58, blur: 0.25 },
    act(lt, c) { H.dad.reset().place(-6, -3.1, 0.2).sit(1.6).setFace('serious').idle(c.t); H.mom.reset().place(-2, -3.1, 0).sit(1.6).setFace('worried').idle(c.t); H.me.reset().place(1.5, 1, -0.7).pose('open').setFace(lt < c.w('begged') ? 'cry' : 'say').talk(c.t).idle(c.t); H.me.tag.ink(1); } });
  shot({ line: "That's when my dad told me the truth.", set: home, cam: frame(-6, -3.1, { size: 'close', y: -0.45, side: 14, h: 1.1 }),
    act(lt, c) { H.dad.reset().place(-6, -3.1, 0.2).sit(1.6).setFace(lt < c.w('told') ? 'serious' : 'say').idle(c.t); if (lt > c.w('told')) H.dad.talk(c.t, 0.6); H.dad.lookAt(1.5, 1); } });

  // ───────── THE DEAL
  shot({ line: 'Years ago,', set: cave, sfx: [['whoosh', 0], ['thud', 'ago', 0.8]], cam: { pos: [1, 5.5, 15], look: [0, 6.5, -2], fov: 60, blur: 0.1, push: 0.05 },
    act(lt, c) { V.mayor.reset().place(-1.6, 2, Math.PI / 2).setFace('neutral').idle(c.t); for (const e of eyes) e.scale.y = Math.sin(lt * 3) > 0.95 ? 0.1 : 1; } });
  shot({ line: 'the mayor made a deal', set: cave, sfx: [['rise', 'mayor'], ['thud', 'deal']], cam: { pos: [-0.4, 4.6, 11.5], look: [0, 3.6, 2], fov: 58, blur: 0.25 },
    act(lt, c) { const k = E.out(remap(lt, 0, c.w('deal'))); hand.position.y = lerp(-8, -0.4, k); V.mayor.reset().place(-1.6, 2, Math.PI / 2).setFace(lt < c.w('deal') ? 'smirk' : 'grin').idle(c.t, 0.3); V.mayor.pose('point', k); if (lt > c.w('deal')) { const s = Math.sin((lt - c.w('deal')) * 18) * 0.12; V.mayor.armR.rotation.x += s; hand.position.y += s * 0.6; } } });
  shot({ line: 'with something underneath our town.', set: cave, sfx: [['fall', 'underneath', 0.8]], cam: { pos: [4, 4.2, 12], look: [1, 4.5, 0], fov: 58, blur: 0.2, push: 0, to: { pos: [3, 6, 10], look: [0, 9.5, -6] } },
    act(lt, c) { hand.position.y = -0.4; V.mayor.reset().place(-1.6, 2, Math.PI / 2).setFace('grin').pose('point'); for (const e of eyes) e.scale.y = lt > c.w('underneath') ? 1.4 : 1; } });
  shot({ line: 'Anyone whose real name was spoken', set: street, cam: { pos: [-2, 4.6, 14], look: [-3, 4, 3], fov: 58, blur: 0.3 },
    act(lt, c) { S.bigmac.reset().place(-0.4, 3, -0.7).pose('point').setFace(lt < c.w('spoken') ? 'smirk' : 'say').idle(c.t); S.bigmac.talk(c.t, 0.6); S.wifi.reset().place(-6, 3, 0.6).setFace(lt < c.w('name') ? 'neutral' : 'shock').idle(c.t); } });
  shot({ line: 'would be taken underground.', set: street, sfx: [['fall', 'taken'], ['thud', 'underground']], cam: frame(-6, 3, { size: 'full', side: 6, low: 0.05 }),
    act(lt, c) { sHole.visible = true; sHole.scale.setScalar(Math.max(0.01, E.back(remap(lt, 0, 0.3)))); const k = E.in(remap(lt, c.w('taken'), c.w('underground') + 0.2));
      S.wifi.reset().place(-6, 3, 0.3, -k * 6).setFace('scream').pose({ aL: [175, 20], aR: [175, 20] }); if (k >= 1) S.wifi.root.visible = false; } });
  shot({ line: "But the mayor wasn't protecting us.", set: office, cam: frame(0, 0, { size: 'medium', side: 10, h: 1.1 }),
    act(lt, c) { O.mayor.reset().place(0, 0, 0).setFace(lt < c.w('protecting') ? 'smile' : 'smug').idle(c.t); if (lt > c.w('protecting')) O.mayor.pose('hips', 0.8); } });
  shot({ line: 'He was secretly choosing who disappeared.', set: office, sfx: [['tick', 'choosing'], ['pop', 'disappeared', 0.7]], cam: { pos: [4.6, 6, 6], look: [7.5, 5.6, -5.5], fov: 58, blur: 0.4, push: 0.04 },
    act(lt, c) { O.mayor.reset().place(5, -3.6, 0.5).setFace('smug').pose({ aR: [120, -10] }).idle(c.t); O.mayor.lookAt(7.5, -6); xMark.visible = lt > c.w('disappeared'); } });

  // ───────── THE BROADCAST
  shot({ line: 'Then the town speakers turned on.', set: street, sfx: [['thud', 'turned'], ['tick', 'on']], cam: { pos: [4.5, 8.4, 15], look: [8, 10, 8.6], fov: 56, blur: 0.4, push: 0.05 },
    act(lt, c) { if (lt > c.w('turned')) horn.position.x = 8 + Math.sin(c.t * 80) * 0.05; } });
  shot({ line: 'The mayor announced,', set: office, sfx: [['pop', 'announced', 0.6]], cam: frame(0, 0, { size: 'close', side: -12, h: 1.1 }),
    act(lt, c) { O.mayor.reset().place(0.2, 0, 0).pose({ aR: [70, -10] }).setFace(lt < c.w('announced') ? 'smirk' : 'say').idle(c.t); if (lt > c.w('announced')) O.mayor.talk(c.t); } });
  shot({ line: '"Tonight, everyone will learn the truth."', set: office, cam: frame(0.2, 0, { size: 'face', side: 6, low: 0.3, h: 1.1, push: 0.07 }),
    act(lt, c) { O.mayor.reset().place(0.2, 0, 0).setFace(lt < c.w('truth') + 0.2 ? 'say' : 'creep'); if (lt < c.w('truth') + 0.2) O.mayor.talk(c.t, 0.6); } });
  shot({ line: 'Suddenly, every screen in town', set: street, sfx: [['whoosh', 0], ['pop', 'screen']], cam: { pos: [0, 2.5, 22], look: [0, 12, -1], fov: 64, blur: 0.15, push: 0.03 },
    flash: lt => 0, act(lt, c) { townies(c, ['wifi']); for (const k of ['bigmac', 'wetsock', 'cheese']) { S[k].setFace(lt < c.w('screen') ? 'neutral' : 'shock'); S[k].head.rotation.x = -0.5; }
      if (lt > c.w('screen')) { screen.material.map = onTex; screen.material.color.setScalar(1 + 0.8 * (1 - remap(lt, c.w('screen'), c.w('screen') + 0.3))); } } });
  shot({ line: 'showed a room filled with thousands of missing people.', set: street, cam: { pos: [0, 16, 10], look: [0, 21, -1.45], fov: 56, blur: 0.2, push: 0.1 },
    act(lt, c) { screen.material.map = onTex; } });
  shot({ line: 'Then the camera zoomed in.', set: under, sfx: [['rise', 'zoomed', 0.8]], cam: { pos: [0, 9, 34], look: [0, 4, -10], fov: 62, blur: 0.15, push: 0, to: { pos: [0, 5.2, 14], look: [0, 4.2, 2], fov: 34 }, ease: 'inOut', t0: 0 },
    act(lt, c) { U.buddy.reset().place(0, 2, 0).setFace('sad').idle(c.t); U.moth.reset().place(-4.5, 0.5, 0.2).setFace('cry').idle(c.t); U.wifi.reset().place(4.5, 0.5, -0.2).setFace('sad').idle(c.t); U.kid1.reset().place(-8.5, -1, 0.3).setFace('worried').idle(c.t); U.grandpa.reset().place(8.5, -1, -0.2).setFace('sad').idle(c.t); } });
  shot({ line: 'My best friend was down there.', set: under, sfx: [['sad', 'there', 0.6]], cam: frame(0, 2, { size: 'medium', side: 10 }),
    act(lt, c) { U.buddy.reset().place(0, 2, 0.1).setFace('sad').pose('slump').idle(c.t); U.moth.reset().place(-4.5, 0.5, 0.2).setFace('cry').idle(c.t); U.wifi.reset().place(4.5, 0.5, -0.2).setFace('sad').idle(c.t); } });
  shot({ line: 'He looked directly into the camera and said,', set: under, sfx: [['tick', 'directly']], cam: frame(0, 2, { size: 'close', side: 0 }),
    act(lt, c) { U.buddy.reset().place(0, 2, 0).setFace(lt < c.w('looked') ? 'sad' : 'serious', { lx: 0 }); U.buddy.head.rotation.x = lt < c.w('looked') ? 0.3 : lerp(0.3, 0, remap(lt, c.w('looked'), c.w('looked') + 0.2)); } });
  shot({ line: '"Whatever you do,', set: under, cam: frame(0, 2, { size: 'face', side: 0, push: 0.05 }),
    act(lt, c) { U.buddy.reset().place(0, 2, 0).setFace('say').talk(c.t, 0.7); } });
  shot({ line: "don't trust your dad.\"", set: under, sfx: [['thud', 'dad', 1.2]], cam: frame(0, 2, { size: 'face', side: 0, push: 0.12, dist: 0.85 }),
    act(lt, c) { U.buddy.reset().place(0, 2, 0).setFace(lt < c.w('dad') + 0.2 ? 'say' : 'worried'); if (lt < c.w('dad') + 0.2) U.buddy.talk(c.t, 0.7); U.bang.at(lt - c.w('dad'), U.buddy, 3); } });

  // ───────── BUTTON: dad
  shot({ line: 'Then my dad grabbed my shoulder.', set: home, light: 'dim', sfx: [['thud', 'grabbed', 1.2]], cam: frame(0, 2, { size: 'medium', side: -10 }),
    act(lt, c) { const tg = c.w('grabbed'), k = E.out(remap(lt, tg - 0.25, tg)); H.me.reset().place(0, 2, 0).setFace(lt < tg ? 'worried' : 'shock').idle(c.t); H.me.tag.ink(1);
      H.dad.reset().place(lerp(3.2, 1.6, k), 0.6, -0.35).setFace('creep').pose({ aR: [lerp(0, 82, k), -18] }); if (lt > tg) H.bang.at(lt - tg, H.me, 2); } });
  shot({ line: 'And whispered my real name.', set: home, light: 'dim', sfx: [['tick', 'whispered'], ['sparkle', 'name'], ['whoosh', 'name', 0.8]], cam: frame(0.6, 1.2, { size: 'close', side: 8, push: 0.08 }),
    act(lt, c) { const tn = c.w('name'); H.me.reset().place(0, 2, 0).setFace(lt < tn ? 'shock' : 'scream').idle(c.t, 0.3); H.me.tag.ink(1);
      H.dad.reset().place(2.3, 0.5, -0.45).pose({ aR: [86, -24], lean: [14, 4], head: [8, -0.3, 0] }).setFace(lt < c.w('whispered') + 0.2 ? 'creep' : 'say'); if (lt > c.w('whispered')) H.dad.talk(c.t, 0.3);
      if (lt > tn) { glitch(H.me, c.t, 0.5); H.sp.at(lt - tn, [0, 0, 2]); const k = E.in(remap(lt, tn + 0.15, tn + 0.55)); if (k >= 1) H.me.root.visible = false; else H.me.size(1 - k * 0.999); } } });
});
