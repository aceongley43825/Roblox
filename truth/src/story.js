// story.js: "In this town, the government made lying illegal."
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import * as THREE from 'three';
import { start, shot, frame, LIGHTS } from './core.js';
import { makeAvatar, FACES } from './avatar.js';
import { SETS, room, TEX, sky, lampPost, plant, bookshelf, sofa, rug, windowPane, door } from './sets.js';
import { makeSparkles, makeBulb, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, box, at, grp, sign, glow, mat, PRE } from './util.js';

FACES.stare = ['round', 'none', 'line'];
FACES.creep = ['round', 'none', 'grin'];
FACES.ko = ['squeeze', 'none', 'o'];
LIGHTS.dim = { amb: 0.95, hemi: 0.7, sun: 0.95, dir: [-6, 18, 12], sunColor: '#dfe4ff', bg: '#1b2236', exposure: 1.0 };
LIGHTS.night = { amb: 0.8, hemi: 0.6, sun: 0.9, dir: [-6, 16, 8], sunColor: '#a9bcff', bg: '#16203a', exposure: 1.0 };
LIGHTS.dusk = { amb: 1.1, hemi: 0.8, sun: 1.4, dir: [12, 9, 10], sunColor: '#ffb070', bg: '#f08a4b', exposure: 1.0 };

// the truth chip: a glowing square on the side of the neck. setChip(av, '#ff3b30') recolours it.
const CHIP = { cyan: '#38e8ff', red: '#ff3b30', green: '#4bff7a' };
function addChip(av) {
  const m = glow(CHIP.cyan, 1.8), c = grp(at(box(0.34, 0.34, 0.1, '#20242c', 0.04), 0, 0, 0), at(box(0.2, 0.2, 0.06, m), 0, 0, 0.05));
  c.position.set(-0.5, 0.14, 0.12); c.rotation.y = -Math.PI / 2; av.head.add(c); av.chip = c; av.chipM = m;
  PRE.push(() => { m.color.set(CHIP.cyan).multiplyScalar(1.8); c.scale.setScalar(1); });
}
const setChip = (av, color, k = 1.8) => av.chipM.color.set(color).multiplyScalar(k);
// a phone in the right hand, screen toward the holder's face
function phone(glowOn = true) {
  const scr = glow('#9fe0ff', 1.2), g = grp(at(box(0.62, 1.15, 0.12, '#17181c', 0.06), 0, 0, 0), at(box(0.52, 0.98, 0.04, scr), 0, 0, 0.07));
  g.userData.scr = scr; return g;
}

start(() => {
  // ── sets
  const SHOPS = [['BAKERY', '#f8c5c7', '#e84b6a'], ['TOYS', '#bfe3ff', '#2f7de1'], ['DINER', '#fff0b8', '#e8632b'], ['POLICE', '#d7e3ff', '#2f4fa8'], ['PETS', '#e4d0ff', '#7b3fc4']];
  const town = SETS.street({ shops: SHOPS });
  const bill = grp(at(box(0.4, 4.5, 0.4, '#17181c'), -3, 15, -2.4), at(box(0.4, 4.5, 0.4, '#17181c'), 3, 15, -2.4), at(box(9.2, 4.8, 0.4, '#ffffff'), 0, 18.6, -2.4),
    at(sign(['LYING IS', 'ILLEGAL'], 8.6, 4.2, { bg: '#e84b4b', fg: '#ffffff' }), 0, 18.6, -2.15));
  town.group.add(bill, at(sign(['CELLS:', 'EMPTY'], 3.4, 2, { bg: '#ffffff', fg: '#2f4fa8', border: '#2f4fa8' }), 21.5, 4.2, -1.9));
  const tvScreen = sign(['BREAKING', 'NEWS'], 8.6, 4.2, { bg: '#c0141c', fg: '#ffffff', glowing: true });
  town.group.add(at(tvScreen, 0, 18.6, -2.12)); town.reset = () => { tvScreen.visible = false; };

  const walk = SETS.street({ shops: SHOPS }); walk.light = 'dusk'; walk.group.remove(walk.group.children[0]); walk.group.add(sky('#e8703c', '#ffd59a'));

  const home = { group: room({ floorTex: TEX.wood('#c98f52'), tile: 6, wallColor: '#f6e4c8', trim: '#ffffff', trimY: 0.6, w: 34, d: 24, lights: 1 }), light: 'warm' };
  const tvOff = box(6.4, 3.6, 0.2, '#111216'), tvOn = sign(['LIVE: MAYOR', 'BREAKING NEWS'], 6, 3.2, { bg: '#c0141c', fg: '#ffffff', glowing: true });
  home.group.add(at(sofa('#e8734f'), -6, 0, -3.6), at(rug(11, 6, '#9fd3c7'), -3, 0, 2), at(plant(), -14, 0, -4.6), at(windowPane(5, 4), -6, 8, -5.85),
    at(box(7, 4.2, 0.3, '#22252c'), 8, 7, -5.8), at(tvOff, 8, 7, -5.6), at(tvOn, 8, 7, -5.45), at(box(6, 1.6, 1.6, '#b9783f'), 8, 0.8, -4.6),
    at(sign(['FAMILY', 'NEVER LIES'], 3.2, 2, { bg: '#fff', fg: '#e8632b', border: '#b9783f' }), -14, 8.6, -5.85), at(door('', '#7a5634'), 14, 0, -5.9));
  home.reset = () => { tvOn.visible = false; tvOff.visible = true; };

  const hall = { group: room({ floorTex: TEX.checker('#ffffff', '#c9ced8'), tile: 5, wallColor: '#1d2a5a', trim: '#f2b01e', trimY: 4, w: 36, d: 24, lights: 2 }), light: 'indoor' };
  const flag = x => grp(at(box(0.22, 10, 0.22, '#d8c070'), x, 5, -4.5), at(box(2.6, 1.7, 0.08, '#2f4fa8'), x + 1.4, 9, -4.5), at(box(2.6, 0.5, 0.1, '#e84b4b'), x + 1.4, 8.6, -4.45));
  hall.group.add(at(sign('CITY HALL', 10, 1.8, { bg: '#1d2a5a', fg: '#f2b01e' }), 0, 10.4, -5.85), flag(-8), flag(5.4),
    at(sign(['TRUTH', 'IS LAW'], 4, 4, { bg: '#f2b01e', fg: '#1d2a5a' }), 0, 6.6, -5.85),
    at(box(3.4, 3.6, 1.8, '#7a5634', 0.08), 0, 1.8, 1.6), at(sign('MAYOR', 2.8, 0.9, { bg: '#f2b01e', fg: '#1d2a5a' }), 0, 2.6, 2.52),
    at(box(0.12, 1.2, 0.12, '#222'), 0, 4.1, 1.4), at(box(0.3, 0.3, 0.3, '#222', 0.08), 0, 4.8, 1.6),
    at(sign('LIVE', 2, 0.9, { bg: '#e8211c', fg: '#ffffff', glowing: true }), -10, 8, -5.85));

  const bed = SETS.bedroom({ poster: ['TELL THE', 'TRUTH'], bed: '#2f7de1' });
  const hatch = grp(at(box(4, 0.12, 4, '#7a4e2a'), 0, 0, 0)); for (let i = -1; i <= 1; i++) hatch.add(at(box(0.08, 0.14, 4, '#4a2e17'), i * 1.3, 0.01, 0)); hatch.add(at(box(0.6, 0.18, 0.3, '#c9ced8', 0.05), 1.4, 0.06, 0));
  const slit = box(3.8, 0.02, 0.1, glow('#ff3b30', 2)); hatch.add(at(slit, 0, 0.02, 2.02));
  at(hatch, 2, 0.1, 4); bed.group.add(hatch); bed.reset = () => { hatch.position.y = 0.1; hatch.rotation.set(0, 0, 0); slit.visible = false; };

  // giant phone for the message close-ups
  const msg = { group: room({ floorTex: TEX.wood('#d8a25c'), tile: 6, wallColor: '#cfe0ff', trim: '#ffffff', trimY: 0.6, w: 30, d: 22, lights: 1 }), light: 'night' };
  const ph = grp(at(box(6, 11.6, 0.6, '#17181c', 0.6), 0, 0, 0));
  const scr = k => sign(k, 5.2, 10.4, { bg: '#0f1420', fg: '#ffffff', weight: 800, glowing: true, align: 'left', pad: 0.1 });
  const pages = [
    scr(['MAYOR', '1 new message', '', '', '', '', '', '', '', '', '']),
    scr(['MAYOR', '1 new message', '', 'Your real parents', '', '', '', '', '', '', '']),
    scr(['MAYOR', '1 new message', '', 'Your real parents', 'have been waiting', 'underground', '', '', '', '', '']),
    scr(['MAYOR', '1 new message', '', 'Your real parents', 'have been waiting', 'underground', 'for 16 years.', '', '', '', '']),
  ];
  pages.forEach(p => { p.position.z = 0.32; ph.add(p); });
  const handM = mat('#eeb98f'); ph.add(at(box(1.6, 3.2, 1.6, handM), 3.2, -3.4, 0.2), at(box(1.6, 3.2, 1.6, handM), -3.2, -3.4, 0.2));
  at(ph, 0, 7, 2); msg.group.add(ph); msg.reset = () => { pages.forEach((p, i) => p.visible = i === 0); ph.position.set(0, 7, 2); ph.rotation.set(0, 0, 0); };
  msg.page = n => pages.forEach((p, i) => p.visible = i === n);

  // ── cast: identical options in every set. Everyone has a chip except the hero.
  const OPT = {
    hero: { seed: 1, skin: 'light', hair: 'short', hairColor: '#4a2c18', top: 'hoodie', topColor: '#2f7de1', bottom: 'jeans', bottomColor: '#3a4a6b' },
    mom: { seed: 2, skin: 'fair', hair: 'long', hairColor: '#7a4a2e', top: 'cardigan', topColor: '#f4f1ea', inner: '#c0392b', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a4a6b', shoe: '#2a2a30', sole: '#111' },
    girl: { seed: 7, skin: 'brown', hair: 'buns', hairColor: '#17110f', top: 'dress', topColor: '#ff7aa8', bottom: 'skirt', bottomColor: '#ff7aa8', height: 0.72, shoe: '#ffffff' },
    mayor: { seed: 8, skin: 'tan', hair: 'buzz', hairColor: '#8a8a8a', top: 'suit', topColor: '#22262b', sleeves: 'long', bottom: 'slacks', bottomColor: '#22262b', shoe: '#111', sole: '#000', glasses: true },
    liar: { seed: 4, skin: 'tan', hair: 'buzz', hairColor: '#2a1a10', top: 'vest', topColor: '#f2b01e', sleeves: 'long', bottom: 'cargo', bottomColor: '#5b5f44', shoe: '#6b4a2a' },
    lady: { seed: 5, skin: 'deep', hair: 'ponytail', hairColor: '#17110f', top: 'sweater', topColor: '#7b3fc4', sleeves: 'long', bottom: 'skirt', bottomColor: '#22262b' },
    cop: { seed: 9, skin: 'light', hair: 'short', hairColor: '#2a1a10', top: 'shirt', topColor: '#2f4fa8', sleeves: 'long', bottom: 'slacks', bottomColor: '#1d2a5a', cap: '#1d2a5a', shoe: '#111', sole: '#000' },
    kid: { seed: 6, skin: 'light', hair: 'spiky', hairColor: '#e8632b', top: 'stripes', topColor: '#f4f4f4', bottom: 'jeans', bottomColor: '#274b8f', height: 0.8 },
  };
  const cast = set => {
    const c = {}; for (const [k, o] of Object.entries(OPT)) { c[k] = makeAvatar(o); if (k !== 'hero') addChip(c[k]); set.group.add(c[k].root); }
    c.hero.phone = phone(); c.hero.phone.position.set(0, -0.2, 0.62); c.hero.phone.rotation.x = Math.PI / 2; c.hero.handR.add(c.hero.phone);
    PRE.push(() => { c.hero.phone.visible = false; c.hero.phone.position.set(0, -0.2, 0.62); });
    return { ...c, sp: makeSparkles(set.group), bulb: makeBulb(set.group), puff: makePuff(set.group), bang: makeEmote(set.group, '!'), q: makeEmote(set.group, '?', '#2f7de1'), bang2: makeEmote(set.group, '!!') };
  };
  const T = cast(town), W = cast(walk), H = cast(home), M = cast(hall), B = cast(bed);
  const holdPhone = (av, t, buzz = 0) => { av.pose({ aR: [72, -18] }); av.phone.visible = true; if (buzz) av.phone.position.x = Math.sin(t * 90) * 0.06 * buzz; };

  // ───────── HOOK: the truth town
  shot({ line: 'In this town,', set: town, sfx: [['whoosh', 0]], cam: { pos: [3, 5, 26], look: [0, 8, 0], fov: 60, blur: 0.1, push: 0.02 },
    act(lt, c) { T.liar.reset().place(-6 + lt * 4, 3.5, Math.PI / 2).walk(c.t).setFace('smile'); T.lady.reset().place(6, 2, -0.4).setFace('smile').idle(c.t); T.kid.reset().place(2, 4.5, 0.2).setFace('grin').idle(c.t); } });
  shot({ line: 'the government made lying illegal.', set: town, sfx: [['thud', 'illegal', 1.2]], cam: { pos: [0, 12, 12], look: [0, 18, -2], fov: 58, blur: 0.4, push: 0.04 },
    act(lt, c) { bill.scale.setScalar(1); } });
  shot({ line: 'Every citizen has a chip implanted in their neck', set: town, sfx: [['pop', 'chip'], ['sparkle', 'neck', 0.6]], cam: { pos: [-2.9, 4.7, 4.3], look: [-0.2, 4.2, 2], fov: 50, blur: 0.9, push: 0.05 },
    act(lt, c) { T.lady.reset().place(0, 2, -0.35).setFace('neutral').idle(c.t, 0.3); const k = remap(lt, c.w('chip'), c.w('chip') + 0.2); T.lady.chip.scale.setScalar(1 + E.back(k) * 0.4 * (1 - remap(lt, c.w('chip') + 0.4, c.w('chip') + 0.8))); } });
  shot({ line: 'that forces them to tell the truth.', set: town, cam: frame(0, 2, { size: 'close', side: -24 }),
    act(lt, c) { T.lady.reset().place(0, 2, -0.3).setFace(lt < c.w('truth') ? 'serious' : 'say').idle(c.t); if (lt > c.w('truth')) T.lady.talk(c.t); setChip(T.lady, CHIP.cyan, 1.8 + Math.sin(c.t * 10) * 0.6); } });
  shot({ line: 'If you lie,', set: town, sfx: [['tick', 'lie']], cam: frame(-3, 3, { size: 'close', side: 16 }),
    act(lt, c) { T.liar.reset().place(-3, 3, 0.2).pose('open', 0.7).setFace(lt < c.w('lie') ? 'smirk' : 'say').idle(c.t); if (lt > c.w('lie')) { T.liar.talk(c.t); setChip(T.liar, CHIP.red, 2 + Math.sin(c.t * 30) * 1); } } });
  shot({ line: 'you die.', set: town, sfx: [['pop', 'die'], ['thud', 'die', 1.2]], cam: frame(-3, 3, { size: 'full', side: 20 }),
    act(lt, c) { const k = E.in(remap(lt, c.w('die'), c.w('die') + 0.35)); T.liar.reset().place(-3, 3, 0.2).setFace(k > 0 ? 'ko' : 'shock'); T.liar.root.rotation.x = -k * Math.PI / 2; T.liar.pose({ aL: [0, 60], aR: [0, 60] }, k); setChip(T.liar, CHIP.red, k < 1 ? 3 : 0.3);
      T.lady.reset().place(2.5, 1, -0.6).setFace(k > 0.5 ? 'shock' : 'neutral').idle(c.t); T.bang.at(lt - c.w('die') - 0.2, T.lady, 1); } });
  shot({ line: 'At first, everyone loved it.', set: town, sfx: [['ding', 'loved', 0.6]], cam: { pos: [0, 4.5, 15], look: [0, 4, 2], fov: 60, blur: 0.15 },
    act(lt, c) { const on = lt > c.w('loved'); for (const [av, x, z] of [[T.lady, -4.5, 2], [T.kid, -1.2, 3], [T.cop, 1.8, 2.4], [T.mom, 5, 2]]) { av.reset().place(x, z, 0).setFace(on ? 'grin' : 'smile').idle(c.t); if (on) { av.pose('cheer', remap(lt, c.w('loved'), c.w('loved') + 0.15)); av.jump(((c.t * 2.2) + x) % 1, 0.5); } } } });
  shot({ line: 'There were no more criminals,', set: town, cam: frame(17, 1.6, { size: 'medium', side: 18 }),
    act(lt, c) { T.cop.reset().place(17, 1.6, -0.2).pose('shrug', remap(lt, c.w('criminals'), c.w('criminals') + 0.2)).setFace(lt < c.w('criminals') ? 'neutral' : 'smirk').idle(c.t); } });
  shot({ line: 'cheating, or secrets.', set: town, sfx: [['pop', 'secrets', 0.7]], cam: frame(-0.5, 2.6, { size: 'medium', side: -8 }),
    act(lt, c) { T.kid.reset().place(-2, 2.6, 0.5).setFace('grin').idle(c.t); T.lady.reset().place(1.6, 2.4, -0.5).setFace(lt < c.w('secrets') ? 'smile' : 'happy').idle(c.t); if (lt > c.w('secrets')) { T.kid.pose('open'); T.kid.talk(c.t); } } });

  // ───────── THE GIRL
  shot({ line: 'But yesterday,', set: walk, sfx: [['whoosh', 0, 0.8]], cam: { pos: [-10, 6, 20], look: [0, 6, 0], fov: 60, blur: 0.1, push: 0, to: { pos: [4, 6, 20], look: [6, 6, 0] }, ease: 'lin' } });
  shot({ line: 'something terrifying happened.', set: walk, sfx: [['sad', 'terrifying', 0.6]], cam: frame(2, 3, { size: 'close', side: 12, push: 0.06 }),
    act(lt, c) { W.hero.reset().place(2, 3, 0).setFace(lt < c.w('terrifying') ? 'serious' : 'worried').idle(c.t); } });
  shot({ line: 'I was walking home', set: walk, cam: { pos: [6, 4.2, 16], look: [0, 4, 3], fov: 60, blur: 0.2, push: 0, to: { pos: [-2, 4.2, 16], look: [-6, 4, 3] }, ease: 'lin' },
    act(lt, c) { W.hero.reset().place(4 - lt * 5, 3, -Math.PI / 2).walk(c.t).setFace('smile'); } });
  shot({ line: 'when a little girl grabbed my arm', set: walk, sfx: [['pop', 'grabbed'], ['thud', 'grabbed', 0.6]], cam: frame(-3, 3, { size: 'full', side: 10 }),
    act(lt, c) { const g = c.w('grabbed'); const k = E.out(remap(lt, 0, g)); W.girl.reset().place(lerp(-9, -4.2, k), 3.2, Math.PI / 2).setFace('serious'); if (lt < g) W.girl.run(c.t); else W.girl.pose({ aR: [70, 0] });
      W.hero.reset().place(-2, 3, lt < g ? -Math.PI / 2 : -0.9).setFace(lt < g ? 'smile' : 'shock').idle(c.t); if (lt > g) W.hero.pose({ aL: [30, 30] }); W.bang.at(lt - g, W.hero, 1); } });
  shot({ line: 'and whispered,', set: walk, cam: frame(-4.2, 3.2, { size: 'face', h: 0.72, side: 14, low: 0.05 }),
    act(lt, c) { W.girl.reset().place(-4.2, 3.2, 0.7).pose({ aR: [70, 0] }).setFace('serious'); W.girl.head.rotation.x = -0.15; } });
  shot({ line: '"Your family isn\'t who you think they are."', set: walk, sfx: [['tick', 'family'], ['thud', 'are', 0.7]], cam: frame(-4.2, 3.2, { size: 'face', h: 0.72, side: -8, low: 0.15, push: 0.07 }),
    act(lt, c) { W.girl.reset().place(-4.2, 3.2, 0.4).setFace(lt < c.w('are') ? 'say' : 'stare'); if (lt < c.w('are')) W.girl.talk(c.t, 0.5); W.girl.head.rotation.x = -0.15; setChip(W.girl, CHIP.green, 2 + Math.sin(c.t * 8)); } });
  shot({ line: 'I laughed', set: walk, sfx: [['boing', 'laughed', 0.6]], cam: frame(-2, 3, { size: 'close', side: -18 }),
    act(lt, c) { W.hero.reset().place(-2, 3, -0.4).setFace('laugh').idle(c.t); W.hero.hip.position.y += Math.abs(Math.sin(c.t * 14)) * 0.08; } });
  shot({ line: 'and asked what she meant.', set: walk, cam: frame(-3, 3, { size: 'medium', side: 4 }),
    act(lt, c) { W.hero.reset().place(-2, 3, -0.6).pose('shrug', remap(lt, 0, 0.3)).setFace('smirk').idle(c.t); if (lt > c.w('asked')) W.hero.talk(c.t); W.girl.reset().place(-4.2, 3.2, 0.7).setFace('serious'); W.q.at(lt - c.w('meant'), W.hero); } });
  shot({ line: 'She said, "Your parents have been lying to you', set: walk, cam: frame(-4.2, 3.2, { size: 'close', h: 0.72, side: 18, low: 0.1 }),
    act(lt, c) { W.girl.reset().place(-4.2, 3.2, 0.7).setFace(lt < c.w('your') ? 'serious' : 'say'); if (lt > c.w('your')) W.girl.talk(c.t, 0.6); if (lt > c.w('lying')) W.girl.pose('point', remap(lt, c.w('lying'), c.w('lying') + 0.15)); setChip(W.girl, CHIP.green, 2 + Math.sin(c.t * 8)); } });
  shot({ line: 'your entire life."', set: walk, sfx: [['thud', 'life']], cam: frame(-2, 3, { size: 'face', side: -10, push: 0.08 }),
    act(lt, c) { W.hero.reset().place(-2, 3, -0.6).setFace(lt < c.w('life') ? 'worried' : 'shock').idle(c.t, 0.4); } });

  // ───────── MOM
  shot({ line: 'I rushed home', set: home, sfx: [['whoosh', 0]], cam: { pos: [14, 4.4, 13], look: [12, 3.8, 0], fov: 60, blur: 0.2, push: 0, to: { pos: [6, 4.4, 13], look: [4, 3.8, 0] }, ease: 'lin' },
    act(lt, c) { H.hero.reset().place(14 - lt * 8, 1 + lt * 1.2, -Math.PI / 2).run(c.t).setFace('worried'); } });
  shot({ line: 'and confronted my mom.', set: home, cam: { pos: [1, 4.6, 14], look: [0, 4, 1], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { H.mom.reset().place(-2.5, 1, 0.5).setFace(lt < c.w('mom') ? 'smile' : 'worried').idle(c.t); H.hero.reset().place(2.8, 2, -0.9).setFace('serious').idle(c.t); if (lt > c.w('confronted')) H.hero.pose('point', remap(lt, c.w('confronted'), c.w('confronted') + 0.15)); } });
  shot({ line: 'I asked her, "Are you really my mother?"', set: home, sfx: [['tick', 'really']], cam: frame(2.8, 2, { size: 'close', side: 22 }),
    act(lt, c) { H.hero.reset().place(2.8, 2, -0.7).pose('open', 0.6).setFace(lt < c.w('are') ? 'serious' : 'say').idle(c.t); if (lt > c.w('are')) H.hero.talk(c.t); } });
  shot({ line: 'She started crying.', set: home, sfx: [['sad', 'crying', 0.7]], cam: frame(-2.5, 1, { size: 'close', side: -14, push: 0.05 }),
    act(lt, c) { H.mom.reset().place(-2.5, 1, 0.6).setFace(lt < c.w('crying') ? 'worried' : 'cry').idle(c.t); if (lt > c.w('crying')) H.mom.pose('shy', remap(lt, c.w('crying'), c.w('crying') + 0.3)); } });
  shot({ line: 'Then she said,', set: home, cam: frame(-2.5, 1, { size: 'face', side: 8, push: 0.06 }),
    act(lt, c) { H.mom.reset().place(-2.5, 1, 0.5).setFace('cry'); H.mom.head.rotation.x = 0.15 * (1 - remap(lt, 0, 0.6)); } });
  shot({ line: '"No."', set: home, sfx: [['thud', 0, 1.3]], cam: frame(-2.5, 1, { size: 'face', side: -4, low: 0.2, push: 0.15 }), flash: lt => Math.max(0, 0.5 - lt * 3),
    act(lt, c) { H.mom.reset().place(-2.5, 1, 0.5).setFace('sad'); setChip(H.mom, CHIP.green, 3); H.mom.chip.scale.setScalar(1.4); } });
  shot({ line: 'Before I could ask anything else,', set: home, cam: frame(2.8, 2, { size: 'close', side: 14 }),
    act(lt, c) { H.hero.reset().place(2.8, 2, -0.7).pose('reach', 0.3).setFace(lt < c.w('ask') ? 'shock' : 'say').idle(c.t); if (lt > c.w('ask')) H.hero.talk(c.t); } });

  // ───────── THE PHONES + THE MAYOR
  shot({ line: 'every phone in town started ringing.', set: town, sfx: [['tick', 'phone'], ['tick', 'town'], ['ding', 'started', 0.5], ['ding', 'ringing', 0.6]], cam: { pos: [0, 5.5, 15], look: [0, 4.5, 2], fov: 60, blur: 0.15, push: 0.05 },
    act(lt, c) { const r = lt > c.w('started'); for (const [av, x, z] of [[T.lady, -5, 2.4], [T.liar, -1.6, 3.2], [T.cop, 2, 2.2], [T.kid, 5, 3]]) { av.reset().place(x, z, 0).setFace(r ? 'shock' : 'neutral').idle(c.t); av.pose({ aR: [100, 10] }); if (r) av.armR.rotation.z += Math.sin(c.t * 80 + x) * 0.06; }
      if (r) { T.bang.at(lt - c.w('started'), T.liar, 2); T.bang2.at(lt - c.w('ringing'), T.cop, 2); } } });
  shot({ line: 'The mayor appeared on every screen.', set: town, sfx: [['pop', 'appeared'], ['whoosh', 'screen', 0.6]], cam: { pos: [0, 12, 13], look: [0, 17.5, -2], fov: 58, blur: 0.4, push: 0.04 },
    act(lt, c) { tvScreen.visible = lt > c.w('appeared') && !(lt < c.w('appeared') + 0.25 && Math.floor(c.t * 30) % 2); } });
  shot({ line: 'He said, "Citizens,', set: hall, sfx: [['thud', 'citizens', 0.6]], cam: { pos: [0, 5.8, 13], look: [0, 5.2, 0], fov: 58, blur: 0.25, push: 0.03 },
    act(lt, c) { M.mayor.reset().place(0, -0.4, 0).pose('open', remap(lt, c.w('citizens'), c.w('citizens') + 0.2)).setFace(lt < c.w('citizens') ? 'serious' : 'say').idle(c.t); if (lt > c.w('citizens')) M.mayor.talk(c.t); } });
  shot({ line: 'we have discovered someone', set: hall, cam: frame(0, -0.4, { size: 'close', side: 12, push: 0.06 }),
    act(lt, c) { M.mayor.reset().place(0, -0.4, 0.1).setFace(lt < c.w('someone') ? 'say' : 'smug').idle(c.t); if (lt < c.w('someone')) M.mayor.talk(c.t); } });
  shot({ line: 'who was born without the truth chip."', set: home, sfx: [['sparkle', 'without', 0.5], ['thud', 'chip', 1.2]], cam: { pos: [-0.4, 4.6, 3.7], look: [2.8, 3.6, 2], fov: 55, blur: 0.9, push: 0.06 },
    act(lt, c) { H.hero.reset().place(2.8, 2, 0).setFace(lt < c.w('chip') ? 'worried' : 'shock').idle(c.t, 0.3); } });
  shot({ line: 'Then my mom grabbed my arm', set: home, sfx: [['pop', 'grabbed']], cam: { pos: [0.5, 4.4, 12], look: [0.5, 4, 1], fov: 58, blur: 0.25 },
    act(lt, c) { const g = c.w('grabbed'), k = E.out(remap(lt, 0, g + 0.1)); H.mom.reset().place(lerp(-2.5, -0.9, k), 1.5, 0.9).setFace('worried').idle(c.t); if (lt > g) H.mom.pose({ aR: [80, -10], aL: [80, -10] }); H.hero.reset().place(1.8, 1.6, -0.9).setFace(lt < g ? 'worried' : 'shock').idle(c.t); } });
  shot({ line: 'and screamed,', set: home, sfx: [['whoosh', 'screamed', 0.8]], cam: frame(-0.9, 1.5, { size: 'close', side: -10 }),
    act(lt, c) { H.mom.reset().place(-0.9, 1.5, 0.5).pose({ aR: [80, -10] }).setFace(lt < c.w('screamed') ? 'worried' : 'scream'); } });
  shot({ line: '"RUN!', set: home, sfx: [['thud', 0, 1.3], ['pop', 0]], cam: frame(-0.9, 1.5, { size: 'face', side: 6, low: 0.3, push: 0.14, roll: -6 }), flash: lt => Math.max(0, 0.6 - lt * 4),
    act(lt, c) { H.mom.reset().place(-0.9, 1.5, 0.3).setFace('scream'); H.mom.talk(c.t, 2); H.mom.root.position.x += Math.sin(c.t * 60) * 0.05; } });
  shot({ line: 'THEY KNOW WHAT YOU ARE!"', set: home, sfx: [['thud', 'know'], ['thud', 'are', 1.2]], cam: { pos: [1, 4.6, 11], look: [3, 4, -2], fov: 60, blur: 0.2, push: 0.04 },
    act(lt, c) { H.mom.reset().place(-1, 1.5, 0.8).pose('point').setFace('angry').talk(c.t, 1.5); H.mom.root.rotation.y = 0.9; H.hero.reset().place(3, 1.8, -0.6).setFace('shock').idle(c.t); H.bang2.at(lt - c.w('are'), H.hero, 1.4); } });

  // ───────── THE MESSAGE
  shot({ line: 'Suddenly, my phone buzzed.', set: home, sfx: [['tick', 'buzzed'], ['tick', 'buzzed'], ['thud', 'buzzed', 0.7]], cam: frame(3, 1.8, { size: 'close', side: 18 }),
    act(lt, c) { const b = c.w('buzzed'); H.hero.reset().place(3, 1.8, -0.4).setFace(lt < b ? 'shock' : 'worried').idle(c.t); holdPhone(H.hero, c.t, lt > b ? 1 : 0); H.bang.at(lt - b, H.hero, 1); } });
  shot({ line: 'It was a message from the mayor.', set: msg, sfx: [['ding', 'message', 0.6]], cam: { pos: [0, 5.2, 21], look: [0, 5.2, 2], fov: 50, blur: 0.4, push: 0.04 },
    act(lt, c) { msg.page(0); ph.position.x = lt < 0.4 ? Math.sin(c.t * 90) * 0.12 : 0; } });
  shot({ line: 'It said, "Your real parents', set: msg, sfx: [['pop', 'your', 0.5]], cam: { pos: [0, 7.2, 15], look: [0, 6.6, 2], fov: 50, blur: 0.4, push: 0.03 },
    act(lt, c) { msg.page(lt < c.w('your') ? 0 : 1); } });
  shot({ line: 'have been waiting underground', set: msg, sfx: [['pop', 'waiting', 0.5]], cam: { pos: [0, 7.6, 14], look: [0, 6.8, 2], fov: 50, blur: 0.4, push: 0.03 },
    act(lt, c) { msg.page(lt < c.w('waiting') ? 1 : 2); } });
  shot({ line: 'for 16 years."', set: msg, sfx: [['pop', '16', 0.6], ['thud', 'years', 1.1]], cam: { pos: [0, 8, 13], look: [0, 7.2, 2], fov: 50, blur: 0.4, push: 0.05 },
    act(lt, c) { msg.page(lt < c.w('16') ? 2 : 3); } });

  // ───────── BUTTON: three knocks
  shot({ line: 'And then I heard three knocks', set: bed, light: 'night', sfx: [['thud', ['knocks', 0.35], 1.3], ['thud', ['knocks', 0.65], 1.3], ['thud', ['knocks', 0.95], 1.3]], cam: frame(3, 1, { size: 'medium', side: -14 }),
    act(lt, c) { const k = c.w('knocks') + 0.35; B.hero.reset().place(3, 1.2, 0.2).setFace(lt < k ? 'worried' : 'shock').idle(c.t, 0.4); holdPhone(B.hero, c.t); B.hero.armR.rotation.x = -0.6;
      for (let i = 0; i < 3; i++) { const d = lt - k - i * 0.3; if (d > 0 && d < 0.12) B.hero.hip.position.y += 0.15; } if (lt > k) B.bang.at(lt - k, B.hero, 2); } });
  shot({ line: 'coming from beneath my bedroom floor.', set: bed, light: 'night', sfx: [['thud', 'beneath', 1.1], ['thud', 'floor', 1.3], ['thud', ['floor', 0.3], 1.0]], cam: { pos: [3.5, 4.6, 12.5], look: [1.5, 1.6, 3.5], fov: 56, blur: 0.4, push: 0.05 },
    act(lt, c) { const hits = [c.w('beneath'), c.w('floor'), c.w('floor') + 0.3]; for (const h of hits) { const d = lt - h; if (d > 0 && d < 0.18) { hatch.position.y = 0.1 + Math.sin(d / 0.18 * Math.PI) * 0.35; hatch.rotation.x = Math.sin(d / 0.18 * Math.PI) * 0.06; } }
      slit.visible = lt > c.w('floor'); B.hero.reset().place(-1.5, 0.5, 0.6).setFace('shock').idle(c.t, 0.4); B.hero.pose({ aL: [20, 40], aR: [20, 40] }); if (lt > c.w('floor')) B.bang2.at(lt - c.w('floor'), B.hero, 2); } });
});
