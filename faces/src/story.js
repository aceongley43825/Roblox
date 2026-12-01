// story.js: "In this town, there's a monster that steals people's faces."
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import * as THREE from 'three';
import { start, shot, frame, LIGHTS } from './core.js';
import { makeAvatar, FACES } from './avatar.js';
import { SETS, room, TEX, door, sky, bed as bedFrame, rug, windowPane, sofa, plant, tv } from './sets.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, box, at, grp, sign, glow, PRE } from './util.js';

// copies: wide white eyes with pin pupils. 'stare' = flat mouth, 'creep' = the too-big grin
FACES.stare = ['round', 'none', 'line'];
FACES.creep = ['round', 'none', 'grin'];
LIGHTS.dim = { amb: 0.95, hemi: 0.7, sun: 0.95, dir: [-6, 18, 12], sunColor: '#dfe4ff', bg: '#1b2236', exposure: 1.0 };
LIGHTS.night = { amb: 0.8, hemi: 0.6, sun: 0.9, dir: [-6, 16, 8], sunColor: '#a9bcff', bg: '#16203a', exposure: 1.0 };

const PALE = new THREE.Color('#e9eef0');
// every avatar can lose its face (blank skin, optional red eyes) and fade to pale. PRE restores it each frame.
function voidable(av) {
  const eyes = grp(...[-1, 1].map(s => { const e = box(0.17, 0.1, 0.05, glow('#ff2a2a', 2.2)); e.position.set(s * 0.29, 0.74, 0.565); e.rotation.y = s * 0.5; return e; }));
  av.head.add(eyes); av.voidEyes = eyes; av.faceMesh = av.head.children[2]; av.skinM = av.head.children[0].material; av.skin0 = av.skinM.color.clone();
  PRE.push(() => { eyes.visible = false; av.faceMesh.visible = true; av.skinM.color.copy(av.skin0); });
  return av;
}
const faceless = (av, on = true, red = true) => { av.faceMesh.visible = !on; av.voidEyes.visible = on && red; return av; };
const pale = (av, k) => { av.skinM.color.copy(av.skin0).lerp(PALE, k); return av; };

start(() => {
  // ── sets
  const town = SETS.street({ shops: [['BAKERY', '#f8c5c7', '#e84b6a'], ['TOYS', '#bfe3ff', '#2f7de1'], ['DINER', '#fff0b8', '#e8632b'], ['BOOKS', '#d6f2c4', '#2e9e59'], ['PETS', '#e4d0ff', '#7b3fc4']] });
  town.light = 'night'; town.group.remove(town.group.children[0]); town.group.add(sky('#0a1434', '#33447e'));
  const clockA = sign('2:59', 3.4, 1.5, { bg: '#121216', fg: '#ff3b30', border: '#444' }), clockB = sign('3:00', 3.4, 1.5, { bg: '#121216', fg: '#ff3b30', border: '#444' });
  town.group.add(at(box(0.35, 9.4, 0.35, '#17181c'), -6, 4.7, 1.5), at(box(3.8, 1.9, 0.4, '#17181c'), -6, 10.1, 1.5), at(clockA, -6, 10.1, 1.72), at(clockB, -6, 10.1, 1.72));
  town.reset = () => { clockA.visible = true; clockB.visible = false; };

  const day = SETS.street({ shops: [['BAKERY', '#f8c5c7', '#e84b6a'], ['TOYS', '#bfe3ff', '#2f7de1'], ['DINER', '#fff0b8', '#e8632b'], ['BOOKS', '#d6f2c4', '#2e9e59'], ['PETS', '#e4d0ff', '#7b3fc4']] });

  // bedroom: bed, open door to a dark hallway, free-standing mirror (a shallow alcove the reflection stands in)
  const bedroom = { group: room({ floorTex: TEX.wood('#d8a25c'), tile: 6, wallColor: '#cfe0ff', trim: '#ffffff', trimY: 0.6, w: 32, d: 22, lights: 1 }), light: 'warm' };
  const bDoor = door('', '#b9783f'); bDoor.children[1].visible = bDoor.children[2].visible = bDoor.children[3].visible = false; bDoor.add(at(box(3.7, 7.8, 0.1, '#2b2433'), 0, 3.9, 0.08));
  const gold = '#d9a93e', inner = '#34405e';
  const mirror = grp(at(box(5.4, 0.5, 0.6, gold, 0.1), 0, 9.25, 0), at(box(0.5, 9.5, 0.6, gold, 0.1), -2.45, 4.75, 0), at(box(0.5, 9.5, 0.6, gold, 0.1), 2.45, 4.75, 0), at(box(5.4, 0.12, 0.6, gold), 0, 0.06, 0),
    at(box(7, 9.6, 0.2, inner), 0, 4.8, -4.3), at(box(7, 0.04, 4.3, '#5a6a8a'), 0, 0.02, -2.15));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 9), new THREE.MeshBasicMaterial({ color: '#cfeaff', transparent: true, opacity: 0.14, depthWrite: false })); glass.position.set(0, 4.6, 0.05); mirror.add(glass);
  bedroom.group.add(at(bedFrame('#2f7de1'), -9, 0, -1.2), at(rug(8, 5, '#ffd0df'), 2, 0, 3), at(bDoor, 1, 0, -5.9), at(mirror, 10, 0, -1.2), at(windowPane(5, 5), -9, 7.6, -5.85),
    at(sign('GAME\nON', 3, 3.6, { bg: '#ffcf3f', fg: '#3a2a00' }), -3.6, 8.4, -5.85));
  const MZ = -1.2; // mirror glass plane z

  // living room: stairs on the right, front door on the left
  const living = { group: room({ floorTex: TEX.wood('#c98f52'), tile: 6, wallColor: '#f6e4c8', trim: '#ffffff', trimY: 0.6, w: 34, d: 24, lights: 1 }), light: 'warm' };
  const fDoor = door('', '#2f7de1'), outside = at(box(3.7, 7.8, 0.1, glow('#7cc8ff', 1.1)), 0, 3.9, 0.22); fDoor.add(outside);
  for (let i = 0; i < 9; i++) living.group.add(at(box(4, (i + 1) * 0.8, 1.2, i % 2 ? '#b9783f' : '#c98a4b'), 13.5, (i + 1) * 0.4, 4.4 - i * 1.2));
  living.group.add(at(fDoor, -9, 0, -5.9), at(sofa('#e8734f'), 5, 0, -3.6), at(rug(10, 6, '#9fd3c7'), 1, 0, 1.5), at(plant(), -14, 0, -4.6), at(windowPane(5, 4.5), 4, 7.6, -5.85),
    at(sign(['HOME', 'SWEET', 'HOME'], 3, 3, { bg: '#fff', fg: '#e8632b', border: '#b9783f' }), -2.5, 8.6, -5.85));
  living.reset = () => { fDoor.position.set(-9, 0, -5.9); fDoor.children[1].visible = fDoor.children[2].visible = fDoor.children[3].visible = true; outside.visible = false; };
  const openDoor = () => { fDoor.children[1].visible = fDoor.children[2].visible = fDoor.children[3].visible = false; outside.visible = true; };

  // ── cast: identical options in every set
  const OPT = {
    me: { seed: 1, skin: 'light', hair: 'short', hairColor: '#4a2c18', top: 'hoodie', topColor: '#2f7de1', bottom: 'jeans', bottomColor: '#3a4a6b' },
    mom: { seed: 2, skin: 'fair', hair: 'long', hairColor: '#7a4a2e', top: 'cardigan', topColor: '#f4f1ea', inner: '#2e9e59', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a4a6b', shoe: '#2a2a30', sole: '#111' },
    lady: { seed: 5, skin: 'deep', hair: 'bob', hairColor: '#17110f', top: 'sweater', topColor: '#e84b6a', sleeves: 'long', bottom: 'skirt', bottomColor: '#22262b' },
    kid: { seed: 6, skin: 'tan', hair: 'spiky', hairColor: '#e8632b', top: 'stripes', topColor: '#f4f4f4', bottom: 'jeans', bottomColor: '#274b8f', height: 0.8 },
    nate: { seed: 4, skin: 'tan', hair: 'buzz', hairColor: '#2a1a10', top: 'vest', topColor: '#f2b01e', sleeves: 'long', bottom: 'cargo', bottomColor: '#5b5f44', shoe: '#6b4a2a' },
    monster: { seed: 7, skin: '#2b2a33', hair: 'buzz', hairColor: '#0d0d10', top: 'plain', topColor: '#141418', sleeves: 'long', bottom: 'slacks', bottomColor: '#0f0f13', shoe: '#0b0b0d', sole: '#050506', height: 1.3 },
  };
  const cast = set => {
    const c = {}; for (const [k, o] of Object.entries(OPT)) { c[k] = voidable(makeAvatar(o)); set.group.add(c[k].root); }
    c.copy = voidable(makeAvatar(OPT.me)); set.group.add(c.copy.root);       // the reflection / the one at the door
    return { ...c, sp: makeSparkles(set.group), puff: makePuff(set.group), bang: makeEmote(set.group, '!'), q: makeEmote(set.group, '?', '#2f7de1') };
  };
  const T = cast(town), Y = cast(day), B = cast(bedroom), L = cast(living);
  const glitch = (av, t, amt = 1) => { const f = Math.floor(t * 14); av.setFace(['creep', 'stare', 'scream', 'blank', 'creep', 'shock'][f % 6]); av.root.position.x += Math.sin(t * 97) * 0.18 * amt; av.head.rotation.z += Math.sin(t * 71) * 0.25 * amt; };
  const monster = (av, x, z, ry, t) => faceless(av.reset().place(x, z, ry).idle(t, 0.4).setFace('blank'));
  const P = 0.85; // how pale I stay once it has started

  // ───────── HOOK
  shot({ line: 'In this town,', set: town, sfx: [['whoosh', 0]], cam: { pos: [2, 4.4, 24], look: [0, 6.4, 0], fov: 60, blur: 0.1, push: 0.02 },
    act(lt, c) { T.nate.reset().place(-3 + lt * 4.5, 3.5, Math.PI / 2).walk(c.t).setFace('smile'); T.lady.reset().place(8, 1, -0.5).setFace('smile').idle(c.t); } });
  shot({ line: "there's a monster that steals people's faces.", set: town, sfx: [['thud', 'monster', 1.2], ['sparkle', 'faces'], ['pop', 'faces', 0.6]], cam: frame(2, 2.6, { size: 'full', side: 12, low: 0.3, push: 0.05 }),
    act(lt, c) { const tf = c.w('faces'); monster(T.monster, 2.6, 0.4, -0.2, c.t); T.monster.pose('reach', remap(lt, c.w('steals'), tf));
      T.nate.reset().place(1.4, 3.4, 0.25).setFace(lt < c.w('monster') ? 'smile' : 'shock').idle(c.t);
      if (lt > tf) { faceless(T.nate, true, false); faceless(T.monster, false); T.monster.setFace('creep'); T.sp.at(lt - tf, [1.4, 0, 3.4]); } } });
  shot({ line: 'And yesterday, it stole mine.', set: bedroom, sfx: [['pop', 'mine'], ['thud', 'mine', 0.8]], cam: frame(3, 3, { size: 'face', side: 8, push: 0.06 }),
    act(lt, c) { B.me.reset().place(3, 3, 0).setFace(lt < c.w('stole') ? 'worried' : 'shock').idle(c.t); if (lt > c.w('mine')) faceless(B.me, true, Math.floor(c.t * 10) % 2 === 0); } });
  shot({ line: 'Every night at exactly 3 AM,', set: town, sfx: [['tick', 'every'], ['tick', 'night'], ['tick', 'exactly'], ['thud', '3', 1.2]], cam: { pos: [-4.4, 7.4, 8.5], look: [-6, 9.6, 1.5], fov: 58, blur: 0.5, push: 0.06 },
    act(lt, c) { if (lt >= c.w('3')) { clockA.visible = false; clockB.visible = true; } } });
  shot({ line: 'someone in town disappears.', set: town, sfx: [['whoosh', 'disappears'], ['pop', 'disappears', 0.8]], cam: frame(4, 3, { size: 'full', side: -10, push: 0.03 }),
    act(lt, c) { clockA.visible = false; clockB.visible = true; const td = c.w('disappears');
      monster(T.monster, 7.5, -1.5, -0.6, c.t); T.lady.reset().place(1.5 + lt * 1.6, 3, Math.PI / 2).walk(c.t).setFace('worried');
      if (lt > td) { const k = E.in(remap(lt, td, td + 0.25)); if (k >= 1) T.lady.root.visible = false; else T.lady.size(1 - k * 0.999); T.puff.at(lt - td - 0.1, T.lady.root.position.toArray()); } } });

  // ───────── THE NEXT MORNING
  shot({ line: 'But the next morning,', set: day, sfx: [['whoosh', 0, 0.7], ['ding', 'morning', 0.5]], cam: { pos: [-3, 9, 26], look: [0, 6, 0], fov: 60, blur: 0.1, push: 0.03 },
    act(lt, c) { Y.nate.reset().place(-6 + lt * 3, 4, Math.PI / 2).walk(c.t).setFace('grin'); Y.kid.reset().place(6, 2, -0.4).idle(c.t).setFace('smile'); } });
  shot({ line: 'they always come back.', set: day, sfx: [['pop', 'back', 0.7]], cam: frame(0, 3, { size: 'full', side: 8 }),
    act(lt, c) { Y.lady.reset().place(-5 + lt * 3.2, 3, Math.PI / 2).walk(c.t).setFace('smile'); Y.kid.reset().place(3.5, 2.6, -1.2).setFace(lt < c.w('back') ? 'neutral' : 'wow').idle(c.t); } });
  shot({ line: 'Same voice.', set: day, cam: frame(0, 3, { size: 'close', side: 18 }),
    act(lt, c) { Y.lady.reset().place(0, 3, 0.4).pose('open', 0.6).setFace('say').talk(c.t).idle(c.t); } });
  shot({ line: 'Same clothes.', set: day, cam: frame(0, 3, { size: 'full', side: -8, push: 0.02 }),
    act(lt, c) { Y.lady.reset().place(0, 3, 0.1).pose('hips').setFace('smile').idle(c.t); } });
  shot({ line: 'Same memories.', set: day, sfx: [['ding', 'memories', 0.5]], cam: { pos: [0.4, 4.4, 12], look: [0, 3.6, 2.8], fov: 58, blur: 0.4 },
    act(lt, c) { const k = remap(lt, 0, 0.4); Y.lady.reset().place(-1.2, 3, 1.1).pose('hug', k).setFace('happy').idle(c.t); Y.kid.reset().place(1, 3, -1.1).pose('hug', k).setFace('happy').idle(c.t); } });
  shot({ line: "Except they're not the same person.", set: day, sfx: [['tick', 'not'], ['pop', 'person', 0.7]], cam: frame(0, 3, { size: 'face', side: 6, push: 0.07 }),
    act(lt, c) { Y.lady.reset().place(0, 3, 0.05).setFace(lt < c.w('not') ? 'smile' : 'creep'); if (lt > c.w('person')) glitch(Y.lady, c.t, 0.2); } });

  // ───────── THE MIRROR
  shot({ line: 'When I woke up yesterday,', set: bedroom, sfx: [['pop', 'woke']], cam: frame(-9, 0.4, { size: 'close', y: 0.5, side: 22 }),
    act(lt, c) { const up = c.w('woke'); if (lt < up) { B.me.reset().place(-9, 2.6, 0, 2.75).setFace('sleepy'); B.me.root.rotation.x = -Math.PI / 2; }
      else { B.me.reset().place(-9, 0.6, 0, 0.5).sit(1.7).setFace('sleepy').idle(c.t); if (lt > up + 0.4) B.me.setFace('neutral'); } } });
  shot({ line: 'my mom was standing outside my bedroom.', set: bedroom, cam: { pos: [-2.5, 5, 6], look: [0.6, 4.2, -4.5], fov: 60, blur: 0.25, push: 0.03 },
    act(lt, c) { B.mom.reset().place(1, -5.2, 0.2).setFace('worried').idle(c.t); B.me.reset().place(-9, 0.6, 0.9, 0.5).sit(1.7).setFace('neutral').idle(c.t); } });
  shot({ line: 'She looked terrified.', set: bedroom, sfx: [['tick', 'terrified']], cam: frame(1, -5.2, { size: 'face', side: -10, push: 0.06 }),
    act(lt, c) { B.mom.reset().place(1, -5.2, 0.15).setFace(lt < c.w('terrified') ? 'worried' : 'shock').idle(c.t, 0.4); B.mom.root.position.x += Math.sin(c.t * 40) * 0.02; } });
  shot({ line: 'She told me not to look in the mirror.', set: bedroom, sfx: [['whoosh', 'mirror', 0.6]], cam: frame(1, -5.2, { size: 'medium', side: 14 }),
    act(lt, c) { B.mom.reset().place(1, -5.2, 0.3).setFace('say').talk(c.t).idle(c.t); if (lt > c.w('not')) B.mom.pose({ aR: [70, 55] }, remap(lt, c.w('not'), c.w('not') + 0.15)); if (lt > c.w('mirror')) B.mom.setFace('worried'); } });
  shot({ line: 'Obviously, I did.', set: bedroom, sfx: [['pop', 'did', 0.6]], cam: { pos: [4, 4.6, 12], look: [8, 4, -1], fov: 60, blur: 0.2, push: 0.03 },
    act(lt, c) { const k = remap(lt, 0, c.w('did')); B.me.reset().place(lerp(3, 10, k), lerp(4, 1, k), k < 1 ? Math.PI * 0.75 : Math.PI).setFace('smirk'); if (k < 1) B.me.walk(c.t); else B.me.idle(c.t); } });
  shot({ line: 'And my reflection was smiling.', set: bedroom, sfx: [['pop', 'smiling']], cam: { pos: [13.8, 5.4, 6], look: [10, 4.4, -3.4], fov: 54, blur: 0.4, push: 0.05 },
    act(lt, c) { B.me.reset().place(10, 1, Math.PI).idle(c.t); B.copy.reset().place(10, -3.4, 0).setFace(lt < c.w('smiling') ? 'neutral' : 'creep'); } });
  shot({ line: "But I wasn't.", set: bedroom, sfx: [['sad', "wasn't", 0.6]], cam: { pos: [10.6, 4.6, -2.6], look: [10, 4.5, 1], fov: 56, blur: 0.8, push: 0.05 },
    act(lt, c) { B.me.reset().place(10, 1, Math.PI).setFace('shock').idle(c.t, 0.4); } });
  shot({ line: 'I stepped backward,', set: bedroom, sfx: [['thud', 'backward', 0.8]], cam: { pos: [1.5, 4.6, 6], look: [10, 3.8, -1], fov: 60, blur: 0.15 },
    act(lt, c) { const k = E.out(remap(lt, c.w('stepped'), c.w('backward') + 0.3)); B.me.reset().place(10, 1 + k * 1.6, Math.PI).setFace('shock').idle(c.t); if (k > 0 && k < 1) B.me.walk(c.t, -1, 20); B.copy.reset().place(10, -3.4, 0).setFace('creep'); } });
  shot({ line: 'and it stepped forward.', set: bedroom, sfx: [['thud', 'forward', 1.1]], cam: { pos: [1.5, 4.6, 6], look: [10, 3.8, -1], fov: 60, blur: 0.15, push: 0.05 },
    act(lt, c) { const k = E.out(remap(lt, c.w('stepped'), c.w('forward') + 0.3)); B.me.reset().place(10, 2.6, Math.PI).setFace('scream').idle(c.t); B.copy.reset().place(10, -3.4 + k * 1.9, 0).setFace('creep'); if (k > 0 && k < 1) B.copy.walk(c.t, 1, 20); } });
  shot({ line: 'Then it whispered...', set: bedroom, cam: frame(10, -1.5, { size: 'close', side: -6, push: 0.07 }),
    act(lt, c) { B.copy.reset().place(10, -1.5, 0).setFace('creep').idle(c.t, 0.3); } });
  shot({ line: 'Finally. I found you.', set: bedroom, sfx: [['tick', 'finally'], ['thud', 'you', 1.1]], cam: frame(10, -1.5, { size: 'face', side: 4, low: 0.3, push: 0.09 }),
    act(lt, c) { B.copy.reset().place(10, -1.5, 0).setFace(Math.floor(c.t * 7) % 2 ? 'say' : 'creep').talk(c.t, 0.4); if (lt > c.w('you') + 0.25) B.copy.setFace('creep'); } });

  // ───────── DOWNSTAIRS
  shot({ line: 'I ran downstairs', set: living, sfx: [['whoosh', 0]], cam: { pos: [2, 6, 16], look: [12, 4, 0], fov: 60, blur: 0.2, push: 0 },
    act(lt, c) { const k = remap(lt, 0, c.d * 0.9); L.me.reset().place(13.5, lerp(-4.4, 5.2, k), 0, lerp(7.2, 0, k)).run(c.t).setFace('worried'); } });
  shot({ line: 'and told my mom what happened.', set: living, cam: { pos: [0, 4.6, 13], look: [0, 4, 1], fov: 60, blur: 0.3 },
    act(lt, c) { L.mom.reset().place(-3, 1, 1.1).setFace('worried').idle(c.t); L.me.reset().place(3, 1.5, -1.2).pose('open', 0.8).setFace(lt < c.w('told') ? 'worried' : 'say').talk(c.t).idle(c.t); } });
  shot({ line: 'But she started crying.', set: living, sfx: [['sad', 'crying', 0.6]], cam: frame(-3, 1, { size: 'close', side: 30 }),
    act(lt, c) { L.mom.reset().place(-3, 1, 0.9).setFace(lt < c.w('crying') ? 'worried' : 'cry').idle(c.t); if (lt > c.w('crying')) L.mom.pose('shy'); } });
  shot({ line: 'She told me the monster had already taken my face.', set: living, sfx: [['thud', 'face', 1.1]], cam: frame(3, 1.5, { size: 'close', side: -24, push: 0.05 }),
    act(lt, c) { L.me.reset().place(3, 1.5, -0.9).setFace(lt < c.w('monster') ? 'worried' : lt < c.w('face') ? 'shock' : 'scream').idle(c.t); L.mom.reset().place(-3, 1, 0.9).setFace('cry'); } });
  shot({ line: 'I looked at my hands.', set: living, cam: frame(3, 1.5, { size: 'close', side: 10, low: -0.25 }),
    act(lt, c) { L.me.reset().place(3, 1.5, 0.1).pose({ aL: [72, -12], aR: [72, -12], head: [22, 0, 0] }, remap(lt, 0, c.w('hands') + 0.2)).setFace('worried', { ly: 1 }).idle(c.t, 0.4); } });
  shot({ line: 'My skin was turning pale,', set: living, sfx: [['fall', 'turning']], cam: frame(3, 1.5, { size: 'close', side: -8, low: -0.2, push: 0.05 }),
    act(lt, c) { L.me.reset().place(3, 1.5, 0.1).pose({ aL: [72, -12], aR: [72, -12], head: [22, 0, 0] }).setFace('shock', { ly: 1 }).idle(c.t, 0.4); pale(L.me, P * E.inOut(remap(lt, c.w('turning'), c.d))); } });
  shot({ line: 'and my voice was changing.', set: living, sfx: [['tick', 'voice'], ['tick', 'changing'], ['pop', 'changing', 0.6]], cam: frame(3, 1.5, { size: 'face', side: 10, push: 0.06 }),
    act(lt, c) { L.me.reset().place(3, 1.5, 0.1).setFace('say').talk(c.t).idle(c.t); pale(L.me, P); if (lt > c.w('changing')) glitch(L.me, c.t, 0.3); else if (Math.floor(c.t * 8) % 3 === 0) L.me.setFace('worried'); } });
  shot({ line: 'Then someone knocked on our front door.', set: living, sfx: [['thud', 'knocked'], ['thud', 'front'], ['thud', 'door']], cam: { pos: [-5.5, 4.8, 6], look: [-9, 4.6, -5.5], fov: 60, blur: 0.25, push: 0.04 },
    act(lt, c) { if (lt > c.w('knocked')) fDoor.position.z = -5.9 + Math.sin(c.t * 70) * 0.05 * (Math.sin(c.t * 9) > 0 ? 1 : 0.1); } });
  shot({ line: 'My mom opened it.', set: living, sfx: [['whoosh', 'opened', 0.8]], cam: { pos: [-3, 5, 6], look: [-9, 4, -4.5], fov: 60, blur: 0.2, push: 0.03 },
    act(lt, c) { L.mom.reset().place(-8.6, -2.6, Math.PI).pose('reach', 0.4 * remap(lt, 0, c.w('opened'))).idle(c.t); if (lt > c.w('opened')) openDoor(); } });
  shot({ line: 'And standing outside was... me.', set: living, sfx: [['thud', 'me', 1.2], ['whoosh', 'me', 0.6]], cam: { pos: [-9.6, 4.6, 4], look: [-9, 4, -5], fov: 60, blur: 0.3, push: 0.04 },
    act(lt, c) { openDoor(); L.mom.reset().place(-6.6, -2.2, -2.4).setFace('shock').idle(c.t); L.copy.reset().place(-9, -4.8, 0).setFace(lt < c.w('me') ? 'neutral' : 'shock').idle(c.t); } });
  shot({ line: 'The real me.', set: living, cam: frame(-9, -4.8, { size: 'face', side: 6, push: 0.06 }),
    act(lt, c) { openDoor(); L.copy.reset().place(-9, -4.8, 0.05).setFace('worried').idle(c.t, 0.5); } });
  shot({ line: 'He looked at my mom and screamed...', set: living, sfx: [['whoosh', 'screamed', 0.6]], cam: frame(-9, -4.8, { size: 'medium', side: 18 }),
    act(lt, c) { openDoor(); L.copy.reset().place(-9, -4.8, 0.2).setFace(lt < c.w('screamed') ? 'worried' : 'shock').idle(c.t); L.copy.lookAt(-6.6, -2.2); } });
  shot({ line: "DON'T LET HIM INSIDE!", set: living, sfx: [['thud', "don't", 1.2], ['pop', 'inside']], cam: frame(-9, -4.8, { size: 'close', side: -8, low: 0.3, push: 0.08 }),
    act(lt, c) { openDoor(); L.copy.reset().place(-9, -4.8, 0.15).pose('point').setFace('scream').talk(c.t, 2).idle(c.t); L.bang.at(lt, L.copy, 2); } });

  // ───────── THE QUESTION
  const momTurn = k => lerp(-2.4, 0.63, k);
  shot({ line: 'But my mom slowly turned toward me.', set: living, sfx: [['rise', 'turned', 0.6]], cam: frame(-6.6, -2.2, { size: 'medium', side: 20, push: 0.04 }),
    act(lt, c) { openDoor(); const k = E.inOut(remap(lt, c.w('slowly'), c.d)); L.mom.reset().place(-6.6, -2.2, momTurn(k)).setFace('serious').idle(c.t, 0.3); } });
  shot({ line: 'And said...', set: living, cam: frame(-6.6, -2.2, { size: 'face', side: 36, push: 0.07 }),
    act(lt, c) { openDoor(); L.mom.reset().place(-6.6, -2.2, momTurn(1)).setFace('serious'); } });
  shot({ line: 'Which one of you is my son?', set: living, sfx: [['tick', 'one'], ['tick', 'son']], cam: { pos: [-5.6, 5.4, 15], look: [-6.3, 4, -1.6], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { openDoor(); L.mom.reset().place(-6.6, -2.2, momTurn(1)).setFace('say').talk(c.t).idle(c.t); L.mom.head.rotation.y += Math.sin(c.t * 2.4) * 0.5;
      L.copy.reset().place(-9, -4.8, 0.6).setFace('worried').idle(c.t); L.me.reset().place(-3.8, 1.6, -0.5).setFace('worried').idle(c.t); pale(L.me, P); } });
  shot({ line: 'Then both of us smiled.', set: living, sfx: [['pop', 'smiled']], cam: { pos: [-5.8, 5, 13.5], look: [-6.3, 4.2, -1.6], fov: 60, blur: 0.15, push: 0.04 },
    act(lt, c) { openDoor(); const sm = lt > c.w('smiled'); L.mom.reset().place(-6.6, -2.2, momTurn(1)).setFace(sm ? 'shock' : 'worried').idle(c.t);
      L.copy.reset().place(-9, -4.8, 0.6).setFace(sm ? 'creep' : 'neutral').idle(c.t, 0.3); L.me.reset().place(-3.8, 1.6, -0.5).setFace(sm ? 'creep' : 'neutral').idle(c.t, 0.3); pale(L.me, P); } });
  shot({ line: 'Because neither of us was human.', set: living, light: 'dim', sfx: [['tick', 'neither'], ['thud', 'human', 1.3], ['whoosh', 'human', 0.7]], cam: { pos: [-5.8, 5.4, 15], look: [-6.3, 4.8, -1.6], fov: 60, blur: 0.15, push: 0.07 },
    act(lt, c) { openDoor(); const th = c.w('human'); L.mom.reset().place(-6.6, -2.2, momTurn(1)).setFace('scream').idle(c.t); L.mom.root.position.x += Math.sin(c.t * 40) * 0.03;
      L.copy.reset().place(-9, -4.8, 0.6).setFace('creep').idle(c.t, 0.3); L.me.reset().place(-3.8, 1.6, -0.5).setFace('creep').idle(c.t, 0.3); pale(L.me, P);
      if (lt > c.w('neither') && lt < th && Math.floor(c.t * 12) % 3 === 0) { faceless(L.copy); faceless(L.me); }
      if (lt > th) { faceless(L.copy); faceless(L.me); L.copy.size(lerp(1, 1.25, E.back(remap(lt, th, th + 0.4)))); L.me.size(lerp(1, 1.25, E.back(remap(lt, th, th + 0.4)))); } } });
});
