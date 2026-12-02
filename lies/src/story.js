// story.js: "In this town, every lie you tell becomes REAL."
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import * as THREE from 'three';
import { start, shot, frame, LIGHTS } from './core.js';
import { makeAvatar, FACES } from './avatar.js';
import { SETS, floor, TEX, sky, building, lampPost, tree, bush } from './sets.js';
import { makeSparkles, makeBulb, makePuff, makeEmote, grow } from './fx.js';
import { remap, E, lerp, box, at, grp, sign, glow, rng, PRE } from './util.js';

// wide white eyes with pin pupils. 'stare' = flat mouth, 'creep' = the too-big grin
FACES.stare = ['round', 'none', 'line'];
FACES.creep = ['round', 'none', 'grin'];
LIGHTS.dim = { amb: 0.95, hemi: 0.7, sun: 0.95, dir: [-6, 18, 12], sunColor: '#dfe4ff', bg: '#1b2236', exposure: 1.0 };

start(() => {
  // ── sets
  const town = SETS.street({ shops: [['BAKERY', '#f8c5c7', '#e84b6a'], ['TOYS', '#bfe3ff', '#2f7de1'], ['DINER', '#fff0b8', '#e8632b'], ['BANK', '#d6f2c4', '#2e9e59'], ['PETS', '#e4d0ff', '#7b3fc4']] });
  // the town rule board on a post
  const ruleBoard = sign(['RULE #1:', 'NEVER LIE ABOUT', 'ANOTHER PERSON'], 7, 3.6, { bg: '#e8413c', fg: '#ffffff', border: '#ffffff' });
  town.group.add(at(box(0.4, 7.4, 0.4, '#17181c'), -13, 3.7, 1.5), at(box(7.6, 4.2, 0.4, '#17181c'), -13, 9.2, 1.5), at(ruleBoard, -13, 9.2, 1.72));

  const living = SETS.livingRoom({ sofa: '#7b3fc4' });
  // money stacks that pop in
  const money = grp(), stacks = [], r0 = rng(31);
  for (let i = 0; i < 14; i++) { const h = 1 + Math.floor(r0() * 4), s = grp(); for (let j = 0; j < h; j++) { const b = box(1.5, 0.32, 0.8, j % 2 ? '#3fae4a' : '#4cc257', 0.04); b.position.y = 0.16 + j * 0.33; b.rotation.y = (r0() - 0.5) * 0.3; s.add(b); } s.add(at(sign('$', 0.5, 0.3, { bg: '#2c8a3a', fg: '#e8ffd0' }), 0, 0.16, 0.41)); s.position.set(-9 + (i % 7) * 3 + r0(), 0, 1.5 + Math.floor(i / 7) * 2.6); s.userData.del = r0() * 0.35; money.add(s); stacks.push(s); }
  living.group.add(money); living.reset = () => { money.visible = false; };

  const park = SETS.park();
  const school = SETS.schoolFront({ name: 'PINE VALLEY SCHOOL' });
  const cls = SETS.classroom({ board: ['MATH', '2 + 2 = 4'] });

  const bed = SETS.bedroom({ poster: 'BE\nHONEST', bed: '#2f7de1' });
  // freestanding mirror in the middle of the room: frame, faint glass; the "reflection" is a real avatar standing behind it
  const mirror = grp(at(box(0.35, 7, 0.4, '#b9783f'), -1.8, 3.5, 0), at(box(0.35, 7, 0.4, '#b9783f'), 1.8, 3.5, 0), at(box(3.95, 0.35, 0.4, '#b9783f'), 0, 7, 0), at(box(3.95, 0.35, 0.4, '#b9783f'), 0, 0.18, 0));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 6.6), new THREE.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.06, depthWrite: false })); glass.position.set(0, 3.55, 0.02); mirror.add(glass);
  bed.group.add(at(mirror, -1, 0, 0.5));
  const MX = -1, MZ = 0.5;   // mirror centre
  // phone with the alert on screen
  const alertScreen = sign(['!! EMERGENCY ALERT !!', 'SOMEONE JUST TOLD', 'A LIE ABOUT YOU'], 1.5, 2.6, { bg: '#d8202a', fg: '#ffffff', glowing: true, pad: 0.08 });
  const phone = grp(box(1.7, 2.9, 0.16, '#17181c', 0.08), at(alertScreen, 0, 0, 0.09)); phone.visible = false; bed.group.add(phone); PRE.push(() => { phone.visible = false; });

  // front yard: the narrator's house, lawn, path, road
  const yard = { group: grp(sky(), at(floor(200, 80, TEX.grass(), 6), 0, -0.02, -10), at(floor(5, 14, TEX.concrete(), 5), 0, 0.02, 3), at(floor(200, 6, TEX.concrete(), 5), 0, 0.03, 12), at(floor(200, 14, TEX.road(), 6), 0, 0.01, 22)), light: 'outdoor' };
  yard.group.add(at(building(22, 13, 10, '#f6e4c8', { windows: [3, 2], doorColor: '#2f8fe6' }), 0, 0, -9));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(16, 6, 4), new THREE.MeshLambertMaterial({ color: '#c0392b' })); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.55; roof.position.set(0, 16.5, -9); roof.castShadow = true; yard.group.add(roof);
  yard.group.add(at(lampPost(), -14, 0, 10), at(lampPost(), 14, 0, 10), at(tree(10), -20, 0, -2), at(tree(9), 19, 0, -1), at(bush(), -8, 0, -3.4), at(bush(), 8, 0, -3.4));

  // ── cast: identical options in every set
  const OPT = {
    me: { seed: 1, skin: 'light', hair: 'swoop', hairColor: '#3a2416', top: 'hoodie', topColor: '#2f7de1', bottom: 'jeans', bottomColor: '#2e3f63' },
    sam: { seed: 3, skin: 'tan', hair: 'curly', hairColor: '#1b1210', top: 'tee', topColor: '#f2b01e', bottom: 'joggers', bottomColor: '#22262b' },
    mom: { seed: 2, skin: 'light', hair: 'long', hairColor: '#3a2416', top: 'cardigan', topColor: '#e86a8f', inner: '#ffffff', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a4a6b', shoe: '#2a2a30', sole: '#111' },
    dad: { seed: 4, skin: 'tan', hair: 'buzz', hairColor: '#1b1210', top: 'shirt', topColor: '#9fd0ff', sleeves: 'long', bottom: 'slacks', bottomColor: '#3b3d44', shoe: '#3a2a1a', glasses: true },
    smom: { seed: 5, skin: 'tan', hair: 'bob', hairColor: '#17110f', top: 'sweater', topColor: '#2e9e59', sleeves: 'long', bottom: 'skirt', bottomColor: '#22262b' },
    teach: { seed: 7, skin: 'deep', hair: 'short', hairColor: '#111', top: 'suit', topColor: '#5b4a8a', sleeves: 'long', bottom: 'slacks', bottomColor: '#2a2a30', shoe: '#1a1a1a', glasses: true },
    rich: { seed: 8, skin: 'fair', hair: 'short', hairColor: '#d9a441', top: 'suit', topColor: '#22262b', tie: '#f2b01e', sleeves: 'long', bottom: 'slacks', bottomColor: '#22262b', shoe: '#1a1a1a' },
    kid: { seed: 6, skin: 'brown', hair: 'spiky', hairColor: '#1b1210', top: 'jersey', topColor: '#e8413c', number: '1', bottom: 'shorts', bottomColor: '#2f7de1', height: 0.85 },
    c1: { seed: 11, skin: 'deep', hair: 'afro', hairColor: '#1b1210', top: 'vest', topColor: '#f2b01e', sleeves: 'long', bottom: 'cargo', bottomColor: '#5b5f44' },
    c2: { seed: 12, skin: 'fair', hair: 'ponytail', hairColor: '#e8632b', top: 'stripes', topColor: '#ffffff', stripe: '#e84b6a', bottom: 'jeans', bottomColor: '#3f74c8' },
    c3: { seed: 13, skin: 'light', hair: 'messy', hairColor: '#6b4a2a', top: 'zip', topColor: '#2e9e59', sleeves: 'long', bottom: 'jeans', bottomColor: '#22262b' },
    c4: { seed: 14, skin: 'brown', hair: 'buns', hairColor: '#17110f', top: 'dress', topColor: '#7b3fc4', bottom: 'skirt', bottomColor: '#7b3fc4' },
    c5: { seed: 15, skin: 'fair', hair: 'bald', top: 'sweater', topColor: '#8a909a', sleeves: 'long', bottom: 'slacks', bottomColor: '#3b3d44', glasses: true },
    c6: { seed: 16, skin: 'tan', hair: 'dreads', hairColor: '#1b1210', top: 'hoodie', topColor: '#e8413c', bottom: 'joggers', bottomColor: '#15151a' },
  };
  const cast = (set, names) => {
    const c = {}; for (const k of names) { c[k] = makeAvatar(OPT[k]); set.group.add(c[k].root); }
    return { ...c, sp: makeSparkles(set.group), sp2: makeSparkles(set.group, 9), bulb: makeBulb(set.group), puff: makePuff(set.group), bang: makeEmote(set.group, '!'), q: makeEmote(set.group, '?', '#2f7de1'), q2: makeEmote(set.group, '?', '#2f7de1') };
  };
  const CROWD = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
  const T = cast(town, ['me', 'rich', 'kid', ...CROWD]), L = cast(living, ['rich', 'sam', 'dad', 'smom']), P = cast(park, ['me', 'sam', 'kid', 'c2']);
  const S = cast(school, ['sam', 'c1', 'c2', 'c3', 'c6']), C = cast(cls, ['sam', 'teach', 'c2', 'c3', 'c4', 'kid']), B = cast(bed, ['me']), Y = cast(yard, ['me', 'mom', ...CROWD]);
  B.mirror = makeAvatar(OPT.me); bed.group.add(B.mirror.root);
  // a superhero cape for the kid in the park
  const cape = box(1.9, 3.2, 0.1, '#e8413c', 0.04); cape.position.set(0, 0.3, -0.62); cape.rotation.x = 0.18; P.kid.hip.add(cape);
  const glitch = (av, t, amt = 1) => { const f = Math.floor(t * 14); av.setFace(['creep', 'stare', 'scream', 'blank', 'creep', 'shock'][f % 6]); av.root.position.x += Math.sin(t * 97) * 0.18 * amt; av.head.rotation.z += Math.sin(t * 71) * 0.25 * amt; };
  const point = (av, k = 1) => av.pose({ aR: [92, 2] }, k);
  // crowd on the front lawn, facing the house (-z); rows staggered
  const crowdPos = [[-5, 7], [-1.6, 6.2], [1.8, 6.6], [5.2, 7.4], [-3.4, 10.4], [3.4, 10.2]];

  // ───────── HOOK
  shot({ line: 'In this town,', set: town, sfx: [['whoosh', 0]], cam: { pos: [2, 4.4, 24], look: [0, 6.4, 0], fov: 60, blur: 0.1, push: 0.02 },
    act(lt, c) { T.c1.reset().place(-6 + lt * 4.5, 3.5, Math.PI / 2).walk(c.t).setFace('grin'); T.c2.reset().place(7, 1, -0.5).setFace('smile').idle(c.t); T.c4.reset().place(3, 4.5, -Math.PI / 2).place(4 - lt * 3, 4.5, -Math.PI / 2).walk(c.t).setFace('happy'); } });
  shot({ line: 'every lie you tell becomes real.', set: town, sfx: [['sparkle', 'real'], ['pop', 'real', 0.6]], cam: frame(2, 3, { size: 'medium', side: 10 }),
    act(lt, c) { T.rich.reset().place(2, 3, 0).idle(c.t); if (lt < c.w('real')) { T.rich.pose('open', 0.6).setFace(lt < c.w('lie') ? 'smirk' : 'talk').talk(c.t); } if (!grow(T.rich, T.sp, lt, c.w('real'), 1, 1.18, 'grin')) T.rich.setFace(lt < c.w('lie') ? 'smirk' : 'talk'); else if (lt > c.w('real') + 0.47) T.rich.pose('cheer', 0.8); } });
  shot({ line: 'And the worst part?', set: town, cam: frame(-1, 4, { size: 'face', side: -14, push: 0.06 }),
    act(lt, c) { T.me.reset().place(-1, 4, 0.2).setFace(lt < c.w('worst') ? 'serious' : 'sus').idle(c.t, 0.4); } });
  shot({ line: 'Nobody can control what happens next.', set: town, cam: { pos: [-6, 4.2, 15], look: [-2, 4.4, 2], fov: 60, blur: 0.15, push: 0, to: { pos: [4, 4.2, 15], look: [3, 4.4, 2] }, ease: 'lin' },
    act(lt, c) { T.c2.reset().place(-4, 2, 0.3).setFace('worried').idle(c.t); T.c2.head.rotation.y += Math.sin(c.t * 3) * 0.6; T.kid.reset().place(0.5, 3.5, -0.2).setFace('worried').pose('shy').idle(c.t); T.kid.head.rotation.y += Math.sin(c.t * 3 + 2) * 0.6; T.c5.reset().place(5, 2, -0.3).setFace('shock').pose('shrug').idle(c.t); } });
  shot({ line: 'At first, people loved it.', set: town, sfx: [['ding', 'loved', 0.7]], cam: { pos: [0, 4.6, 16], look: [0, 4, 2], fov: 60, blur: 0.15 },
    act(lt, c) { const k = remap(lt, c.w('loved') - 0.1, c.w('loved') + 0.2); for (const [n, x, z] of [['c1', -5, 2.5], ['c3', -1.7, 3.2], ['c4', 1.7, 3], ['c6', 5, 2.4]]) { const a = T[n].reset().place(x, z, 0).setFace(k < 1 ? 'smile' : 'laugh').idle(c.t); a.pose('cheer', k); a.jump(((c.t * 1.6 + x) % 1) * k, 0.5); } } });
  shot({ line: 'If you lied about being rich,', set: living, cam: frame(-4, 1.5, { size: 'medium', side: 10 }),
    act(lt, c) { L.rich.reset().place(-4, 1.5, 0.1).pose('open', 0.7).setFace(lt < c.w('rich') ? 'smug' : 'talk').idle(c.t); if (lt > c.w('lied')) L.rich.talk(c.t); } });
  shot({ line: 'money appeared in your house.', set: living, sfx: [['sparkle', 'appeared'], ['pop', 'appeared'], ['pop', 'house', 0.7]], cam: { pos: [-2, 5.5, 18], look: [-2, 3, 2], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { const t0 = c.w('appeared'); money.visible = lt > t0; stacks.forEach(s => s.scale.setScalar(Math.max(0.001, E.back(remap(lt, t0 + s.userData.del, t0 + s.userData.del + 0.3)))));
      L.rich.reset().place(-4, -1, 0).idle(c.t).setFace(lt < t0 ? 'smug' : 'wow'); if (lt > t0 + 0.4) L.rich.pose('cheer', remap(lt, t0 + 0.4, t0 + 0.6)).setFace('love'); L.sp.at(lt - t0, [-2, 0, 2.5], 1.6); } });
  shot({ line: 'If you lied about having superpowers,', set: park, cam: frame(1, 1.5, { size: 'medium', side: -10, h: 0.85 }),
    act(lt, c) { P.kid.reset().place(1, 1.5, 0.1).idle(c.t).setFace(lt < c.w('superpowers') ? 'smirk' : 'grin'); cape.visible = false; if (lt > c.w('superpowers')) P.kid.pose('flex', remap(lt, c.w('superpowers'), c.w('superpowers') + 0.2)); else P.kid.pose('open', 0.6).talk(c.t); } });
  shot({ line: 'you actually got them.', set: park, sfx: [['rise', 'actually'], ['sparkle', 'got']], cam: { pos: [1, 1.6, 9], look: [1, 6, 1], fov: 62, blur: 0.2, push: 0.02 },
    act(lt, c) { const k = E.inOut(remap(lt, c.w('actually'), c.d)); cape.visible = lt > c.w('actually'); P.kid.reset().place(1, 1.5, 0, k * 4).pose('cheer').setFace(lt < c.w('actually') ? 'grin' : 'wow').idle(c.t); P.kid.legL.rotation.x = -0.3; P.kid.legR.rotation.x = 0.15; cape.rotation.x = 0.18 + k * 0.6 + Math.sin(c.t * 12) * 0.08; P.sp.at(lt - c.w('got'), [1, k * 4, 1], 0.9); } });
  shot({ line: 'But there was one rule.', set: town, sfx: [['thud', 'rule', 0.9]], cam: { pos: [-10, 6, 14], look: [-13, 8, 1.5], fov: 58, blur: 0.25, push: 0.05 },
    act(lt, c) { T.c5.reset().place(-8.5, 3.2, -0.6).setFace('serious').pose({ aR: [130, 4] }, remap(lt, c.w('one'), c.w('one') + 0.2)).idle(c.t); } });
  shot({ line: 'Never lie about another person.', set: town, sfx: [['thud', 'never', 1.2], ['thud', 'person', 1.2]], cam: { pos: [-13, 9.2, 13], look: [-13, 9.2, 1.5], fov: 58, blur: 0.4, push: 0.06, roll: 0, to: { roll: -3 }, ease: 'out' } });

  // ───────── THE ARGUMENT
  shot({ line: 'One day, I got into an argument with my best friend.', set: park, sfx: [['whoosh', 0, 0.6]], cam: { pos: [0.4, 4.4, 12], look: [0, 4, 1.5], fov: 58, blur: 0.35 },
    act(lt, c) { const hot = lt > c.w('argument'); P.me.reset().place(2.3, 1.5, -0.55).pose('open', hot ? 0.9 : 0.3).setFace(hot ? 'angry' : 'neutral').idle(c.t); P.sam.reset().place(-2.3, 1.5, 0.55).pose(hot ? 'hips' : 'idle').setFace(hot ? 'mad' : 'smile').idle(c.t); if (hot) { const f = Math.floor(c.t * 3) % 2; (f ? P.me : P.sam).talk(c.t); (f ? P.me : P.sam).setFace('angry'); } } });
  shot({ line: 'I told him,', set: park, cam: frame(2.3, 1.5, { size: 'close', side: -20 }),
    act(lt, c) { P.me.reset().place(2.3, 1.5, -0.55).setFace('mad').idle(c.t); } });
  shot({ line: 'Nobody in this town likes you.', set: park, sfx: [['sparkle', 'you'], ['sad', 'you', 0.6]], cam: frame(2.3, 1.5, { size: 'face', side: -14, low: 0.3, push: 0.06 }),
    act(lt, c) { P.me.reset().place(2.3, 1.5, -0.5).setFace(lt < c.w('you') + 0.2 ? 'angry' : 'shock').idle(c.t, 0.3); if (lt < c.w('you') + 0.2) P.me.talk(c.t); point(P.me); P.sp.at(lt - c.w('you'), [-2.3, 0, 1.5]); } });

  // ───────── ERASED
  shot({ line: 'The next morning, everyone ignored him.', set: school, sfx: [['whoosh', 0, 0.6]], cam: frame(0, 2, { size: 'full', side: 6 }),
    act(lt, c) { const ig = lt > c.w('ignored'); S.sam.reset().place(0, 2, 0).pose('wave', 1).setFace(ig ? 'worried' : 'grin').idle(c.t); S.sam.armR.rotation.z += Math.sin(c.t * 14) * 0.25;
      S.c1.reset().place(-8 + lt * 3, 4, Math.PI / 2).walk(c.t).setFace('neutral'); S.c2.reset().place(7 - lt * 3, 0.5, -Math.PI / 2).walk(c.t).setFace('neutral'); S.c6.reset().place(4.5, -1.5, 0.4).setFace('neutral').idle(c.t); S.c6.head.rotation.y = -0.9; S.c3.reset().place(-4.5, -1.2, -0.3).setFace('blank').idle(c.t); S.c3.head.rotation.y = 0.9; } });
  shot({ line: "His parents didn't recognize him.", set: living, sfx: [['pop', 'recognize', 0.8]], cam: { pos: [1.5, 4.4, 15], look: [0, 3.8, 1], fov: 58, blur: 0.25 },
    act(lt, c) { L.dad.reset().place(-3, 0, 0.35).setFace(lt < c.w('recognize') ? 'neutral' : 'sus').idle(c.t); L.smom.reset().place(-0.4, -0.4, 0.3).setFace(lt < c.w('recognize') ? 'neutral' : 'sus').pose('shrug', remap(lt, c.w('recognize'), c.w('recognize') + 0.2)).idle(c.t); L.sam.reset().place(4, 2.4, -0.8).pose('open').setFace('cry').idle(c.t); L.q.at(lt - c.w('recognize'), L.dad, 3); L.q2.at(lt - c.w('recognize') - 0.1, L.smom, 3); } });
  shot({ line: "His teachers acted like he didn't exist.", set: cls, cam: { pos: [-6, 6, 22], look: [0, 3.6, 6], fov: 60, blur: 0.2, push: 0.03 },
    act(lt, c) { cls.desks.visible = true; C.teach.reset().place(-3, 1.5, 0.35).pose({ aR: [100, 30] }).setFace('talk').talk(c.t).idle(c.t);
      for (const [n, i] of [['c2', 0], ['c3', 2], ['c4', 3], ['kid', 5]]) C[n].reset().place(cls.seats[i][0], cls.seats[i][1], Math.PI).sit(1.5).setFace('neutral');
      C.sam.reset().place(cls.seats[6][0], cls.seats[6][1], Math.PI).sit(1.5).setFace(lt < c.w('exist') ? 'worried' : 'cry').pose({ aR: [170, 10] }); C.sam.armR.rotation.z += Math.sin(c.t * 10) * 0.2; } });
  shot({ line: "It was like I had erased him from everyone's lives.", set: park, sfx: [['fall', 'erased'], ['pop', 'lives', 0.6]], cam: frame(-1, 2, { size: 'full', side: 8 }),
    act(lt, c) { const t0 = c.w('erased'); P.sam.reset().place(-1, 2, 0).setFace('cry').pose('slump').idle(c.t); if (lt > t0) { if (Math.floor(c.t * 16) % 3 === 0) P.sam.root.visible = false; P.sam.root.position.x += Math.sin(c.t * 97) * 0.1; }
      const k = E.in(remap(lt, c.w('lives'), c.w('lives') + 0.35)); if (k >= 1) P.sam.root.visible = false; else P.sam.size(1 - k * 0.999); P.puff.at(lt - c.w('lives') - 0.25, [-1, 0, 2]); } });

  // ───────── TRYING TO FIX IT
  shot({ line: 'I felt terrible,', set: bed, sfx: [['sad', 'terrible', 0.6]], cam: frame(6, 3, { size: 'close', side: 10 }),
    act(lt, c) { B.me.reset().place(6, 3, -0.2).pose('slump').setFace(lt < c.w('terrible') ? 'sad' : 'cry').idle(c.t); } });
  shot({ line: 'so I tried to fix it.', set: bed, sfx: [['pop', 'fix', 0.6]], cam: frame(6, 3, { size: 'medium', side: -12, low: 0.3 }),
    act(lt, c) { B.me.reset().place(6, 3, 0.1).setFace(lt < c.w('fix') ? 'sad' : 'serious').idle(c.t); if (lt > c.w('fix')) B.me.pose('flex', remap(lt, c.w('fix'), c.w('fix') + 0.2)); } });
  shot({ line: 'I shouted, I was lying!', set: town, sfx: [['whoosh', 'shouted', 0.7]], cam: frame(0, 4, { size: 'medium', side: 8, low: 0.45 }),
    act(lt, c) { T.me.reset().place(0, 4, 0).pose('cheer', remap(lt, c.w('shouted') - 0.1, c.w('shouted') + 0.15)).setFace(lt < c.w('shouted') ? 'worried' : 'angry').idle(c.t); if (lt > c.w('shouted')) T.me.talk(c.t, 1.4); } });
  shot({ line: "He's my best friend!", set: town, cam: frame(0, 4, { size: 'face', side: -10, push: 0.06 }),
    act(lt, c) { T.me.reset().place(0, 4, 0).pose('cheer').setFace(lt < c.w('friend') ? 'angry' : 'cry').talk(c.t, 1.2); } });
  shot({ line: 'But nothing happened.', set: town, sfx: [['tick', 'nothing'], ['tick', 'happened']], cam: { pos: [0, 9, 26], look: [0, 3, 3], fov: 58, blur: 0.1, push: 0.01 },
    act(lt, c) { T.me.reset().place(0, 4, 0).pose('slump').setFace('sad').idle(c.t, 0.3); T.c1.reset().place(-10 + lt * 3, 2, Math.PI / 2).walk(c.t).setFace('neutral'); T.c4.reset().place(9 - lt * 2.6, 6, -Math.PI / 2).walk(c.t).setFace('neutral'); } });

  // ───────── THE ALERT
  shot({ line: 'Then I got an emergency alert on my phone.', set: bed, light: 'night', sfx: [['tick', 'emergency'], ['tick', 'alert'], ['pop', 'phone']], cam: frame(6, 3, { size: 'close', side: 14 }),
    act(lt, c) { B.me.reset().place(6, 3, -0.1).setFace(lt < c.w('emergency') ? 'sad' : 'shock').pose({ aR: [75, -10], aL: [75, -10] }).idle(c.t, 0.3);
      phone.visible = true; phone.position.set(6.15, 3.9, 4.25); phone.rotation.set(-0.3, -0.1, 0); phone.scale.setScalar(0.55); alertScreen.material.color.setScalar(Math.floor(c.t * 4) % 2 ? 1 : 0.55); B.bang.at(lt - c.w('emergency'), B.me, 2.5); } });
  shot({ line: 'It said that someone had just told a lie about me.', set: bed, light: 'night', sfx: [['thud', 'me', 1]], cam: { pos: [6, 5, 7.6], look: [6, 4.2, 0], fov: 50, blur: 0.15, push: 0.05 },
    act(lt, c) { phone.visible = true; phone.position.set(6, 4.3, 3.2); phone.rotation.set(0, 0, Math.sin(c.t * 40) * 0.01 * (lt > c.w('me') ? 1 : 0)); phone.scale.setScalar(1); alertScreen.material.color.setScalar(Math.floor(c.t * 4) % 2 ? 1 : 0.6); } });
  shot({ line: 'I looked outside.', set: bed, light: 'night', sfx: [['whoosh', 'outside', 0.5]], cam: { pos: [6, 5, 6], look: [4, 6.4, -5.8], fov: 58, blur: 0.3, push: 0.04 },
    act(lt, c) { B.me.reset().place(lerp(5.5, 4, E.out(remap(lt, 0, 0.6))), -3, Math.PI).idle(c.t).setFace('worried'); } });
  shot({ line: 'There was a crowd standing in front of my house.', set: yard, sfx: [['whoosh', 0, 0.6]], cam: { pos: [0, 9, 32], look: [0, 6, -2], fov: 60, blur: 0.1, push: 0.025 },
    act(lt, c) { CROWD.forEach((n, i) => Y[n].reset().place(crowdPos[i][0], crowdPos[i][1], Math.PI).setFace('mad').idle(c.t)); } });
  shot({ line: 'Everyone was pointing at me.', set: yard, sfx: [['thud', 'pointing', 1]], cam: { pos: [0.5, 5.2, -2], look: [0, 4.6, 8], fov: 62, blur: 0.25, push: 0.05 },
    act(lt, c) { const k = remap(lt, c.w('pointing') - 0.1, c.w('pointing') + 0.15); CROWD.forEach((n, i) => { const a = Y[n].reset().place(crowdPos[i][0], crowdPos[i][1], Math.PI).setFace(k < 1 ? 'mad' : 'angry').idle(c.t); point(a, k); a.lookAt(0, -3); }); } });
  shot({ line: 'Then my mom walked outside and started screaming.', set: yard, sfx: [['whoosh', 'walked', 0.5], ['pop', 'screaming']], cam: frame(0, 0, { size: 'full', side: 6 }),
    act(lt, c) { const k = remap(lt, c.w('walked'), c.w('outside') + 0.3); Y.mom.reset().place(0, lerp(-3.4, 0.5, k), 0); if (k < 1) Y.mom.walk(c.t); Y.mom.setFace(lt < c.w('screaming') ? 'worried' : 'scream').idle(c.t);
      if (lt > c.w('screaming')) Y.mom.pose({ aL: [150, 30], aR: [150, 30] }, remap(lt, c.w('screaming'), c.w('screaming') + 0.15)); Y.bang.at(lt - c.w('screaming'), Y.mom, 3); } });
  shot({ line: "She said, That's not my son!", set: yard, sfx: [['thud', 'son', 1.2]], cam: frame(0, 0.5, { size: 'face', side: -12, low: 0.3, push: 0.06 }),
    act(lt, c) { Y.mom.reset().place(0, 0.5, 0).setFace(lt < c.w("that's") ? 'worried' : 'angry').idle(c.t, 0.4); if (lt > c.w("that's")) { Y.mom.talk(c.t, 1.3); point(Y.mom, remap(lt, c.w("that's"), c.w("that's") + 0.15)); } } });

  // ───────── THE MIRROR
  const meAt = (lt, c, face = 'worried') => B.me.reset().place(MX, MZ + 2.4, Math.PI).setFace(face);
  const refl = (face = 'neutral') => B.mirror.reset().place(MX, MZ - 2.4, 0).setFace(face);
  shot({ line: 'I ran to the mirror.', set: bed, light: 'dim', sfx: [['whoosh', 'ran']], cam: { pos: [-1, 4.6, 16], look: [-1, 3.8, 0], fov: 58, blur: 0.2, push: 0.03 },
    act(lt, c) { const k = remap(lt, 0, c.w('mirror') + 0.2); B.me.reset().place(lerp(8, MX + 0.01, k), lerp(5, MZ + 2.4, k), lerp(-Math.PI / 2, Math.PI, k)).setFace('worried'); if (k < 1) B.me.run(c.t); refl('neutral'); B.mirror.root.visible = k > 0.85; } });
  shot({ line: "But my reflection wasn't moving.", set: bed, light: 'dim', sfx: [['tick', 'moving']], cam: { pos: [MX + 2.6, 5.4, MZ + 7.6], look: [MX, 4, MZ - 2], fov: 56, blur: 0.35, push: 0.03 },
    act(lt, c) { meAt(lt, c, 'shock'); const w = Math.sin(c.t * 9); B.me.pose({ aL: [150, 30 + w * 25], aR: [150, 30 - w * 25] }); refl(lt < c.w('moving') ? 'neutral' : 'stare'); } });
  shot({ line: 'It was smiling.', set: bed, light: 'dim', sfx: [['pop', 'smiling', 0.8]], cam: frame(MX, MZ - 2.4, { size: 'close', side: 6, dist: 1.4 }),
    act(lt, c) { refl(lt < c.w('smiling') ? 'stare' : 'creep'); } });
  shot({ line: 'Then it whispered,', set: bed, light: 'dim', cam: frame(MX, MZ - 2.4, { size: 'face', side: -8, dist: 1.5, push: 0.06 }),
    act(lt, c) { refl('creep'); B.mirror.head.rotation.z = remap(lt, 0, c.d) * 0.2; } });
  shot({ line: "You're right.", set: bed, light: 'dim', cam: frame(MX, MZ - 2.4, { size: 'face', side: 10, dist: 1.4, push: 0.07 }),
    act(lt, c) { refl('say').talk(c.t, 0.5); B.mirror.head.rotation.z = 0.2; } });
  shot({ line: "You're not the real one.", set: bed, light: 'dim', sfx: [['thud', 'real', 1.2]], cam: frame(MX, MZ - 2.4, { size: 'face', side: 0, dist: 1.3, low: 0.3, push: 0.08 }),
    act(lt, c) { refl(lt < c.w('one') + 0.2 ? 'say' : 'creep'); if (lt < c.w('one') + 0.2) B.mirror.talk(c.t, 0.5); B.mirror.head.rotation.z = 0.2 * (1 - remap(lt, c.w('one'), c.w('one') + 0.3)); } });

  // ───────── THE TWIST
  shot({ line: 'And suddenly, I remembered something.', set: bed, light: 'dim', sfx: [['ding', 'remembered', 0.6]], cam: frame(MX, MZ + 2.4, { size: 'close', side: 16 }),
    act(lt, c) { B.me.reset().place(MX, MZ + 2.4, lerp(Math.PI, 0.25, E.out(remap(lt, 0, 0.45)))).setFace(lt < c.w('remembered') ? 'shock' : 'blank').idle(c.t, 0.3); refl('creep'); B.bulb.at(lt - c.w('remembered'), B.me); } });
  shot({ line: 'I had never told anyone my first lie.', set: bed, light: 'dim', sfx: [['tick', 'never'], ['tick', 'first'], ['thud', 'lie', 1.4], ['sparkle', 'lie']],
    cam: frame(MX, MZ + 2.4, { size: 'face', side: -10, push: 0.09, low: 0.2 }),
    act(lt, c) { const t0 = c.w('lie'); B.me.reset().place(MX, MZ + 2.4, -0.15).setFace(lt < c.w('first') ? 'blank' : 'stare').idle(c.t, 0.2); refl('creep');
      if (lt > t0) { if (lt < t0 + 0.4) glitch(B.me, c.t, 0.4); else B.me.setFace('creep'); } B.sp.at(lt - t0, [MX, 0, MZ + 2.4]); },
    flash: lt => 0 });
});
