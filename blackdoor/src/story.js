// story.js: "In this town, the color of your front door determines your entire future."
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import * as THREE from 'three';
import { start, shot, frame, LIGHTS } from './core.js';
import { makeAvatar, FACES } from './avatar.js';
import { SETS, TEX, floor, building, sky, lampPost, tree, bush } from './sets.js';
import { makeSparkles, makePuff, makeEmote, grow } from './fx.js';
import { remap, E, lerp, clamp, box, at, grp, sign, glow, mat } from './util.js';

FACES.stare = ['round', 'none', 'line'];
FACES.whisper = ['small', 'sad', 'o'];
LIGHTS.night = { amb: 0.8, hemi: 0.6, sun: 0.9, dir: [-6, 16, 8], sunColor: '#a9bcff', bg: '#16203a', exposure: 1.0 };
LIGHTS.dusk = { amb: 1.0, hemi: 0.8, sun: 1.2, dir: [10, 12, 9], sunColor: '#ffb98a', bg: '#f0a878', exposure: 1.0 };

const DOOR = { green: '#2fbf4a', blue: '#2f7de1', yellow: '#ffd21f', purple: '#8a3fd8', black: '#0c0c0f', white: '#fbfbff', wood: '#b9783f' };
const HX = [-33, -16.5, 0, 16.5, 33];                // house centres along the street. Mine is the middle one.
const HZ = -7, FZ = HZ + 4.5;                        // house centre z, front wall z

// a house whose front door can change color, glow, swing open onto darkness, and whose curtains can close
function house(wall, doorColor, o = {}) {
  const w = o.w || 14, h = o.h || 13, d = 9, F = d / 2;
  const g = building(w, h, d, wall, { door: false, windows: [2, 2], brick: o.brick });
  const doorMat = new THREE.MeshLambertMaterial({ color: doorColor });
  g.add(at(box(3.9, 6.9, 0.2, o.frame || '#ffffff'), 0, 3.45, F + 0.05), at(box(3.1, 6.3, 0.1, new THREE.MeshBasicMaterial({ color: '#000000' })), 0, 3.15, F + 0.2));
  const eyes = grp(at(box(0.42, 0.2, 0.03, glow('#ff3030', 2.2)), -0.45, 4.6, 0), at(box(0.42, 0.2, 0.03, glow('#ff3030', 2.2)), 0.45, 4.6, 0)); eyes.position.z = F + 0.27; g.add(eyes);
  const leaf = grp(at(box(3.0, 6.2, 0.2, doorMat), 1.5, 3.1, 0), at(box(0.3, 0.3, 0.3, '#d8c070', 0.1), 2.6, 3.2, 0.18)); leaf.position.set(-1.5, 0, F + 0.4); g.add(leaf);
  g.add(at(box(5, 0.4, 1.6, '#cfcbc4'), 0, 0.2, F + 0.9));
  const curtains = []; for (const x of [-w / 4, w / 4]) for (const y of [5, 9.6]) { const c = box(2.7, 3.1, 0.06, o.curtain || '#e8d6b8'); c.position.set(x, y, F + 0.3); g.add(c); curtains.push(c); }
  const H = { group: g, doorMat, leaf, eyes, base: doorColor,
    door(c, glowK = 0) { doorMat.color.set(c); doorMat.emissive.set(c).multiplyScalar(glowK); return H; },
    open(k) { leaf.rotation.y = E.out(clamp(k)) * 1.75; eyes.visible = k > 0.55; return H; },
    curt(k) { for (const c of curtains) { c.scale.x = Math.max(0.001, k); c.visible = k > 0.01; } return H; },
    reset() { H.door(H.base); H.open(0); H.curt(0); } };
  return H;
}

start(() => {
  // ── the street: five houses, sidewalk, road, lamps. Day and night skies swap with the shot's light.
  const daySky = sky(), nightSky = sky('#0a1434', '#33447e');
  const tg = grp(daySky, nightSky, at(floor(220, 70, TEX.grass(), 6), 0, -0.03, -28), at(floor(220, 9, TEX.concrete(), 5), 0, 0.02, 3), at(floor(220, 16, TEX.road(), 6), 0, 0.01, 15.5));
  for (let i = -10; i <= 10; i++) tg.add(at(box(4, 0.04, 0.6, '#ffe45c'), i * 9, 0.04, 15.5));
  const WALLS = ['#f8d7c4', '#d6ecff', '#fff4d6', '#fde2ec', '#e8ddff'], START = [DOOR.green, DOOR.blue, DOOR.wood, DOOR.yellow, DOOR.purple];
  const H = HX.map((x, i) => { const h = house(WALLS[i], START[i], { h: 13 + (i % 2) * 2 }); at(h.group, x, 0, HZ); tg.add(h.group); return h; });
  for (const x of [-24.75, -8.25, 8.25, 24.75]) tg.add(at(lampPost(), x, 0, 6.6));
  for (const x of [-41, 41]) tg.add(at(tree(10), x, 0, -3)); for (const x of [-21, -12, 12, 21]) tg.add(at(bush(), x, 0, -1.6));
  const strings = grp(); for (let i = 0; i < 6; i++) strings.add(at(box(0.05, 60, 0.05, glow('#e9f0ff', 1.6)), 0, 30, 0)); tg.add(strings);
  const town = { group: tg, light: 'outdoor', H, strings,
    reset() { H.forEach(h => h.reset()); strings.visible = false; },
    update(t, c) { const night = (c.shot.light || 'outdoor') === 'night'; daySky.visible = !night; nightSky.visible = night; } };

  // ── the mayor's house: bigger, columns, a white door, the only one in town
  const mg = grp(sky(), at(floor(220, 70, TEX.grass('#5cc04c'), 6), 0, -0.03, -28), at(floor(220, 9, TEX.concrete(), 5), 0, 0.02, 3));
  const MH = house('#eeeaf4', DOOR.white, { w: 24, h: 17, frame: '#d9d4e4', curtain: '#b9a7d8' }); at(MH.group, 0, 0, HZ); mg.add(MH.group);
  for (const x of [-5, 5]) mg.add(at(box(1.1, 13, 1.1, '#ffffff', 0.1), x, 6.5, FZ + 1.4));
  mg.add(at(box(12, 0.8, 2.6, '#ffffff'), 0, 13.2, FZ + 1.4), at(sign('MAYOR', 6, 1.6, { bg: '#ffffff', fg: '#2a2a33', border: '#c9a646' }), 0, 14.6, FZ + 2.75));
  for (const x of [-9, -14, 9, 14]) mg.add(at(bush('#2f8a3f'), x, 0, FZ + 1.4)); mg.add(at(lampPost(), -16, 0, 4), at(lampPost(), 16, 0, 4), at(tree(11), -24, 0, -2), at(tree(11), 24, 0, -2));
  const stamp = sign('ASSIGNED', 8, 2.2, { bg: '#e84b4b', fg: '#ffffff', border: '#ffffff' }); stamp.material.transparent = true; mg.add(stamp);
  const mayorSet = { group: mg, light: 'outdoor', reset() { MH.reset(); stamp.visible = false; } };

  // ── my bedroom
  const bed = SETS.bedroom({ poster: 'HAPPY\n16TH!', bed: '#5b5f6b', rug: '#c9d6ff' });

  // ── cast: identical options in every set
  const OPT = {
    me: { seed: 1, skin: 'light', hair: 'short', hairColor: '#3a2416', top: 'hoodie', topColor: '#6b6f7a', bottom: 'jeans', bottomColor: '#2f4a73' },
    mom: { seed: 2, skin: 'light', hair: 'long', hairColor: '#7a4a2e', top: 'cardigan', topColor: '#f2b7c4', inner: '#ffffff', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a4a6b' },
    dad: { seed: 3, skin: 'light', hair: 'buzz', hairColor: '#3a2416', top: 'sweater', topColor: '#2e9e59', sleeves: 'long', bottom: 'slacks', bottomColor: '#4a4036' },
    mayor: { seed: 4, skin: 'fair', hair: 'swoop', hairColor: '#d9d9de', top: 'vest', topColor: '#ffffff', sleeves: 'long', sleeveColor: '#f4f4f8', bottom: 'slacks', bottomColor: '#f0f0f4', shoe: '#ffffff', sole: '#ddd', glasses: '#c9a646' },
    rich: { seed: 5, skin: 'tan', hair: 'spiky', hairColor: '#2a1a10', top: 'zip', topColor: '#2fbf4a', sleeves: 'long', bottom: 'joggers', bottomColor: '#1d1d22' },
    famous: { seed: 6, skin: 'brown', hair: 'ponytail', hairColor: '#1b1210', top: 'stripes', topColor: '#2f7de1', bottom: 'skirt', bottomColor: '#22262b' },
    happy: { seed: 7, skin: 'fair', hair: 'bob', hairColor: '#e8a23a', top: 'sweater', topColor: '#ffd21f', sleeves: 'long', bottom: 'jeans', bottomColor: '#4f79a7' },
    power: { seed: 8, skin: 'deep', hair: 'dreads', hairColor: '#17110f', top: 'hoodie', topColor: '#8a3fd8', bottom: 'cargo', bottomColor: '#2a2a30' },
    nbr: { seed: 9, skin: 'tan', hair: 'long', hairColor: '#4a2c18', top: 'cardigan', topColor: '#7cc2b4', inner: '#fff', sleeves: 'long', bottom: 'skirt', bottomColor: '#5a3f6b' },
  };
  const cast = set => {
    const c = {}; for (const [k, o] of Object.entries(OPT)) { c[k] = makeAvatar(o); set.group.add(c[k].root); }
    return { ...c, sp: makeSparkles(set.group), puff: makePuff(set.group), bang: makeEmote(set.group, '!'), q: makeEmote(set.group, '?', '#2f7de1'),
      cash: makeEmote(set.group, '$', '#2fbf4a'), star: makeEmote(set.group, '★', '#2f7de1'), heart: makeEmote(set.group, '♥', '#ff3b6b') };
  };
  const T = cast(town), M = cast(mayorSet), B = cast(bed);
  const doorCam = (x, o = {}) => ({ pos: [x + (o.side || 0), o.y || 3.8, FZ + (o.d || 9)], look: [x, o.ly || 3.6, FZ], fov: 58, blur: o.blur === undefined ? 0.35 : o.blur, push: o.push === undefined ? 0.05 : o.push, roll: o.roll, to: o.to, ease: o.ease });
  const ME = 2, mx = HX[ME];

  // ───────── HOOK: the town and its doors
  shot({ line: 'In this town,', set: town, sfx: [['whoosh', 0]], cam: { pos: [-28, 16, 34], look: [-6, 5, -4], fov: 60, blur: 0.08, push: 0, to: { pos: [-12, 11, 28], look: [0, 5, -4] }, ease: 'out' },
    act(lt, c) { T.nbr.reset().place(-10 + lt * 3, 2.4, Math.PI / 2).walk(c.t).setFace('smile'); T.happy.reset().place(14, 3.2, -0.4).idle(c.t).setFace('grin'); } });
  shot({ line: 'the color of your front door', set: town, sfx: [['pop', 'color', 0.7]], cam: doorCam(HX[1], { side: -2, d: 7.5 }),
    act(lt, c) { H[1].door(DOOR.blue, lt > c.w('color') ? 0.35 * Math.max(0, 1 - (lt - c.w('color')) * 2) : 0); } });
  shot({ line: 'determines your entire future.', set: town, cam: { pos: [-40, 5, 9], look: [-34, 4, FZ], fov: 60, blur: 0.15, push: 0, to: { pos: [40, 5, 9], look: [34, 4, FZ] }, ease: 'inOut' } });
  shot({ line: 'When you turn 16,', set: bed, sfx: [['pop', '16'], ['sparkle', '16', 0.5]], cam: frame(3, 2, { size: 'medium', side: 10 }),
    act(lt, c) { B.me.reset().place(3, 2, 0).pose(lt < c.w('16') ? 'open' : 'cheer', lt < c.w('16') ? 1 : remap(lt, c.w('16'), c.w('16') + 0.15)).setFace(lt < c.w('16') ? 'smile' : 'grin').idle(c.t); B.sp.at(lt - c.w('16'), [3, 0, 2]); } });
  shot({ line: 'a mysterious color appears on your front door overnight.', set: town, light: 'night', sfx: [['sparkle', 'appears'], ['rise', 'appears', 0.5]], cam: doorCam(HX[1], { side: 2, d: 8, push: 0.04 }),
    act(lt, c) { const k = E.inOut(remap(lt, c.w('appears'), c.w('appears') + 0.6)); H[1].door('#' + new THREE.Color(DOOR.wood).lerp(new THREE.Color(DOOR.green), k).getHexString(), Math.sin(k * Math.PI) * 0.8); T.sp.at(lt - c.w('appears'), [HX[1], 0, FZ + 1]); } });

  // ───────── THE FOUR COLORS
  const future = (av, x, emote, word, pose, face, extra) => (lt, c) => {
    const t0 = c.w(word); T[av].reset().place(x + 2.6, FZ + 3.2, -0.25).idle(c.t).setFace(lt < t0 ? 'smile' : face);
    if (lt > t0) T[av].pose(pose, remap(lt, t0, t0 + 0.15)); if (emote) T[emote].at(lt - t0, T[av], 2); if (extra) extra(lt, c, t0);
  };
  shot({ line: "Green means you'll become rich.", set: town, sfx: [['ding', 'rich']], cam: doorCam(HX[0] + 1.6, { side: 4, d: 11, ly: 4.2 }),
    act: future('rich', HX[0], 'cash', 'rich', 'cheer', 'grin', (lt, c, t0) => H[0].door(DOOR.green, lt > t0 ? 0.35 : 0)) });
  shot({ line: "Blue means you'll become famous.", set: town, sfx: [['pop', 'famous'], ['sparkle', 'famous', 0.6]], cam: doorCam(HX[1] + 1.6, { side: -4, d: 11, ly: 4.2 }),
    flash: lt => 0, act: future('famous', HX[1], 'star', 'famous', 'wave', 'wink', (lt, c, t0) => { H[1].door(DOOR.blue, lt > t0 ? 0.35 : 0); c.shot.flash = l => (l > t0 && l < t0 + 0.12) || (l > t0 + 0.3 && l < t0 + 0.38) ? 0.55 : 0; }) });
  shot({ line: "Yellow means you'll live a happy life.", set: town, sfx: [['ding', 'happy', 0.7]], cam: doorCam(HX[3] + 1.6, { side: 4, d: 11, ly: 4.2 }),
    act: future('happy', HX[3], 'heart', 'happy', 'cheer', 'laugh', (lt, c, t0) => H[3].door(DOOR.yellow, lt > t0 ? 0.35 : 0)) });
  shot({ line: "Purple means you'll become powerful.", set: town, sfx: [['sparkle', 'powerful'], ['thud', 'powerful']], cam: doorCam(HX[4] + 1.6, { side: -4, d: 13, ly: 4.6, y: 3 }),
    act(lt, c) { const t0 = c.w('powerful'); T.power.reset().place(HX[4] + 2.6, FZ + 3.2, -0.25).idle(c.t).setFace('smug'); if (lt > t0 + 0.47) T.power.pose('flex'); grow(T.power, T.sp, lt, t0, 1, 1.3, 'smug'); H[4].door(DOOR.purple, lt > t0 ? 0.35 : 0); } });

  // ───────── BLACK
  shot({ line: "But there's one color nobody wants...", set: town, cam: { pos: [-6, 4.4, 13], look: [-4, 4.2, 1], fov: 60, blur: 0.2, push: 0.03 },
    act(lt, c) { T.nbr.reset().place(-8, 1.5, 0.3).setFace('worried').idle(c.t); T.happy.reset().place(-3.5, 2.5, 0).setFace('worried').pose('shy').idle(c.t); T.rich.reset().place(1, 1.5, -0.3).setFace('worried').idle(c.t);
      for (const a of [T.nbr, T.happy, T.rich]) a.head.rotation.y += Math.sin(c.t * 2.4 + a.o.seed) * 0.4; } });
  shot({ line: 'Black.', set: town, light: 'night', sfx: [['thud', 'black', 1.3]], cam: doorCam(HX[4], { d: 6.5, push: 0.09, blur: 0.5 }),
    act(lt, c) { H[4].door(DOOR.black); } });
  shot({ line: 'They say people with black doors', set: town, light: 'night', cam: doorCam(HX[4], { side: -6, d: 16, y: 4.6, ly: 5 }),
    act(lt, c) { H[4].door(DOOR.black); T.nbr.reset().place(HX[4] - 9, 3, 0.5).setFace('worried').pose('shy').idle(c.t); } });
  shot({ line: 'are never seen again.', set: town, light: 'night', sfx: [['whoosh', 'seen', 0.7], ['thud', 'again']], cam: doorCam(HX[4], { side: 4, d: 14, y: 4.4, ly: 4.4 }),
    act(lt, c) { const tIn = c.w('seen'), tShut = c.w('again'); H[4].door(DOOR.black).open(lt < tShut ? remap(lt, 0, 0.35) : 1 - remap(lt, tShut, tShut + 0.12));
      if (lt < tIn + 0.5) { const k = remap(lt, 0, tIn + 0.5); T.power.reset().place(HX[4] + 3 - k * 3, FZ + 3 - k * 3.2, Math.PI + 0.6 * (1 - k)).walk(c.t, 0.8).setFace('blank'); T.power.size(lerp(1, 0.9, k)); } } });

  // ───────── MY 16TH
  shot({ line: 'Yesterday, I turned 16.', set: bed, light: 'night', cam: { pos: [-3.6, 8.4, 1.6], look: [-8, 3, -1.2], fov: 60, blur: 0.3 },
    act(lt, c) { B.me.reset().place(-8, 2.6, 0, 2.75).setFace('sleepy'); B.me.root.rotation.x = -Math.PI / 2; B.me.hip.position.y += Math.sin(c.t * 2) * 0.04; } });
  shot({ line: 'I woke up', set: bed, sfx: [['pop', 'woke']], cam: frame(-8, 0.8, { size: 'close', y: 0.5, side: 18 }),
    act(lt, c) { const up = c.w('woke'); if (lt < up) { B.me.reset().place(-8, 2.6, 0, 2.75).setFace('sleepy'); B.me.root.rotation.x = -Math.PI / 2; }
      else { B.me.reset().place(-8, 0.6, 0, 0.5).sit(1.7).setFace('wow').idle(c.t); B.me.pose({ aL: [60, 30], aR: [60, 30] }); } } });
  shot({ line: 'and immediately ran outside', set: town, sfx: [['whoosh', 'ran']], cam: { pos: [mx - 6, 4, 14], look: [mx - 2, 3.4, 1], fov: 60, blur: 0.2, push: 0, to: { pos: [mx + 1, 4, 14], look: [mx + 1, 3.4, 1] }, ease: 'lin' },
    act(lt, c) { const k = remap(lt, 0, c.d); T.me.reset().place(mx + 0.5 + k * 1.5, FZ + 1.5 + k * 7, 0.15).run(c.t).setFace('grin'); T.puff.at(lt - c.w('ran'), [mx + 0.5, 0, FZ + 2]); } });
  shot({ line: 'to check my front door.', set: town, cam: { pos: [mx + 1.5, 5.2, 16], look: [mx, 3.8, FZ], fov: 58, blur: 0.3, push: 0.05 },
    act(lt, c) { T.me.reset().place(mx + 0.5, 6, Math.PI + remap(lt, 0, 0.4) * 0.001).setFace('smile').idle(c.t); H[ME].door(DOOR.black); } });
  shot({ line: 'But something was wrong.', set: town, sfx: [['sad', 'wrong', 0.6]], cam: frame(mx + 0.5, 6, { size: 'close', side: 160, facing: 0 }),
    act(lt, c) { T.me.reset().place(mx + 0.5, 6, Math.PI).setFace(lt < c.w('wrong') ? 'smile' : 'worried').idle(c.t); H[ME].door(DOOR.black); } });
  shot({ line: "My door wasn't green, blue, yellow, or purple.", set: town, sfx: [['tick', 'green'], ['tick', 'blue'], ['tick', 'yellow'], ['tick', 'purple']], cam: doorCam(mx, { d: 8, push: 0.03 }),
    act(lt, c) { let col = DOOR.black; for (const w of ['green', 'blue', 'yellow', 'purple']) if (lt >= c.w(w) && lt < c.w(w) + 0.22) col = DOOR[w]; H[ME].door(col, col === DOOR.black ? 0 : 0.5); } });
  shot({ line: 'It was completely black.', set: town, sfx: [['thud', 'black', 1.2]], cam: doorCam(mx, { d: 5.5, push: 0.1, blur: 0.6, roll: -4 }),
    act(lt, c) { H[ME].door(DOOR.black); } });
  shot({ line: 'My parents started crying,', set: town, sfx: [['sad', 'crying', 0.7]], cam: { pos: [mx + 1, 4.8, FZ + 15], look: [mx, 4, FZ + 2.5], fov: 58, blur: 0.3, push: 0.04 },
    act(lt, c) { H[ME].door(DOOR.black).open(1); H[ME].eyes.visible = false; T.mom.reset().place(mx - 2.9, FZ + 2.8, 0.2).setFace('cry').pose('shy').idle(c.t); T.dad.reset().place(mx + 2.9, FZ + 2.8, -0.2).setFace('cry').pose('slump').idle(c.t); T.mom.hip.rotation.z = Math.sin(c.t * 9) * 0.04; T.dad.hip.rotation.z = Math.sin(c.t * 8 + 1) * 0.04; } });
  shot({ line: 'and my neighbors immediately shut their curtains.', set: town, sfx: [['whoosh', 'shut', 0.6], ['thud', 'curtains', 0.6]], cam: { pos: [HX[1] + 6, 8, 20], look: [HX[1] + 2, 6.4, FZ], fov: 60, blur: 0.1, push: 0.02 },
    act(lt, c) { const k = E.out(remap(lt, c.w('shut'), c.w('shut') + 0.35)); H[1].curt(k); H[0].curt(E.out(remap(lt, c.w('shut') + 0.15, c.w('shut') + 0.5))); H[ME].door(DOOR.black); } });

  // ───────── THE MAYOR
  shot({ line: "I ran to the mayor's house", set: town, sfx: [['whoosh', 'ran']], cam: { pos: [mx - 4, 4.2, 18], look: [mx + 2, 3.4, 4], fov: 60, blur: 0.15, push: 0, to: { pos: [mx + 14, 4.2, 18], look: [mx + 16, 3.4, 4] }, ease: 'lin' },
    act(lt, c) { H[ME].door(DOOR.black); T.me.reset().place(mx + lt * 9, 4, Math.PI / 2).run(c.t).setFace('angry'); } });
  shot({ line: 'to demand answers.', set: mayorSet, sfx: [['thud', 'demand'], ['thud', 'answers']], cam: frame(1.6, FZ + 3.4, { size: 'medium', side: 150 }),
    act(lt, c) { M.me.reset().place(1.6, FZ + 3.4, Math.PI).setFace('angry').idle(c.t); const p = (lt * 3.5) % 1; M.me.pose({ aR: [100 - Math.sin(p * Math.PI) * 25, 0] }); } });
  shot({ line: 'But when I arrived,', set: mayorSet, cam: { pos: [-10, 9, 30], look: [0, 8, FZ], fov: 60, blur: 0.08, push: 0.03 },
    act(lt, c) { M.me.reset().place(-6 + lt * 3, 10, Math.PI * 0.85).walk(c.t).setFace('serious'); } });
  shot({ line: 'I noticed something strange.', set: mayorSet, sfx: [['pop', 'strange', 0.6]], cam: frame(1.5, 4, { size: 'close', side: -20 }),
    act(lt, c) { M.me.reset().place(1.5, 4, -0.5).setFace(lt < c.w('strange') ? 'serious' : 'sus').idle(c.t); M.q.at(lt - c.w('strange'), M.me, 2); } });
  shot({ line: 'Every house in town had a colored door', set: town, cam: { pos: [-38, 4.6, 12], look: [-33, 4, FZ], fov: 60, blur: 0.12, push: 0, to: { pos: [26, 4.6, 12], look: [33, 4, FZ] }, ease: 'inOut' },
    act(lt, c) { H[ME].door(DOOR.black); } });
  shot({ line: 'except his.', set: mayorSet, sfx: [['ding', 'his', 0.6]], cam: { pos: [0, 6, 26], look: [0, 6, FZ], fov: 60, blur: 0.1, push: 0.05 } });
  shot({ line: 'His front door was completely white.', set: mayorSet, sfx: [['sparkle', 'white', 0.6]], cam: doorCam(0, { d: 7, push: 0.06 }),
    act(lt, c) { MH.door(DOOR.white, lt > c.w('white') ? 0.25 : 0); } });
  shot({ line: 'I asked him what the colors really meant.', set: mayorSet, cam: { pos: [0.4, 4.4, FZ + 13], look: [0, 4.1, FZ + 3.4], fov: 58, blur: 0.4 },
    act(lt, c) { M.mayor.reset().place(-2.3, FZ + 3.4, 0.5).setFace('smile').idle(c.t); M.me.reset().place(2.3, FZ + 3.4, -0.5).pose('open', 0.7).setFace(lt < c.w('asked') ? 'serious' : 'say').idle(c.t); if (lt > c.w('asked')) M.me.talk(c.t); } });
  shot({ line: 'He finally admitted the truth.', set: mayorSet, sfx: [['sad', 'truth', 0.5]], cam: frame(-2.3, FZ + 3.4, { size: 'close', side: 14 }),
    act(lt, c) { M.mayor.reset().place(-2.3, FZ + 3.4, 0.3).pose('slump', remap(lt, 0, 0.4)).setFace(lt < c.w('admitted') ? 'neutral' : 'sad').idle(c.t, 0.5); } });
  shot({ line: 'Green, blue, yellow, and purple', set: town, sfx: [['tick', 'green'], ['tick', 'blue'], ['tick', 'yellow'], ['tick', 'purple']], cam: { pos: [0, 12, 48], look: [0, 5, FZ], fov: 58, blur: 0.05, push: 0.03 },
    act(lt, c) { H[ME].door(DOOR.black); [[0, 'green'], [1, 'blue'], [3, 'yellow'], [4, 'purple']].forEach(([i, w]) => H[i].door(DOOR[w], lt > c.w(w) ? 0.7 : 0)); } });
  shot({ line: "weren't predictions of your future.", set: mayorSet, cam: frame(-2.3, FZ + 3.4, { size: 'face', side: -10, push: 0.05 }),
    act(lt, c) { M.mayor.reset().place(-2.3, FZ + 3.4, 0.1).setFace('say').talk(c.t, 0.6); } });
  shot({ line: 'They were assignments.', set: mayorSet, sfx: [['thud', 'assignments', 1.3]], cam: { pos: [0, 4.6, FZ + 15], look: [0, 4.6, FZ + 3], fov: 58, blur: 0.3, push: 0.03 },
    act(lt, c) { M.mayor.reset().place(-2.3, FZ + 3.4, 0.3).setFace(lt < c.w('assignments') ? 'serious' : 'smug').idle(c.t); M.me.reset().place(2.3, FZ + 3.4, -0.5).setFace(lt < c.w('assignments') ? 'serious' : 'shock').idle(c.t);
      const k = remap(lt, c.w('assignments'), c.w('assignments') + 0.18); if (k > 0) { stamp.visible = true; at(stamp, 0, 7.4, FZ + 5); stamp.scale.setScalar(lerp(1.8, 0.75, E.out(k))); stamp.rotation.z = -0.12; stamp.material.opacity = Math.min(1, k * 2); } } });
  shot({ line: "The town had been secretly controlling everyone's lives.", set: town, sfx: [['whoosh', 'controlling', 0.6]], cam: { pos: [-8, 6, 20], look: [-6, 6, 1], fov: 60, blur: 0.15, push: 0.02 },
    act(lt, c) { const ppl = [[T.rich, -16], [T.famous, -11], [T.happy, -6], [T.nbr, -1], [T.dad, 4]]; strings.visible = lt > c.w('controlling') - 0.1;
      ppl.forEach(([a, x], i) => { const jerk = Math.sin(c.t * 4 + i * 1.3); a.reset().place(x, 2, 0).setFace('blank'); a.pose({ aL: [40 + jerk * 30, 20], aR: [40 - jerk * 30, 20], lL: Math.max(0, jerk) * 30, lR: Math.max(0, -jerk) * 30 }); a.hip.position.y += Math.abs(jerk) * 0.25;
        const s = strings.children[i]; s.visible = true; s.position.set(x, 31.5 + Math.abs(jerk) * 0.25, 0); }); strings.children[5].visible = false; } });
  shot({ line: 'But black meant you were impossible to control.', set: town, sfx: [['rise', 'impossible', 0.6]], cam: frame(mx + 0.5, 4, { size: 'close', side: -8, low: 0.45 }),
    act(lt, c) { H[ME].door(DOOR.black); T.me.reset().place(mx + 0.5, 4, 0).setFace(lt < c.w('impossible') ? 'serious' : 'smirk').pose('hips', remap(lt, c.w('impossible'), c.w('impossible') + 0.2)).idle(c.t); } });

  // ───────── THE WHISPER
  shot({ line: "Suddenly, the mayor's door started turning black.", set: mayorSet, sfx: [['whoosh', 'suddenly', 0.6], ['fall', 'turning']], cam: doorCam(0, { d: 9, push: 0.05 }),
    act(lt, c) { const k = E.inOut(remap(lt, c.w('started'), c.d)); MH.door('#' + new THREE.Color(DOOR.white).lerp(new THREE.Color(DOOR.black), k).getHexString()); } });
  shot({ line: 'He looked at me and whispered...', set: mayorSet, cam: frame(-2.3, FZ + 3.4, { size: 'close', side: -16 }),
    act(lt, c) { MH.door(DOOR.black); M.mayor.reset().place(-2.3, FZ + 3.4, 0.6).setFace(lt < c.w('whispered') ? 'worried' : 'whisper').idle(c.t, 0.4); } });
  shot({ line: '"Whatever you do,', set: mayorSet, cam: frame(-2.3, FZ + 3.4, { size: 'face', side: 18, push: 0.06 }),
    act(lt, c) { MH.door(DOOR.black); M.mayor.reset().place(-2.3, FZ + 3.4, 0.6).setFace('whisper').talk(c.t, 0.3); } });
  shot({ line: "don't let them know you're awake.\"", set: mayorSet, sfx: [['thud', 'awake', 0.9]], cam: frame(-2.3, FZ + 3.4, { size: 'face', side: 8, push: 0.1, low: 0.3 }),
    act(lt, c) { MH.door(DOOR.black); M.mayor.reset().place(-2.3, FZ + 3.4, 0.4).setFace(lt < c.w('awake') ? 'whisper' : 'stare').talk(c.t, lt < c.w('awake') ? 0.3 : 0); } });

  // ───────── BUTTON: every black door opens
  shot({ line: 'Then every black door in town opened', set: town, light: 'night', sfx: [['thud', 'opened', 1.2], ['whoosh', 'opened', 0.8]], cam: { pos: [mx, 5, 13], look: [mx, 4, FZ], fov: 60, blur: 0.25, push: 0.03 },
    act(lt, c) { H.forEach(h => h.door(DOOR.black).open(remap(lt, c.w('opened'), c.w('opened') + 0.4))); T.me.reset().place(mx + 2.6, 2.5, Math.PI - 0.3).setFace('shock').idle(c.t); } });
  shot({ line: 'at the exact same time.', set: town, light: 'night', sfx: [['thud', 'time', 1.3]], cam: { pos: [0, 9, 40], look: [0, 5, FZ], fov: 60, blur: 0.05, push: 0.06 },
    act(lt, c) { H.forEach(h => h.door(DOOR.black).open(1)); T.me.reset().place(mx + 2.6, 4, Math.PI).idle(c.t); } });
});
