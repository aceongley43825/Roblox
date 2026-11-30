// story.js: "In this town, if someone calls your name from outside your house after midnight... NEVER answer."
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import * as THREE from 'three';
import { start, shot, frame, LIGHTS } from './core.js';
import { makeAvatar, FACES } from './avatar.js';
import { SETS, room, TEX, floor, counter, register, sky, lampPost, plant, bookshelf, tree, bush, bed, rug, sofa, tv, windowPane, building, desk } from './sets.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, box, at, grp, sign, glow, mat } from './util.js';

// mimics: wide white eyes with pin pupils. 'stare' = flat mouth, 'creep' = the too-big grin
FACES.stare = ['round', 'none', 'line'];
FACES.creep = ['round', 'none', 'grin'];
// night looks: still bright enough for the toy style, but cold and blue
LIGHTS.dim = { amb: 0.85, hemi: 0.6, sun: 0.9, dir: [-6, 18, 12], sunColor: '#d4dcff', bg: '#141a2c', exposure: 0.98 };
LIGHTS.night = { amb: 0.7, hemi: 0.5, sun: 0.85, dir: [-6, 16, 8], sunColor: '#9fb4ff', bg: '#0c1226', exposure: 0.98 };
LIGHTS.dark = { amb: 0.5, hemi: 0.35, sun: 0.65, dir: [6, 14, 10], sunColor: '#8fa2e8', bg: '#070a14', exposure: 0.95 };

start(() => {
  // ── sets
  // yard: house at the back, driveway toward camera, woods all around
  const yard = { group: grp(sky('#05091c', '#1d2a55'), at(floor(220, 140, TEX.grass('#2f6b3a'), 6), 0, -0.02, -30), at(floor(7, 34, TEX.concrete('#7d7f88'), 5), 7, 0.01, 4)), light: 'night' };
  const house = building(24, 13, 10, '#c9cfe0', { windows: [3, 2], doorColor: '#6b4a2e' });
  yard.group.add(at(house, 0, 0, -16), at(box(1, 1, 0.4, glow('#ffd88a', 1.6)), -2.8, 7.4, -10.8), at(box(26, 4.5, 0.6, '#3b3f4f'), 0, 15.5, -16));
  for (let i = 0; i < 26; i++) { const x = -60 + i * 4.8 + Math.sin(i * 7.1) * 1.5, z = -26 - Math.abs(Math.sin(i * 3.3)) * 14; yard.group.add(at(tree(10 + (i % 4) * 2.2, i % 2 ? '#163a22' : '#1d4a2a'), x, 0, z)); }
  for (let i = 0; i < 10; i++) { const s = i < 5 ? -1 : 1, k = i % 5; yard.group.add(at(tree(11 + (k % 3) * 2, '#1a4326'), s * (22 + k * 5 + (k % 2) * 2), 0, -8 + k * 6)); }
  yard.group.add(at(bush('#1f4d2a'), -9, 0, -9.5), at(bush('#1f4d2a'), 15, 0, -9.5), at(lampPost(9), 13, 0, 9));
  // glowing eyes deep in the trees
  const eyes = grp(at(box(0.5, 0.28, 0.1, glow('#fff6d0', 2.2)), -0.55, 0, 0), at(box(0.5, 0.28, 0.1, glow('#fff6d0', 2.2)), 0.55, 0, 0)); yard.group.add(at(eyes, 18, 6.2, -24));
  yard.reset = () => { eyes.visible = false; eyes.position.set(18, 6.2, -24); };

  // living room at night: sofa, tv glow, window, front door, wall clock
  const living = SETS.livingRoom({ wall: '#9aa3c2', sofa: '#5a6fae' }); living.light = 'dim';
  const fDoor = grp(at(box(4.3, 8.3, 0.3, '#e8e2d6'), 0, 4.15, 0), at(box(3.7, 7.8, 0.2, '#6b4a2e'), 0, 3.9, 0.12), at(box(0.3, 0.3, 0.3, '#d8c070', 0.1), -1.4, 3.8, 0.3));
  const clockA = sign('11:59', 2.6, 1.2, { bg: '#121216', fg: '#ff3b30', border: '#444' }), clockB = sign('12:00', 2.6, 1.2, { bg: '#121216', fg: '#ff3b30', border: '#444' });
  living.group.add(at(fDoor, 14, 0, -5.9), at(clockA, -12, 9.5, -5.84), at(clockB, -12, 9.5, -5.84));
  living.reset = () => { clockA.visible = true; clockB.visible = false; fDoor.position.x = 14; };

  // work: the late shift at a diner
  const work = { group: room({ floorTex: TEX.checker('#ffffff', '#f2c6c6'), tile: 4, wallColor: '#fff3d8', trim: '#e84b4b', trimY: 4.4, w: 34, d: 24, lights: 2 }), light: 'indoor' };
  work.group.add(at(counter(14, '#ffffff', '#e84b4b'), 0, 0, -2.6), at(register(), 4, 3.3, -2.6), at(sign('NIGHT SHIFT', 8, 1.7, { bg: '#e84b4b', fg: '#fff' }), -5, 9.6, -5.85),
    at(sign('3:12 AM', 3.6, 1.3, { bg: '#ffffff', fg: '#222', border: '#e84b4b' }), 8, 9.6, -5.85), at(windowPane(5, 4, '#1b2650'), 13, 6.4, -5.85), at(plant(), -14, 0, -4.6));

  // bedroom at night: bed, closet (light strip under its door), bedroom door
  const bedroom = { group: room({ floorTex: TEX.wood('#a9773f'), tile: 6, wallColor: '#7f8fbf', trim: '#ffffff', trimY: 0.6, w: 30, d: 22, lights: 1 }), light: 'dark' };
  const closet = grp(at(box(4.6, 8.6, 0.3, '#e8e2d6'), 0, 4.3, 0), at(box(0.3, 0.3, 0.3, '#d8c070', 0.1), 1.3, 3.8, 0.34));
  const cDoor = at(box(3.8, 7.7, 0.22, '#d9d2c2'), 0, 0.3 + 7.7 / 2, 0.16); closet.add(cDoor);
  const strip = at(box(3.7, 0.3, 0.05, glow('#ffe9b0', 2.0)), 0, 0.15, 0.2); closet.add(strip);
  const shadowA = grp(at(box(0.55, 0.32, 0.03, '#000'), -0.7, 0.15, 0.24), at(box(0.55, 0.32, 0.03, '#000'), 0.1, 0.15, 0.24)); closet.add(shadowA);
  const bDoor = grp(at(box(4.3, 8.3, 0.3, '#e8e2d6'), 0, 4.15, 0), at(box(3.7, 7.8, 0.2, '#6b4a2e'), 0, 3.9, 0.12), at(box(0.3, 0.3, 0.3, '#d8c070', 0.1), -1.4, 3.8, 0.3));
  bedroom.group.add(at(bed('#3c5aa8'), -9, 0, -1.2), at(rug(8, 5, '#6b5aa8'), 1, 0, 3), at(closet, 3, 0, -5.9), at(bDoor, 11, 0, -5.9),
    at(sign('GAME\nNIGHT', 3, 3.6, { bg: '#ffcf3f', fg: '#3a2a00' }), -3, 8.6, -5.85), at(box(0.7, 0.9, 0.7, glow('#ffd88a', 1.1)), -12.5, 3.2, -4.6), at(box(1.2, 3, 1.2, '#b9783f'), -12.5, 1.5, -4.6));
  bedroom.reset = () => { cDoor.position.x = 0; shadowA.visible = false; };

  // ── cast: identical options in every set
  const OPT = {
    me: { seed: 1, skin: 'light', hair: 'messy', hairColor: '#4a2c18', top: 'hoodie', topColor: '#e8632b', bottom: 'joggers', bottomColor: '#2a2f3d' },
    mom: { seed: 2, skin: 'fair', hair: 'ponytail', hairColor: '#7a4a2e', top: 'tee', topColor: '#2bb3a3', sleeves: 'short', bottom: 'slacks', bottomColor: '#2bb3a3', shoe: '#f2f2f2', sole: '#d9d9d9' },
    dad: { seed: 4, skin: 'fair', hair: 'buzz', hairColor: '#3a2416', top: 'shirt', topColor: '#4f79a7', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a3f4b', shoe: '#2a2a30', sole: '#111' },
    bro: { seed: 6, skin: 'light', hair: 'spiky', hairColor: '#4a2c18', top: 'stripes', topColor: '#f4f4f4', bottom: 'jeans', bottomColor: '#274b8f', height: 0.78 },
    thing: { seed: 9, skin: '#14141b', hair: 'bald', top: 'plain', topColor: '#14141b', sleeves: 'long', bottom: 'plain', bottomColor: '#14141b', shoe: '#0a0a0e', sole: '#000', height: 1.2 },
  };
  const phone = () => { const p = grp(at(box(0.5, 0.9, 0.12, '#1d1f26', 0.05), 0, 0, 0), at(box(0.42, 0.74, 0.02, glow('#9fd8ff', 1.3)), 0, 0, 0.07)); p.position.set(0, -0.15, 0.55); return p; };
  const cast = set => {
    const c = {}; for (const [k, o] of Object.entries(OPT)) { c[k] = makeAvatar(o); set.group.add(c[k].root); }
    c.fakeMom = makeAvatar(OPT.mom); c.fakeDad = makeAvatar(OPT.dad); c.fakeBro = makeAvatar(OPT.bro); c.copy = makeAvatar(OPT.me);
    for (const k of ['fakeMom', 'fakeDad', 'fakeBro', 'copy']) set.group.add(c[k].root);
    c.mePhone = phone(); c.me.handR.add(c.mePhone); c.momPhone = phone(); c.mom.handR.add(c.momPhone);
    return { ...c, sp: makeSparkles(set.group), puff: makePuff(set.group), bang: makeEmote(set.group, '!'), q: makeEmote(set.group, '?', '#2f7de1') };
  };
  const Y = cast(yard), L = cast(living), W = cast(work), R = cast(bedroom);
  const glitch = (av, t, amt = 1) => { const f = Math.floor(t * 14); av.setFace(['creep', 'stare', 'scream', 'blank', 'creep', 'shock'][f % 6]); av.root.position.x += Math.sin(t * 97) * 0.18 * amt; av.head.rotation.z += Math.sin(t * 71) * 0.25 * amt; };
  const phoneOff = set => { set.mePhone.visible = false; set.momPhone.visible = false; };
  for (const s of [yard, living, work, bedroom]) { const r0 = s.reset; s.reset = () => { if (r0) r0(); for (const C of [Y, L, W, R]) phoneOff(C); }; }

  // ───────── HOOK: the rule
  shot({ line: 'In this town,', set: yard, sfx: [['whoosh', 0]], cam: { pos: [4, 9, 34], look: [0, 6, -10], fov: 58, blur: 0.05, push: 0.03 } });
  shot({ line: 'if someone calls your name', set: yard, cam: { pos: [6, 4.5, 16], look: [18, 6, -24], fov: 50, blur: 0.15, push: 0.05 },
    act(lt, c) { eyes.visible = lt > c.w('calls'); } });
  shot({ line: 'from outside your house', set: yard, cam: { pos: [-6, 4.5, 12], look: [-2, 7, -11], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { Y.thing.reset().place(-7, -8.5, 0.3).setFace('stare').idle(c.t, 0.2); } });
  shot({ line: 'after midnight...', set: living, sfx: [['tick', 'after'], ['thud', 'midnight', 1.2]], cam: { pos: [-11.5, 9.4, -1.2], look: [-12, 9.5, -5.84], fov: 56, blur: 0.4, push: 0.06 },
    act(lt, c) { if (lt >= c.w('midnight')) { clockA.visible = false; clockB.visible = true; } } });
  shot({ line: 'NEVER answer.', set: living, sfx: [['sting', 'never']], cam: frame(2, 3, { size: 'face', side: 8, push: 0.06 }),
    act(lt, c) { L.me.reset().place(2, 3, -0.1).setFace(lt < c.w('never') ? 'worried' : 'serious').idle(c.t, 0.4); if (lt > c.w('answer')) L.me.pose({ aR: [150, -52] }, remap(lt, c.w('answer'), c.w('answer') + 0.2)); } });
  shot({ line: 'Because something in the woods', set: yard, cam: { pos: [9, 5, 12], look: [18, 6.2, -24], fov: 30, blur: 0.1, push: 0.12 },
    act(lt, c) { eyes.visible = true; eyes.position.x = 18 + Math.sin(c.t * 0.8) * 0.3; } });
  shot({ line: 'has learned how to sound like us.', set: yard, sfx: [['glitch', 'sound', 0.7]], cam: frame(-22, -20, { size: 'medium', side: 10, h: 1.2, blur: 0.4 }),
    act(lt, c) { Y.thing.reset().place(-22, -20, 0.1).setFace(lt < c.w('sound') ? 'stare' : 'creep').idle(c.t, 0.25); if (lt > c.w('sound')) Y.thing.head.rotation.z = Math.sin(c.t * 9) * 0.12; } });

  // ───────── HOME ALONE
  shot({ line: 'Last night, I was home alone', set: living, sfx: [['whoosh', 0, 0.6]], cam: { pos: [3, 6, 15], look: [-3, 3.4, -2], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { L.me.reset().place(-4, -2.6, 0).sit(1.3).setFace('neutral').idle(c.t); clockA.visible = false; clockB.visible = true; } });
  shot({ line: 'when I heard my mom calling me from outside.', set: living, sfx: [['pop', 'mom', 0.7]], cam: frame(-4, -2.6, { size: 'close', y: -0.7, side: -14 }),
    act(lt, c) { L.me.reset().place(-4, -2.6, 0).sit(1.3).setFace(lt < c.w('mom') ? 'neutral' : 'shock').idle(c.t); if (lt > c.w('mom')) { L.me.head.rotation.y = -0.7 * remap(lt, c.w('mom'), c.w('mom') + 0.15); L.q.at(lt - c.w('mom'), L.me, 1.6); } } });
  shot({ line: 'She said,', set: yard, cam: frame(7, 1, { size: 'full', side: -25, push: 0.04 }),
    act(lt, c) { Y.fakeMom.reset().place(7, 1, 0).setFace('stare'); } });
  shot({ line: 'Come outside. I need your help.', set: yard, cam: frame(7, 1, { size: 'close', side: -8, push: 0.05 }),
    act(lt, c) { Y.fakeMom.reset().place(7, 1, 0).pose('open', 0.5).setFace('say').talk(c.t, 0.5); if (lt > c.w('help') + 0.3) Y.fakeMom.setFace('creep'); } });
  shot({ line: 'But my mom was supposed to be working until morning.', set: work, cam: frame(-1, -4.6, { size: 'medium', side: 10, push: 0.03 }),
    act(lt, c) { W.mom.reset().place(-1, -4.6, 0).pose('carry', 0.6).setFace('smile').idle(c.t); W.mom.head.rotation.x = 0.25; } });

  // ───────── THE WINDOW
  shot({ line: 'I looked through the window.', set: living, cam: { pos: [6, 5.5, 4], look: [6, 6.6, -5.85], fov: 58, blur: 0.4, push: 0.05 },
    act(lt, c) { L.me.reset().place(6, -2.6, Math.PI).setFace('worried').idle(c.t); } });
  shot({ line: 'And there she was.', set: yard, sfx: [['thud', 'there']], cam: { pos: [-3, 9.5, -9.5], look: [7, 2.4, 8], fov: 56, blur: 0.2, push: 0.04 },
    act(lt, c) { Y.fakeMom.reset().place(7, 8, Math.PI * 0.95).setFace('stare'); } });
  shot({ line: 'Standing in the driveway.', set: yard, cam: frame(7, 8, { size: 'full', side: 180, push: 0.04, facing: 0 }),
    act(lt, c) { Y.fakeMom.reset().place(7, 8, Math.PI).setFace('stare'); } });
  shot({ line: 'I grabbed my phone and called her.', set: living, sfx: [['tick', 'phone'], ['tick', 'called']], cam: frame(6, -1.5, { size: 'close', side: 22 }),
    act(lt, c) { L.me.reset().place(6, -1.5, 0.3).setFace('worried').idle(c.t); L.mePhone.visible = lt > c.w('grabbed'); if (lt > c.w('called')) L.me.pose({ aR: [78, -22] }, remap(lt, c.w('called'), c.w('called') + 0.2)); else L.me.pose({ aR: [70, 0] }, remap(lt, c.w('grabbed'), c.w('grabbed') + 0.15)); } });
  shot({ line: 'She answered immediately.', set: work, sfx: [['pop', 'answered', 0.6]], cam: frame(-1, -1, { size: 'close', side: 12 }),
    act(lt, c) { W.mom.reset().place(-1, -1, 0).setFace('smile').idle(c.t); W.momPhone.visible = true; W.mom.pose({ aR: [78, -22] }, remap(lt, 0, 0.2)); } });
  shot({ line: 'I whispered, Mom, are you outside?', set: living, cam: frame(6, -1.5, { size: 'face', side: -12, push: 0.06 }),
    act(lt, c) { L.me.reset().place(6, -1.5, 0.15).pose({ aR: [78, -22] }).setFace(lt < c.w('mom') ? 'worried' : 'say').idle(c.t, 0.4); L.mePhone.visible = true; if (lt > c.w('mom')) L.me.talk(c.t, 0.4); } });
  shot({ line: 'She went silent.', set: work, cam: frame(-1, -1, { size: 'face', side: 10, push: 0.07 }),
    act(lt, c) { W.mom.reset().place(-1, -1, 0).pose({ aR: [78, -22] }).setFace(lt < c.w('silent') ? 'neutral' : 'blank'); W.momPhone.visible = true; } });
  shot({ line: 'Then she said...', set: work, cam: frame(-1, -1, { size: 'close', side: -16 }),
    act(lt, c) { W.mom.reset().place(-1, -1, -0.1).pose({ aR: [78, -22] }).setFace('worried').idle(c.t, 0.3); W.momPhone.visible = true; } });
  shot({ line: "Whatever you do, don't look at it.", set: work, sfx: [['sting', 'look', 0.8]], cam: frame(-1, -1, { size: 'face', side: 6, low: 0.3, push: 0.08 }),
    act(lt, c) { W.mom.reset().place(-1, -1, 0).pose({ aR: [78, -22] }).setFace(lt < c.w('look') ? 'say' : 'shock').talk(c.t, 0.6); W.momPhone.visible = true; } });

  // ───────── THE THING
  shot({ line: "Suddenly, the thing outside started screaming in my mom's voice.", set: yard, sfx: [['whoosh', 'suddenly'], ['scream', 'screaming'], ['glitch', 'voice', 0.6]], cam: frame(7, 8, { size: 'close', side: 180, push: 0.06 }),
    act(lt, c) { Y.fakeMom.reset().place(7, 8, Math.PI).setFace('stare'); if (lt > c.w('screaming')) { Y.fakeMom.setFace('scream').pose({ aL: [20, 70], aR: [20, 70] }); Y.fakeMom.head.rotation.z = Math.sin(c.t * 40) * 0.1; } if (lt > c.w('voice')) glitch(Y.fakeMom, c.t, 0.6); } });
  shot({ line: 'Then it started sounding like my dad.', set: yard, sfx: [['glitch', 'sounding'], ['pop', 'dad']], cam: frame(7, 8, { size: 'medium', side: 180, push: 0.05 }),
    act(lt, c) { const sw = c.w('dad'); if (lt < sw && Math.floor(c.t * 16) % 3) { Y.fakeMom.reset().place(7, 8, Math.PI); glitch(Y.fakeMom, c.t); }
      else if (lt >= sw) { Y.fakeDad.reset().place(7, 8, Math.PI).setFace(lt < sw + 0.4 ? 'scream' : 'creep').idle(c.t, 0.3); if (lt < sw + 0.3) glitch(Y.fakeDad, c.t, 0.6); } Y.sp.at(lt - sw, [7, 0, 8]); } });
  shot({ line: 'Then my little brother.', set: yard, sfx: [['glitch', 'little'], ['pop', 'brother']], cam: frame(7, 8, { size: 'close', h: 0.78, side: 180, low: 0.35, push: 0.05 }),
    act(lt, c) { const sw = c.w('brother'); if (lt < sw) { Y.fakeDad.reset().place(7, 8, Math.PI); glitch(Y.fakeDad, c.t); if (Math.floor(c.t * 18) % 3 === 0) Y.fakeDad.root.visible = false; }
      else { Y.fakeBro.reset().place(7, 8, Math.PI).setFace('creep').idle(c.t, 0.2); Y.fakeBro.head.rotation.z = 0.35 * remap(lt, sw, sw + 0.5); } Y.puff.at(lt - sw, [7, 0, 8]); } });

  // ───────── UPSTAIRS
  shot({ line: 'I ran upstairs', set: bedroom, sfx: [['whoosh', 0]], cam: { pos: [14, 4.5, 12], look: [9, 3.6, -1], fov: 60, blur: 0.2, push: 0, to: { pos: [8, 4.5, 12], look: [5, 3.6, -1] }, ease: 'lin' },
    act(lt, c) { R.me.reset().place(11 - lt * 6, -3 + lt * 4, -Math.PI * 0.7).run(c.t).setFace('shock'); } });
  shot({ line: 'and locked my bedroom door.', set: bedroom, sfx: [['thud', 'locked', 1.2], ['tick', 'door']], cam: { pos: [5.5, 4.6, 3], look: [10.5, 4, -4.5], fov: 56, blur: 0.3, push: 0.05 },
    act(lt, c) { R.me.reset().place(11, -3.4, Math.PI).pose('reach', remap(lt, 0, c.w('locked'))).setFace('worried'); } });
  shot({ line: 'But then I heard something.', set: bedroom, cam: frame(10.5, -3, { size: 'close', side: -18 }),
    act(lt, c) { R.me.reset().place(10.5, -3, 0).pose('slump', 0.5).setFace(lt < c.w('heard') ? 'worried' : 'shock').idle(c.t, 0.4); if (lt > c.w('heard')) R.bang.at(lt - c.w('heard'), R.me, 1.4); } });
  shot({ line: 'Three knocks.', set: bedroom, sfx: [['knock', 'three'], ['knock', ['three', 0.32]], ['knock', ['three', 0.64]]], cam: { pos: [3, 4.5, 6], look: [3, 4.2, -5.9], fov: 56, blur: 0.3, push: 0.04 },
    act(lt, c) { const t0 = c.w('three'); for (let i = 0; i < 3; i++) { const d = lt - t0 - i * 0.32; if (d > 0 && d < 0.12) cDoor.position.x = Math.sin(d * 120) * 0.05; } } });
  shot({ line: 'From INSIDE my closet.', set: bedroom, sfx: [['sting', 'inside']], cam: { pos: [1.5, 3.4, 2.5], look: [3, 2.2, -5.9], fov: 54, blur: 0.3, push: 0.07 } });
  shot({ line: 'I slowly turned around.', set: bedroom, cam: frame(9, -1, { size: 'close', side: -50 }),
    act(lt, c) { const k = E.inOut(remap(lt, 0, c.d * 0.9)); R.me.reset().place(9, -1, lerp(0.5, -0.7, k)).setFace('worried').idle(c.t, 0.3); } });
  shot({ line: 'And heard my own voice whisper...', set: bedroom, sfx: [['glitch', 'voice', 0.4]], cam: frame(9, -1, { size: 'face', side: -40, facing: -1.15, push: 0.07 }),
    act(lt, c) { R.me.reset().place(9, -1, -1.15).setFace(lt < c.w('own') ? 'worried' : 'shock'); } });
  shot({ line: "Open the door. It's me.", set: bedroom, cam: { pos: [3, 1.6, 0.5], look: [3, 0.6, -5.9], fov: 52, blur: 0.35, push: 0.08 },
    act(lt, c) { strip.scale.y = 1 + Math.sin(c.t * 30) * 0.1; } });

  // ───────── THE TWIST
  shot({ line: 'I looked under the closet door.', set: bedroom, cam: { pos: [9.5, 3.4, 3.5], look: [3.5, 1.4, -3.6], fov: 56, blur: 0.25, push: 0.04 },
    act(lt, c) { R.me.reset().place(3, -2.4, Math.PI, -1.4).pose('slump').setFace('worried'); R.me.hip.rotation.x = 0.5 * remap(lt, 0, 0.6); } });
  shot({ line: 'There were two shadows.', set: bedroom, sfx: [['sting', 'two', 0.8]], cam: { pos: [3, 0.45, -3.2], look: [3, 0.2, -5.9], fov: 44, blur: 0.2, push: 0.05 },
    act(lt, c) { shadowA.visible = true; } });
  shot({ line: 'One standing outside.', set: bedroom, cam: { pos: [2.6, 0.5, -3.6], look: [2.6, 0.18, -5.9], fov: 40, blur: 0.25, push: 0.06 },
    act(lt, c) { shadowA.visible = true; shadowA.position.x = Math.sin(c.t * 1.4) * 0.06; } });
  shot({ line: 'And one standing inside with me.', set: bedroom, sfx: [['thud', 'inside', 1.3], ['scream', 'me', 0.7]],
    cam: (lt, s) => { const tw = 0.45 * s.d; const k = E.inOut(remap(lt, tw, tw + 0.7)); return { pos: [lerp(9, 9.5, k), lerp(0.6, 4.8, k), lerp(1.5, 4.8, k)], look: [lerp(6.6, 5.6, k), lerp(0.3, 4.3, k), lerp(-2.8, -2.8, k)], fov: 54, blur: 0.3, push: 0 }; },
    act(lt, c) { R.me.reset().place(3, -2.4, Math.PI, -1.4).pose('slump').setFace('shock'); R.me.hip.rotation.x = 0.5; shadowA.visible = true;
      R.copy.reset().place(6.6, -2.8, 0.3).setFace(lt < c.w('me') ? 'stare' : 'creep'); R.copy.head.rotation.x = 0.25; if (lt > c.w('me')) R.copy.head.rotation.z = Math.sin(c.t * 8) * 0.05; } });
});
