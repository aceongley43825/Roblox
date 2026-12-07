// story.js: "In this town, everyone has a number floating above their head."
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import * as THREE from 'three';
import { start, shot, frame, LIGHTS } from './core.js';
import { makeAvatar, FACES } from './avatar.js';
import { SETS, room, TEX, door, desk, chair, sky, floor, building, tree, bush, lampPost, plant, bookshelf, tray, windowPane } from './sets.js';
import { makeSparkles, makeBulb, makePuff, makeEmote, grow } from './fx.js';
import { remap, E, lerp, clamp, box, at, grp, sign, PRE } from './util.js';

FACES.stare = ['round', 'none', 'line'];
LIGHTS.office = { amb: 1.25, hemi: 0.9, sun: 1.1, dir: [-6, 18, 12], sunColor: '#fff0d8', bg: '#e9e6dc', exposure: 1.0 };

// ── the like-counter that floats over every head: white pill, heart, number. A camera-facing plane that writes depth,
// so depth of field treats it like the head under it.
const tagColor = n => (n >= 500 ? '#f5a300' : n >= 50 ? '#22b14c' : n >= 10 ? '#2f7de1' : '#ff3b30');
function makeTag(parent) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 200; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.133), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.35, toneMapped: false }));
  m.visible = false; parent.add(m); PRE.push(() => { m.visible = false; });
  let key = null; const wp = new THREE.Vector3();
  function draw(text, color) {
    g.clearRect(0, 0, 512, 200); g.lineJoin = 'round';
    g.fillStyle = '#ffffff'; g.strokeStyle = color; g.lineWidth = 16; g.beginPath(); g.roundRect(12, 12, 488, 176, 88); g.fill(); g.stroke();
    g.save(); g.translate(108, 102); g.scale(1.25, 1.25); g.fillStyle = color; g.beginPath(); g.moveTo(0, 34); g.bezierCurveTo(-58, -6, -30, -54, 0, -24); g.bezierCurveTo(30, -54, 58, -6, 0, 34); g.fill(); g.restore();
    g.fillStyle = '#17120f'; g.font = '900 118px Montserrat'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 118; while (g.measureText(text).width > 290 && size > 40) { size *= 0.93; g.font = `900 ${size}px Montserrat`; }
    g.fillText(text, 322, 108); tex.needsUpdate = true;
  }
  return {
    // at(av, n, o): n = number or string. o.pop = 0..1 scale-in, o.color, o.alpha (0 hides), o.cam = camera
    at(av, n, o = {}) {
      const text = String(n), color = o.color || tagColor(+n || 0), k2 = text + color; if (k2 !== key) { key = k2; draw(text, color); }
      av.root.updateMatrixWorld(true); av.head.getWorldPosition(wp);
      const sc = av.root.scale.x, pop = o.pop === undefined ? 1 : Math.max(0.001, o.pop);
      m.position.set(wp.x, wp.y + 2.15 * sc + Math.sin((o.t || 0) * 2.4) * 0.06, wp.z); m.scale.setScalar(sc * pop * (o.s || 1));
      if (o.cam) m.quaternion.copy(o.cam.quaternion); m.visible = o.alpha !== 0;
    },
  };
}
// see-through: fade an avatar (or a few of its parts) for this frame only
const faded = new Set();
function fade(av, a, parts) {
  for (const o of parts || [av.root]) o.traverse(x => { if (!x.material) return; for (const mt of [].concat(x.material)) { if (mt.userData.t0 === undefined) mt.userData.t0 = mt.transparent; mt.transparent = true; mt.opacity = a; mt.depthWrite = a > 0.95; } });
  faded.add(av);
}
PRE.push(() => { for (const av of faded) av.root.traverse(x => { if (!x.material) return; for (const mt of [].concat(x.material)) { mt.opacity = 1; if (mt.userData.t0 !== undefined) mt.transparent = mt.userData.t0; mt.depthWrite = true; } }); faded.clear(); });
const count = (a, b, k) => Math.round(lerp(a, b, E.out(clamp(k))));

start(() => {
  // ── sets
  const town = SETS.street({ shops: [['BAKERY', '#f8c5c7', '#e84b6a'], ['TOYS', '#bfe3ff', '#2f7de1'], ['PIZZA', '#fff0b8', '#e8632b'], ['BOOKS', '#d6f2c4', '#2e9e59'], ['PETS', '#e4d0ff', '#7b3fc4']] });
  const pizzaBox = grp(at(box(1.9, 0.3, 1.9, '#f4efe6', 0.05), 0, 0, 0), at(sign('PIZZA', 1.6, 0.6, { bg: '#f4efe6', fg: '#e8632b' }), 0, 0.16, 0));
  pizzaBox.children[1].rotation.x = -Math.PI / 2; town.group.add(pizzaBox);
  town.reset = () => { pizzaBox.visible = false; };

  // the hill of houses: one giant mansion, small houses for small numbers
  const homes = { group: grp(sky(), at(floor(220, 120, TEX.grass('#5cc04c'), 6), 0, -0.02, -20), at(floor(220, 8, TEX.concrete(), 5), 0, 0.02, 6)), light: 'outdoor' };
  homes.group.add(at(building(40, 30, 16, '#fff2c9', { windows: [6, 5], sign: 'MANSION', signFg: '#c9a200', signBg: '#fffbe8', signY: 11, doorColor: '#c9a200' }), 0, 0, -14),
    at(box(44, 2.4, 18, '#f5a300', 0.2), 0, 31.2, -14),    at(building(9, 7, 7, '#c9c3b8', { windows: [1, 1], door: false }), -32, 0, -6), at(building(9, 7, 7, '#c9c3b8', { windows: [1, 1], door: false }), 32, 0, -6),
    at(tree(10), -20, 0, -2), at(tree(11), 21, 0, -3), at(bush(), -9, 0, -4.5), at(bush(), 9, 0, -4.5), at(lampPost(), -14, 0, 4), at(lampPost(), 14, 0, 4));
  const school = SETS.schoolFront({ name: 'MAPLE HILL SCHOOL' });
  const hall = SETS.hallway({ banner: 'BE\nKIND!', bannerBg: '#2fae3a', poster: 'VOTE\nCHAD!', posterBg: '#f5a300' });
  const cafe = SETS.cafeteria({ menu: 'TODAY: SPAGHETTI!' });
  // flying tray + spaghetti stuck on Chad
  const flyTray = tray(true); cafe.group.add(flyTray);
  const noodles = grp(); for (let i = 0; i < 9; i++) noodles.add(at(box(0.5 + (i % 3) * 0.2, 0.09, 0.09, i % 4 ? '#ffd86b' : '#d62c2c', 0.04), Math.sin(i * 2.1) * 0.5, 1.25 + Math.cos(i * 1.7) * 0.25, 0.63));
  noodles.children.forEach((n, i) => { n.rotation.z = i * 0.7; }); noodles.add(at(box(0.6, 0.35, 0.12, '#d62c2c', 0.08), 0.2, 0.55, 0.62), at(box(1.5, 0.25, 1.4, '#d62c2c', 0.12), 0, 1.6, 0.05));
  const pencil = grp(at(box(0.12, 0.12, 1.1, '#ffd23f'), 0, 0, 0.3), at(box(0.13, 0.13, 0.2, '#ff8fa8'), 0, 0, -0.3));
  cafe.tables.forEach((t, i) => { if (i < 3) t.position.z = 3.6; else t.visible = false; });
  // close cameras would sit inside the furniture: hide table tops and near chairs, and the seats too unless the shot sits someone
  cafe.update = (t, c) => { const far = c.camera.position.z > 9; cafe.tables.forEach((tb, i) => { tb.visible = i < 3; tb.children.forEach((ch, j) => { ch.visible = far || (j >= 3 && !!c.shot.keepSeats); }); }); };
  cafe.reset = () => { flyTray.visible = false; pencil.visible = false; };

  const office = { group: room({ floorTex: TEX.wood('#c98f52'), tile: 6, wallColor: '#dfe9f5', trim: '#ffffff', trimY: 0.6, w: 30, d: 22, lights: 1 }), light: 'office' };
  const poster = grp(at(box(4.4, 5.6, 0.12, '#ffffff'), 0, 0, 0), at(sign('MISSING', 4, 1.1, { bg: '#ffffff', fg: '#d62c2c' }), 0, 2.1, 0.08), at(sign(['MIA', 'SINCE 2016'], 4, 1.3, { bg: '#ffffff', fg: '#222' }), 0, -2, 0.08));
  const photo = at(box(2.6, 2.6, 0.06, '#cfd6de'), 0, 0.15, 0.08); poster.add(photo);
  office.group.add(at(desk('#8a5628'), 0, 0, -1.8), at(chair('#2f2f38'), 0, 0, -4), at(sign('PRINCIPAL', 6, 1.3, { bg: '#1f6b43', fg: '#fff' }), -2, 10, -5.85), at(poster, 7.2, 6.4, -5.85),
    at(bookshelf(4, 6), -11, 0, -5), at(plant(), 12, 0, -4.6), at(windowPane(5, 4), -4, 7, -5.85), at(door('', '#b9783f'), 13.9, 0, 4, -Math.PI / 2));

  // ── cast: identical options in every set
  const OPT = {
    sam: { seed: 1, skin: 'light', hair: 'messy', hairColor: '#5a3a1e', top: 'hoodie', topColor: '#3d6fe0', bottom: 'jeans', bottomColor: '#3c4a63' },
    chad: { seed: 2, skin: 'fair', hair: 'swoop', hairColor: '#f2c94c', top: 'jersey', topColor: '#d62c2c', number: '1', bottom: 'jeans', bottomColor: '#22262b', shoe: '#ffffff' },
    mia: { seed: 3, skin: 'fair', hair: 'ponytail', hairColor: '#2a1a12', top: 'dress', topColor: '#f2d36b', bottom: 'skirt', bottomColor: '#f2d36b', sleeves: 'short' },
    boy: { seed: 4, skin: 'brown', hair: 'curly', hairColor: '#1b1210', top: 'stripes', topColor: '#f4f4f4', stripe: '#2e9e59', bottom: 'cargo', bottomColor: '#5b5f44', glasses: true },
    girl: { seed: 5, skin: 'deep', hair: 'buns', hairColor: '#17110f', top: 'sweater', topColor: '#7b3fc4', sleeves: 'long', bottom: 'skirt', bottomColor: '#22262b' },
    kid: { seed: 6, skin: 'tan', hair: 'spiky', hairColor: '#e8632b', top: 'tee', topColor: '#19a7a0', bottom: 'shorts', bottomColor: '#274b8f' },
    nate: { seed: 7, skin: 'tan', hair: 'short', hairColor: '#2a1a10', top: 'suit', topColor: '#2b2f38', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', shoe: '#1a1a1a' },
    lady: { seed: 8, skin: 'light', hair: 'bob', hairColor: '#8a4a2e', top: 'cardigan', topColor: '#ff8fbd', inner: '#ffffff', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a4a6b' },
    prin: { seed: 9, skin: 'brown', hair: 'buzz', hairColor: '#cfcfcf', top: 'shirt', topColor: '#cfe3ff', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a3f4b', glasses: true, height: 1.06 },
  };
  const cast = set => {
    const c = {}; for (const [k, o] of Object.entries(OPT)) { c[k] = makeAvatar(o); set.group.add(c[k].root); }
    const tags = {}; for (const k of Object.keys(OPT)) tags[k] = makeTag(set.group);
    return { ...c, tag: tags, sp: makeSparkles(set.group), sp2: makeSparkles(set.group, 5), bulb: makeBulb(set.group), puff: makePuff(set.group), bang: makeEmote(set.group, '!'), q: makeEmote(set.group, '?', '#2f7de1') };
  };
  const T = cast(town), H = cast(homes), S = cast(school), L = cast(hall), C = cast(cafe), O = cast(office);
  C.chad.head.add(noodles); const chadNoodles = on => { noodles.visible = on; };
  PRE.push(() => chadNoodles(false));
  C.boy.handR.add(pencil);
  // tag shorthand: tg(X, 'sam', 999, c, {pop})
  const tg = (X, who, n, c, o = {}) => X.tag[who].at(X[who], n, { cam: c.camera, t: c.t, ...o });
  const popIn = (lt, t0) => E.back(remap(lt, t0, t0 + 0.25));
  const flick = (c, rate = 9) => Math.floor(c.t * rate) % 2 === 0;

  // ───────── HOOK: the town and its numbers
  shot({ line: 'In this town,', set: town, sfx: [['whoosh', 0]], cam: { pos: [3, 5, 26], look: [0, 5.6, 0], fov: 60, blur: 0.1, push: 0.02 },
    act(lt, c) { T.nate.reset().place(-6 + lt * 4, 3, Math.PI / 2).walk(c.t).setFace('grin'); tg(T, 'nate', 870, c);
      T.lady.reset().place(7, 1.5, -0.4).setFace('smile').idle(c.t); tg(T, 'lady', 64, c); T.kid.reset().place(2.5 - lt * 3, 4.5, -Math.PI / 2).walk(c.t).setFace('happy'); tg(T, 'kid', 23, c); } });
  shot({ line: 'everyone has a number', set: town, sfx: [['pop', 'number']], cam: frame(7, 1.5, { size: 'medium', side: -10 }),
    act(lt, c) { T.lady.reset().place(7, 1.5, -0.1).pose('open', 0.5).setFace('smile').idle(c.t); tg(T, 'lady', 64, c, { pop: popIn(lt, c.w('number')) }); if (lt < c.w('number')) T.tag.lady.at(T.lady, 64, { alpha: 0, cam: c.camera }); } });
  shot({ line: 'floating above their head.', set: town, sfx: [['sparkle', 'floating', 0.7]], cam: { pos: [7.8, 6.6, 8.5], look: [7, 7.8, 1.5], fov: 56, blur: 0.5, push: 0.05 },
    act(lt, c) { T.lady.reset().place(7, 1.5, -0.1).setFace('happy').idle(c.t); tg(T, 'lady', 64, c); T.sp.at(lt - c.w('floating'), [7, 4.3, 1.5], 0.6); } });
  shot({ line: 'It shows how many people like you.', set: town, sfx: [['ding', 'like']], cam: frame(1.5, 2.5, { size: 'full', side: 8 }),
    act(lt, c) { const k = c.w('like'); T.kid.reset().place(3, 2.5, -0.6).setFace(lt < k ? 'smile' : 'grin').idle(c.t); tg(T, 'kid', lt < k ? 23 : 24, c, { pop: lt < k ? 1 : 0.85 + 0.15 * E.back(remap(lt, k, k + 0.25)) });
      T.lady.reset().place(0, 2.5, 0.6).pose('wave').setFace('smile').idle(c.t); T.lady.armR.rotation.z += Math.sin(c.t * 14) * 0.25; tg(T, 'lady', 64, c); } });
  shot({ line: 'The higher your number,', set: town, sfx: [['rise', 'higher']], cam: frame(-2, 2, { size: 'medium', side: 12, low: 0.35 }),
    act(lt, c) { T.nate.reset().place(-2, 2, 0.2).pose('hips').setFace('smug').idle(c.t); tg(T, 'nate', 870, c); } });
  shot({ line: 'the better your life.', set: homes, sfx: [['whoosh', 0, 0.6]], cam: { pos: [0, 6, 30], look: [0, 12, -8], fov: 60, blur: 0.08, push: 0.03 },
    act(lt, c) { H.nate.reset().place(0, 4, 0).pose('open').setFace('grin').idle(c.t); tg(H, 'nate', 870, c); } });
  shot({ line: 'High numbers get free pizza,', set: town, sfx: [['pop', 'pizza']], cam: frame(0, 2.5, { size: 'medium', side: -14 }),
    act(lt, c) { const k = c.w('pizza'); T.nate.reset().place(0, 2.5, 0.3).pose('carry').setFace(lt < k ? 'smile' : 'grin').idle(c.t); tg(T, 'nate', 870, c);
      pizzaBox.visible = true; const p = new THREE.Vector3(); T.nate.root.updateMatrixWorld(true); T.nate.handL.getWorldPosition(p); pizzaBox.position.set(0.3, p.y + 0.3 + (1 - E.back(remap(lt, k - 0.2, k + 0.1))) * 4, 3.9); pizzaBox.rotation.y = 0.3;
      T.kid.reset().place(5, 0.5, -0.5).setFace('sad').idle(c.t); tg(T, 'kid', 24, c); } });
  shot({ line: 'the best seats,', set: town, cam: frame(0, 0.6, { size: 'full', side: 10 }),
    act(lt, c) { T.nate.reset().place(0, 1.3, 0).sit(1.4).setFace('smug').idle(c.t); T.nate.pose({ aL: [0, 60], aR: [0, 60] }); tg(T, 'nate', 870, c);
      T.kid.reset().place(4, 2.5, -0.4).setFace('sad').idle(c.t); tg(T, 'kid', 24, c); T.lady.reset().place(-4.2, 2.5, 0.4).setFace('worried').idle(c.t); tg(T, 'lady', 64, c); } });
  shot({ line: 'and giant houses.', set: homes, sfx: [['sparkle', 'giant']], cam: { pos: [0, 4, 46], look: [0, 15, -10], fov: 62, blur: 0.05, push: 0, to: { pos: [0, 10, 38] }, ease: 'out' },
    act(lt, c) { H.nate.reset().place(0, 4, 0).pose('cheer', remap(lt, c.w('giant'), c.w('giant') + 0.2)).setFace('grin').idle(c.t); tg(H, 'nate', 870, c); H.sp.at(lt - c.w('giant'), [0, 20, -5], 4); } });

  // ───────── SAM
  shot({ line: 'My name is Sam,', set: school, cam: frame(2, 2, { size: 'medium', side: 8 }),
    act(lt, c) { S.sam.reset().place(2, 2, 0).setFace(lt < c.w('sam') ? 'smile' : 'grin').idle(c.t); if (lt > c.w('sam')) { S.sam.pose('wave', remap(lt, c.w('sam'), c.w('sam') + 0.15)); S.sam.armR.rotation.z += Math.sin(c.t * 14) * 0.25; } tg(S, 'sam', 1, c); } });
  shot({ line: 'and my number was one.', set: school, sfx: [['sad', 'one', 0.7]], cam: frame(2, 2, { size: 'close', side: -14, low: 0.25 }),
    act(lt, c) { S.sam.reset().place(2, 2, -0.2).setFace(lt < c.w('one') ? 'smile' : 'sad').idle(c.t); tg(S, 'sam', 1, c);
      S.kid.reset().place(-6 + lt * 2.4, -1, Math.PI / 2).walk(c.t).setFace('happy'); tg(S, 'kid', 24, c); } });
  shot({ line: 'Just one.', set: school, sfx: [['tick', 'one']], cam: { pos: [2.2, 6.6, 8.6], look: [2, 6.5, 2], fov: 54, blur: 0.6, push: 0.06 },
    act(lt, c) { S.sam.reset().place(2, 2, -0.1).setFace('sad').idle(c.t, 0.4); tg(S, 'sam', 1, c); } });
  shot({ line: "I didn't even know who that one person was.", set: school, cam: frame(2, 2, { size: 'medium', side: 16 }),
    act(lt, c) { S.sam.reset().place(2, 2, 0.1).setFace(lt < c.w('know') ? 'sus' : 'worried').idle(c.t); if (lt > c.w('know')) S.sam.pose('shrug', remap(lt, c.w('know'), c.w('know') + 0.2)); tg(S, 'sam', 1, c); S.q.at(lt - c.w('who'), S.sam, 3); } });

  // ───────── CHAD
  shot({ line: 'At school, Chad had nine hundred ninety-nine.', set: hall, sfx: [['whoosh', 'chad', 0.6], ['sparkle', 'ninety-nine']], cam: frame(0, 2, { size: 'full', side: -8, low: 0.3 }),
    act(lt, c) { const k = c.w('ninety-nine'); L.chad.reset().place(0, 4 - Math.min(lt, 1.2) * 1.6, 0).walk(c.t, lt < 1.2 ? 1 : 0).setFace('smug').idle(c.t); if (lt > 1.2) L.chad.pose('hips', remap(lt, 1.2, 1.4));
      tg(L, 'chad', lt < c.w('nine') ? 999 : count(0, 999, (lt - c.w('nine')) / (k - c.w('nine') + 0.2)), c, { s: 1.15 }); L.sp.at(lt - k, L.chad.root.position.toArray()); } });
  shot({ line: 'Everyone wanted to be his friend.', set: hall, sfx: [['pop', 'wanted'], ['pop', 'friend', 0.7]], cam: frame(0, 1.5, { size: 'wide', side: 6, dist: 0.7 }),
    act(lt, c) { L.chad.reset().place(0, 1.5, 0).pose('hips').setFace('smug').idle(c.t); tg(L, 'chad', 999, c);
      const fans = [['girl', -3.2, 3, 0.6], ['kid', 3.3, 3, -0.6], ['boy', -5.5, 1, 0.9], ['lady', 5.6, 1.2, -0.9]];
      fans.forEach(([w, x, z, r], i) => { L[w].reset().place(x, z, r).setFace(lt > c.w('friend') ? 'love' : 'cute').idle(c.t); if (i % 2) L[w].pose('cheer', 0.6); L[w].jump(Math.abs(Math.sin(c.t * 5 + i)) , 0.25); tg(L, w, [41, 17, 8, 33][i], c); }); } });
  shot({ line: 'When he walked down the hall,', set: hall, cam: { pos: [9, 4.5, 12], look: [8, 4, 1.5], fov: 60, blur: 0.2, push: 0, to: { pos: [0, 4.5, 12], look: [-1, 4, 1.5] }, ease: 'lin' },
    act(lt, c) { L.chad.reset().place(8 - lt * 7, 1.5, -Math.PI / 2).walk(c.t).setFace('smug'); tg(L, 'chad', 999, c); } });
  shot({ line: 'people jumped out of his way.', set: hall, sfx: [['boing', 'jumped'], ['boing', 'way', 0.7]], cam: frame(-6, 1.5, { size: 'wide', side: -6, dist: 0.75 }),
    act(lt, c) { const k = remap(lt, c.w('jumped'), c.w('jumped') + 0.5); L.chad.reset().place(-1 - lt * 3.5, 1.5, -Math.PI / 2).walk(c.t).setFace('smug'); tg(L, 'chad', 999, c);
      L.boy.reset().place(-6, 1.5 + E.out(k) * 3.5, 0.3).jump(k, 1.4).setFace('shock').pose({ aL: [150, 30], aR: [150, 30] }, k > 0 ? 1 : 0); tg(L, 'boy', 8, c);
      L.girl.reset().place(-9, 1.5 - E.out(k) * 3.2, 0.3).jump(k, 1.2).setFace('worried'); tg(L, 'girl', 41, c); } });

  // ───────── LUNCH
  // front tables at z 3.6, camera-facing chairs at z 1. Anyone who stands steps back to z -1.4. Sam stands at z -2.
  const chadSeat = [-2.4, 1], miaSeat = [12.6, 1];
  const extras = (c, o = {}) => { // the lunchroom crowd
    const f = o.face || 'smile';
    C.girl.reset().place(2.4, 1, 0).sit(1.5).setFace(o.girl || f).idle(c.t); tg(C, 'girl', o.girlN || 41, c);
    C.boy.reset().place(-12.6, 1, 0).sit(1.5).setFace(o.boy || f).idle(c.t); tg(C, 'boy', o.boyN || 8, c);
    C.kid.reset().place(-17.4, 1, 0).sit(1.5).setFace(o.kid || f).idle(c.t); tg(C, 'kid', o.kidN || 17, c);
    C.lady.reset().place(17.4, 1, 0).sit(1.5).setFace(o.lady || f).idle(c.t); tg(C, 'lady', o.ladyN || 33, c);
    C.mia.reset().place(miaSeat[0], miaSeat[1], 0).sit(1.5).setFace(o.mia || 'neutral').idle(c.t);
  };
  const chadSit = (c, face, n = 999) => { C.chad.reset().place(chadSeat[0], chadSeat[1], 0).sit(1.5).setFace(face).idle(c.t); tg(C, 'chad', n, c); };
  shot({ line: 'Then one day at lunch,', set: cafe, sfx: [['whoosh', 0]], cam: { pos: [0, 9, 34], look: [0, 3.5, 2], fov: 60, blur: 0.1, push: 0.04 },
    act(lt, c) { extras(c); chadSit(c, 'laugh'); C.sam.reset().place(10 - lt * 2.5, -2, -Math.PI / 2).walk(c.t).pose('carry').setFace('smile'); tg(C, 'sam', 1, c);
      flyTray.visible = true; C.sam.root.updateMatrixWorld(true); const p = new THREE.Vector3(); C.sam.handL.getWorldPosition(p); flyTray.position.set(p.x - 0.2, p.y, -0.8); flyTray.rotation.set(0, 0, 0); } });
  shot({ line: 'I tripped', set: cafe, sfx: [['thud', 'tripped']], cam: frame(3, -2, { size: 'full', side: 30 }),
    act(lt, c) { extras(c); chadSit(c, 'laugh'); const k = E.in(remap(lt, c.w('tripped'), c.w('tripped') + 0.45));
      C.sam.reset().place(4 - lt * 2.2, -2, -Math.PI / 2).walk(c.t, k > 0 ? 0 : 1).pose('carry').setFace(k > 0 ? 'shock' : 'smile'); C.sam.root.rotation.z = k * 0.9; if (k > 0) C.sam.pose({ aL: [150, 20], aR: [150, 20], lL: -20, lR: 30 }, k); tg(C, 'sam', 1, c);
      flyTray.visible = true; flyTray.position.set(C.sam.root.position.x - 1.2 - k * 1.5, 3.2 + k * 2.2, -0.6); flyTray.rotation.set(0, 0, k * 1.2); } });
  shot({ line: 'and spilled my whole tray on him.', keepSeats: true, set: cafe, sfx: [['whoosh', 'spilled', 0.7], ['thud', 'tray'], ['pop', 'him']], cam: frame(-2.4, 1, { size: 'medium', side: 18 }),
    act(lt, c) { extras(c); const hit = c.w('tray'), k = remap(lt, 0, hit); chadSit(c, lt < hit ? 'laugh' : 'shock'); chadNoodles(lt >= hit);
      if (lt < hit + 0.15) { flyTray.visible = true; flyTray.position.set(lerp(1.5, -2.3, k), lerp(6, 6.4, k) + Math.sin(k * Math.PI) * 1.6, lerp(-0.6, 1.1, k)); flyTray.rotation.set(0, 0, Math.PI * k); }
      C.puff.at(lt - hit, [-2.4, 5.5, 1.3]); C.bang.at(lt - c.w('him'), C.chad, 1.2); } });
  shot({ line: 'The entire cafeteria went silent.', set: cafe, sfx: [['tick', 'silent']], cam: { pos: [0, 8, 30], look: [0, 3.6, 2], fov: 60, blur: 0.1, push: 0.05 },
    act(lt, c) { extras(c, { face: 'shock', mia: 'stare' }); chadSit(c, 'shock'); chadNoodles(true); C.sam.reset().place(1.5, -2, 0).sit(0.1).setFace('worried'); tg(C, 'sam', 1, c); } });
  shot({ line: 'Chad stood up,', set: cafe, sfx: [['thud', 'stood', 1.2]], cam: frame(-2.4, 1, { size: 'medium', side: -8, low: 0.45 }),
    act(lt, c) { const k = E.out(remap(lt, c.w('stood'), c.w('stood') + 0.35)); C.chad.reset().place(-2.4, 1 - k * 2.4, 0).setFace('angry').idle(c.t); if (k < 1) C.chad.sit(1.5); C.chad.hip.position.y = lerp(2, 2, k); tg(C, 'chad', 999, c); chadNoodles(true); C.girl.reset().place(2.4, 1, 0).sit(1.5).setFace('shock'); } });
  shot({ line: 'wiped the spaghetti off his face,', set: cafe, sfx: [['whoosh', 'wiped', 0.5], ['pop', 'face', 0.6]], cam: frame(-2.4, -1.4, { size: 'close', side: 10 }),
    act(lt, c) { const w0 = c.w('wiped'), k = remap(lt, w0, c.w('face') + 0.2); C.chad.reset().place(-2.4, -1.4, 0).setFace('angry').idle(c.t); tg(C, 'chad', 999, c);
      C.chad.pose({ aR: [150, -30] }, Math.sin(k * Math.PI)); C.chad.armR.rotation.y = Math.sin(k * 12) * 0.3; chadNoodles(k < 0.55); C.puff.at(lt - c.w('face'), [-2.4, 5, -0.8]); } });
  shot({ line: 'and said, You just made the biggest mistake of your life.', set: cafe, sfx: [['thud', 'mistake']], cam: frame(-2.4, -1.4, { size: 'face', side: -8, low: 0.3, push: 0.05 }),
    act(lt, c) { C.chad.reset().place(-2.4, -1.4, 0.1).setFace(lt < c.w('you') ? 'mad' : 'angry').idle(c.t); if (lt > c.w('you')) C.chad.talk(c.t); tg(C, 'chad', 999, c); } });
  shot({ line: 'He pointed at me and shouted,', set: cafe, sfx: [['whoosh', 'pointed', 0.6]], cam: frame(-2.4, -1.4, { size: 'medium', side: -24 }),
    act(lt, c) { C.chad.reset().place(-2.4, -1.4, 0.9).setFace('angry').idle(c.t); C.chad.pose('point', remap(lt, c.w('pointed'), c.w('pointed') + 0.15)); tg(C, 'chad', 999, c);
      C.sam.reset().place(2.5, -2, -1.2).setFace('worried').idle(c.t); tg(C, 'sam', 1, c); } });
  shot({ line: 'Nobody likes Sam!', set: cafe, sfx: [['thud', 'nobody'], ['whoosh', 'sam']], cam: frame(-2.4, -1.4, { size: 'face', side: 10, low: 0.4, push: 0.09 }),
    act(lt, c) { C.chad.reset().place(-2.4, -1.4, 0.4).pose('point').setFace('angry').talk(c.t, 2).idle(c.t); C.chad.head.position.x += Math.sin(c.t * 60) * 0.03; tg(C, 'chad', 999, c); } });
  shot({ line: 'My number started flickering.', set: cafe, sfx: [['tick', 'number'], ['tick', 'started'], ['tick', 'flickering'], ['pop', 'flickering', 0.5]], cam: { pos: [2.6, 6.6, 4.6], look: [2.5, 6.4, -2], fov: 56, blur: 0.6, push: 0.05 },
    act(lt, c) { C.sam.reset().place(2.5, -2, -0.3).setFace('worried').idle(c.t); const on = lt > c.w('flickering') - 0.1; tg(C, 'sam', on && flick(c) ? 0 : 1, c, { color: '#ff3b30', alpha: on && Math.floor(c.t * 13) % 5 === 0 ? 0 : 1 }); } });
  shot({ line: 'Everyone knows what happens at zero.', set: cafe, cam: { pos: [-15, 4.8, 11], look: [-15, 4.2, 0.6], fov: 60, blur: 0.3, push: 0.03 },
    act(lt, c) { extras(c, { face: 'worried' }); C.kid.head.rotation.y = 0.6; C.boy.head.rotation.y = -0.6; C.kid.talk(c.t, 0.5); } });
  shot({ line: 'You disappear.', set: cafe, sfx: [['fall', 'disappear']], cam: frame(2.5, -2, { size: 'full', side: -8 }),
    act(lt, c) { C.sam.reset().place(2.5, -2, -0.1).setFace('scream').idle(c.t); const k = remap(lt, c.w('disappear'), c.w('disappear') + 0.7); fade(C.sam, 1 - k * 0.55); tg(C, 'sam', flick(c, 11) ? 0 : 1, c, { color: '#ff3b30' }); } });
  shot({ line: 'My hands started turning see-through.', set: cafe, sfx: [['sparkle', 'see-through', 0.5]], cam: frame(2.5, -2, { size: 'close', side: 14, low: 0.2 }),
    act(lt, c) { C.sam.reset().place(2.5, -2, -0.2).pose({ aL: [80, -10], aR: [80, -10], head: [24, 0, 0] }).setFace('cry').idle(c.t); const k = remap(lt, 0, c.d);
      fade(C.sam, 0.85 - k * 0.2); fade(C.sam, 0.6 - k * 0.45, [C.sam.armL, C.sam.armR]); tg(C, 'sam', flick(c, 7) ? 0 : 1, c, { color: '#ff3b30' }); } });

  // ───────── MIA
  shot({ line: 'Then a girl in the corner stood up.', set: cafe, sfx: [['pop', 'stood']], cam: frame(12.6, 1, { size: 'full', side: -14, dist: 1.2 }),
    act(lt, c) { extras(c, { face: 'worried' }); const k = E.out(remap(lt, c.w('stood'), c.w('stood') + 0.35)); C.mia.reset().place(miaSeat[0], miaSeat[1] - k * 2.6, 0).setFace('serious').idle(c.t); if (k < 1) C.mia.sit(1.5); } });
  shot({ line: 'It was Mia, the new kid.', set: cafe, cam: frame(12.6, -1.6, { size: 'close', side: 10 }),
    act(lt, c) { C.mia.reset().place(12.6, -1.6, -0.2).setFace(lt < c.w('mia') ? 'serious' : 'smile').idle(c.t); } });
  shot({ line: 'She said, I like Sam.', set: cafe, sfx: [['ding', 'like']], cam: frame(12.6, -1.6, { size: 'face', side: -10, push: 0.05 }),
    act(lt, c) { C.mia.reset().place(12.6, -1.6, -0.4).setFace(lt < c.w('i') ? 'smile' : 'say').idle(c.t); if (lt > c.w('i')) C.mia.talk(c.t, 0.6); } });
  shot({ line: 'He showed me where my classroom was on my first day.', set: cafe, cam: frame(10.5, -1.6, { size: 'medium', side: 14 }),
    act(lt, c) { C.mia.reset().place(12.6, -1.6, -0.7).pose('open', 0.6).setFace(lt < c.w('first') ? 'say' : 'happy').talk(c.t, 0.6).idle(c.t);
      C.sam.reset().place(8, -2, 0.9).setFace('wow').idle(c.t); fade(C.sam, 0.75); tg(C, 'sam', 1, c, { color: '#ff3b30' }); } });
  shot({ line: 'My number stopped flickering.', set: cafe, sfx: [['ding', 'stopped']], cam: { pos: [2.6, 6.6, 4.6], look: [2.5, 6.4, -2], fov: 56, blur: 0.6, push: 0.05 },
    act(lt, c) { C.sam.reset().place(2.5, -2, -0.3).setFace(lt < c.w('stopped') ? 'worried' : 'wow').idle(c.t); const st = lt > c.w('stopped'); tg(C, 'sam', st ? 2 : flick(c) ? 0 : 1, c, { pop: st ? E.back(remap(lt, c.w('stopped'), c.w('stopped') + 0.25)) : 1 }); fade(C.sam, st ? 1 : 0.75); } });
  shot({ line: 'Then a boy said, Me too.', keepSeats: true, set: cafe, sfx: [['pop', 'me']], cam: frame(-12.6, -1.4, { size: 'medium', side: 10 }),
    act(lt, c) { extras(c, { face: 'worried' }); const k = E.out(remap(lt, 0, 0.35)); C.boy.reset().place(-12.6, 1 - k * 2.4, 0).pose('wave', lt > c.w('me') ? 1 : 0).setFace(lt < c.w('me') ? 'serious' : 'say').idle(c.t); if (k < 1) C.boy.sit(1.5); if (lt > c.w('me')) C.boy.talk(c.t); tg(C, 'boy', 8, c); } });
  shot({ line: 'He let me borrow his pencil.', set: cafe, sfx: [['pop', 'pencil', 0.7]], cam: frame(-12.6, -1.4, { size: 'close', side: -12 }),
    act(lt, c) { C.boy.reset().place(-12.6, -1.4, 0.1).pose({ aR: [95, 0] }, remap(lt, c.w('pencil') - 0.2, c.w('pencil'))).setFace('happy').idle(c.t); pencil.visible = lt > c.w('pencil') - 0.2; tg(C, 'boy', 8, c); } });
  shot({ line: 'Then another kid stood up.', keepSeats: true, set: cafe, sfx: [['pop', 'stood']], cam: frame(2.4, -1.4, { size: 'medium', side: 8 }),
    act(lt, c) { chadSit(c, 'mad'); C.chad.place(-2.4, -1.4, 0); const k = E.out(remap(lt, c.w('stood'), c.w('stood') + 0.3)); C.girl.reset().place(2.4, 1 - k * 2.4, 0).setFace(k > 0 ? 'grin' : 'serious').idle(c.t); if (k < 1) C.girl.sit(1.5); else C.girl.pose('cheer', remap(lt, c.w('up'), c.w('up') + 0.2)); tg(C, 'girl', 41, c); } });
  shot({ line: 'And another.', keepSeats: true, set: cafe, sfx: [['pop', 'another']], cam: frame(-17.4, -1.4, { size: 'medium', side: 10 }),
    act(lt, c) { extras(c); const k = E.out(remap(lt, c.w('another'), c.w('another') + 0.3)); C.kid.reset().place(-17.4, 1 - k * 2.4, 0).setFace(k > 0 ? 'grin' : 'smile').idle(c.t); if (k < 1) C.kid.sit(1.5); else C.kid.pose('cheer'); C.boy.reset().place(-12.6, -1.4, 0).pose('wave').setFace('grin').idle(c.t); } });
  const samBig = (lt, c, n, t0, face = 'wow') => { C.sam.reset().place(2.5, -2, -0.1).setFace(face).idle(c.t); tg(C, 'sam', n, c, { pop: 0.8 + 0.2 * E.back(remap(lt, t0, t0 + 0.25)), s: 1.1 }); };
  shot({ line: 'My number jumped to ten,', set: cafe, sfx: [['pop', 'ten'], ['rise', 'jumped', 0.5]], cam: frame(2.5, -2, { size: 'medium', side: -10, low: 0.3 }),
    act(lt, c) { const t0 = c.w('ten'); samBig(lt, c, lt < c.w('jumped') ? 3 : lt < t0 ? count(3, 10, (lt - c.w('jumped')) / (t0 - c.w('jumped'))) : 10, t0); C.sp.at(lt - t0, [2.5, 0, -2], 0.8); } });
  shot({ line: 'then fifty,', set: cafe, sfx: [['pop', 'fifty']], cam: frame(2.5, -2, { size: 'close', side: 12, low: 0.3 }),
    act(lt, c) { const t0 = c.w('fifty'); samBig(lt, c, lt < t0 ? count(10, 50, lt / t0) : 50, t0, 'grin'); } });
  shot({ line: 'then two hundred.', set: cafe, sfx: [['sparkle', 'hundred'], ['pop', 'two']], cam: frame(2.5, -2, { size: 'medium', side: 0, low: 0.45, push: 0.08 }),
    act(lt, c) { const t0 = c.w('hundred'); samBig(lt, c, lt < t0 ? count(50, 200, lt / t0) : 200, t0, 'grin'); C.sam.pose('cheer', remap(lt, t0, t0 + 0.2)); C.sp.at(lt - t0, [2.5, 0, -2]); } });
  shot({ line: 'Everyone was cheering.', set: cafe, sfx: [['ding', 'cheering', 0.6]], cam: { pos: [0, 7, 28], look: [0, 3.6, 2], fov: 60, blur: 0.1, push: 0.05 },
    act(lt, c) { const j = i => Math.abs(Math.sin(c.t * 5 + i)); C.sam.reset().place(2.5, -2, 0).pose('cheer').setFace('laugh').jump(j(0), 0.6); tg(C, 'sam', 200, c);
      [['girl', 6, -1.6], ['boy', -8, -1.2], ['kid', -12, -1.6], ['lady', 9.5, -1], ['mia', 13, -1.8]].forEach(([w, x, z], i) => { C[w].reset().place(x, z, x > 0 ? -0.4 : 0.4).pose('cheer').setFace(w === 'mia' ? 'happy' : 'grin').jump(j(i + 1), 0.5); if (w !== 'mia') tg(C, w, [41, 8, 17, 33][i], c); });
      chadSit(c, 'mad'); C.chad.place(-2.4, -1.4, 0).pose('idle'); C.chad.hip.position.y = 2; } });

  // ───────── CHAD FALLS
  const chadDrop = (lt, c, from, to, t0, face = 'shock', size = 'close', side = 10) => { C.chad.reset().place(-2.4, -1.4, 0).setFace(face).idle(c.t); tg(C, 'chad', lt < t0 ? count(from, to, lt / t0) : to, c, { s: 1.1, pop: 0.85 + 0.15 * E.back(remap(lt, t0, t0 + 0.25)) }); };
  shot({ line: "But Chad's number started dropping.", set: cafe, sfx: [['fall', 'dropping']], cam: { pos: [-2.3, 6.6, 5.2], look: [-2.4, 6.4, -1.4], fov: 56, blur: 0.6, push: 0.04 },
    act(lt, c) { const t0 = c.w('dropping'); chadDrop(lt, c, 999, lt < t0 ? 999 : 950, t0 + 0.6); if (lt < t0) tg(C, 'chad', 999, c, { s: 1.1 }); else tg(C, 'chad', count(999, 950, (lt - t0) / 0.6), c, { s: 1.1 }); } });
  shot({ line: 'Nine hundred.', set: cafe, sfx: [['tick', 'nine'], ['fall', 'hundred', 0.5]], cam: frame(-2.4, -1.4, { size: 'medium', side: -12 }),
    act(lt, c) { chadDrop(lt, c, 950, 900, c.w('hundred'), 'worried'); } });
  shot({ line: 'Five hundred.', set: cafe, sfx: [['tick', 'five'], ['fall', 'hundred', 0.6]], cam: frame(-2.4, -1.4, { size: 'close', side: 14 }),
    act(lt, c) { chadDrop(lt, c, 900, 500, c.w('hundred'), 'shock'); } });
  shot({ line: 'One hundred.', set: cafe, sfx: [['tick', 'one'], ['fall', 'hundred', 0.7]], cam: frame(-2.4, -1.4, { size: 'face', side: -6, push: 0.07 }),
    act(lt, c) { chadDrop(lt, c, 500, 100, c.w('hundred'), 'scream'); } });
  shot({ line: 'Turns out, nobody actually liked Chad.', set: cafe, cam: { pos: [0, 6.5, 26], look: [0, 3.6, 1], fov: 60, blur: 0.1, push: 0.04 },
    act(lt, c) { [['girl', 4, -1.6], ['boy', -7, -1.2], ['kid', -10.5, -1.6], ['lady', 8, -1]].forEach(([w, x, z], i) => { C[w].reset().place(x, z, x > 0 ? -0.5 : 0.5).pose('hips').setFace('sus').idle(c.t); tg(C, w, [43, 9, 18, 35][i], c); });
      C.chad.reset().place(-2.4, -1.4, 0).setFace('worried').idle(c.t); tg(C, 'chad', 100, c); } });
  shot({ line: 'They were just scared of him.', set: cafe, sfx: [['pop', 'scared', 0.6]], cam: frame(4, -1.4, { size: 'medium', side: -14 }),
    act(lt, c) { C.girl.reset().place(4, -1.4, -0.4).pose(lt < c.w('scared') ? 'hips' : 'shrug').setFace(lt < c.w('scared') ? 'sus' : 'smirk').idle(c.t); tg(C, 'girl', 43, c); C.kid.reset().place(7, -0.6, -0.6).pose('shy').setFace('worried').idle(c.t); tg(C, 'kid', 18, c); } });
  shot({ line: 'His number hit one.', set: cafe, sfx: [['sad', 'one']], cam: { pos: [-2.3, 6.6, 5.2], look: [-2.4, 6.4, -1.4], fov: 56, blur: 0.6, push: 0.05 },
    act(lt, c) { const t0 = c.w('one'); C.chad.reset().place(-2.4, -1.4, 0).setFace(lt < t0 ? 'worried' : 'cry').idle(c.t); tg(C, 'chad', lt < t0 ? count(100, 2, lt / t0) : 1, c, { s: 1.1, pop: 0.85 + 0.15 * E.back(remap(lt, t0, t0 + 0.25)) }); } });
  shot({ line: 'He looked around and asked,', set: cafe, cam: frame(-2.4, -1.4, { size: 'medium', side: 8 }),
    act(lt, c) { C.chad.reset().place(-2.4, -1.4, 0).pose('slump').setFace('sad').idle(c.t); C.chad.head.rotation.y = Math.sin(lt * 3) * 0.7; tg(C, 'chad', 1, c); } });
  shot({ line: 'Who is the one?', set: cafe, cam: frame(-2.4, -1.4, { size: 'face', side: -10, push: 0.06 }),
    act(lt, c) { C.chad.reset().place(-2.4, -1.4, 0).setFace('cry').talk(c.t, 0.6).idle(c.t); tg(C, 'chad', 1, c); } });
  shot({ line: 'I raised my hand and said,', set: cafe, sfx: [['pop', 'raised']], cam: frame(2.5, -2, { size: 'medium', side: -16 }),
    act(lt, c) { C.sam.reset().place(2.5, -2, -0.4).pose({ aR: [172, 8] }, remap(lt, c.w('raised'), c.w('raised') + 0.2)).setFace('smile').idle(c.t); tg(C, 'sam', 200, c); } });
  shot({ line: "It's me.", set: cafe, cam: frame(2.5, -2, { size: 'face', side: 10, push: 0.05 }),
    act(lt, c) { C.sam.reset().place(2.5, -2, -0.4).pose({ aR: [172, 8] }).setFace(lt < 0.25 ? 'smile' : 'say').talk(c.t, 0.5).idle(c.t); tg(C, 'sam', 200, c); } });
  shot({ line: 'Everyone deserves at least one.', set: cafe, sfx: [['ding', 'one']], cam: { pos: [0, 4.6, 7.6], look: [0, 4.2, -1.6], fov: 58, blur: 0.4 },
    act(lt, c) { const k = c.w('least'); C.sam.reset().place(1.6, -1.6, -1.1).pose('reach', 0.45).setFace('smile').idle(c.t); tg(C, 'sam', 200, c);
      C.chad.reset().place(-1.6, -1.6, 1.1).setFace(lt < k ? 'cry' : 'happy').idle(c.t); tg(C, 'chad', lt < c.w('one') ? 1 : 2, c, { pop: E.back(remap(lt, c.w('one'), c.w('one') + 0.25)) * 0.15 + 0.85 }); } });

  // ───────── THE TWIST
  shot({ line: 'After school, I went to thank Mia.', set: hall, sfx: [['whoosh', 0, 0.6]], cam: frame(0, 2, { size: 'full', side: 6, dist: 1.2 }),
    act(lt, c) { L.sam.reset().place(6 - Math.min(lt, 1.8) * 2.4, 2, -Math.PI / 2 + 0.3).walk(c.t, lt < 1.8 ? 1 : 0).setFace('smile'); tg(L, 'sam', 200, c); if (lt > 1.8) L.sam.pose('wave'); L.mia.reset().place(-2.6, 1.6, 0.5).setFace('smile').idle(c.t); } });
  shot({ line: 'But there was no number above her head.', set: hall, sfx: [['tick', 'no'], ['sad', 'head', 0.6]], cam: { pos: [-2.5, 6.6, 8.2], look: [-2.6, 6.4, 1.6], fov: 56, blur: 0.5, push: 0.06 },
    act(lt, c) { L.mia.reset().place(-2.6, 1.6, 0.2).setFace('smile').idle(c.t, 0.4); } });
  shot({ line: 'The principal said there was no new kid named Mia.', set: office, sfx: [['whoosh', 0, 0.5]], cam: frame(0, 0.8, { size: 'medium', side: -14 }),
    act(lt, c) { O.prin.reset().place(0, 0.8, 0.1).pose('open', 0.7).setFace(lt < c.w('said') ? 'serious' : 'say').talk(c.t, 0.6).idle(c.t); tg(O, 'prin', 312, c);
      O.sam.reset().place(4.5, 3.5, -0.9).setFace(lt < c.w('no') ? 'smile' : 'shock').idle(c.t); tg(O, 'sam', 200, c); } });
  shot({ line: 'A girl named Mia vanished from this school ten years ago,', set: office, sfx: [['pop', 'vanished', 0.7]], cam: { pos: [5.5, 6.4, 6], look: [7.2, 6.4, -5.8], fov: 54, blur: 0.4, push: 0.04 },
    act(lt, c) { O.prin.reset().place(3.8, -1, -0.5).pose('point').setFace('serious').idle(c.t); O.prin.armR.rotation.x -= 0.45; tg(O, 'prin', 312, c); O.mia.reset().size(0.36).place(7.2, -5.75, 0, 5.25).setFace('smile'); O.mia.hip.position.y = 2; } });
  shot({ line: 'when her number hit zero.', set: office, sfx: [['thud', 'zero']], cam: frame(4.5, 3.5, { size: 'face', side: 10, push: 0.07 }),
    act(lt, c) { O.sam.reset().place(4.5, 3.5, -0.4).setFace(lt < c.w('zero') ? 'worried' : 'scream').idle(c.t); tg(O, 'sam', 200, c); } });
  shot({ line: 'I turned around.', set: office, sfx: [['whoosh', 'turned', 0.7]], cam: frame(4.5, 3.5, { size: 'close', side: -16 }),
    act(lt, c) { const k = E.out(remap(lt, c.w('turned'), c.w('turned') + 0.35)); O.sam.reset().place(4.5, 3.5, lerp(-0.4, 1.5, k)).setFace('worried').idle(c.t); tg(O, 'sam', 200, c); } });
  shot({ line: 'Mia was waving at me.', set: office, cam: frame(10, 6, { size: 'full', facing: -2.0, side: 15, dist: 0.85 }),
    act(lt, c) { O.mia.reset().size(1).place(10, 6, -2.0).pose('wave').setFace('smile').idle(c.t); O.mia.armR.rotation.z += Math.sin(c.t * 10) * 0.25; fade(O.mia, 0.62 + Math.sin(c.t * 5) * 0.08); } });
  shot({ line: 'And above her head, a number appeared.', set: office, sfx: [['sparkle', 'appeared'], ['pop', 'appeared', 0.6]], cam: frame(10, 6, { size: 'close', facing: -2.0, side: -12 }),
    act(lt, c) { const t0 = c.w('appeared'); O.mia.reset().size(1).place(10, 6, -2.0).setFace('happy').idle(c.t); fade(O.mia, lt < t0 ? 0.6 : lerp(0.6, 1, remap(lt, t0, t0 + 0.6))); if (lt > t0) tg(O, 'mia', 1, c, { pop: E.back(remap(lt, t0, t0 + 0.3)) }); O.sp.at(lt - t0, [10, 0, 6]); } });
  shot({ line: 'One.', set: office, sfx: [['ding', 'one']], cam: frame(10, 6, { size: 'face', facing: -2.0, side: 8, push: 0.05 }),
    act(lt, c) { O.mia.reset().size(1).place(10, 6, -2.0).setFace(lt < 0.3 ? 'happy' : 'wink').idle(c.t); tg(O, 'mia', 1, c); } });
});
