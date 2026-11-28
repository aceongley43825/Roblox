// story.js: "Wake Up" — sequel to midnight. Same town, same cast: this time Leo got replaced.
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import { start, shot, frame, LIGHTS } from './core.js';
import { makeAvatar, FACES } from './avatar.js';
import { SETS, room, TEX, counter, door, chair, desk, sky, plant, bookshelf, windowPane, sofa, rug } from './sets.js';
import { makeSparkles, makeBulb, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, box, at, grp, sign } from './util.js';

// copies: wide white eyes with pin pupils. 'stare' = flat mouth, 'creep' = the too-big grin. 'frozen' = the statues.
FACES.stare = ['round', 'none', 'line'];
FACES.creep = ['round', 'none', 'grin'];
FACES.frozen = ['blank', 'none', 'line'];
LIGHTS.dim = { amb: 0.95, hemi: 0.7, sun: 0.95, dir: [-6, 18, 12], sunColor: '#dfe4ff', bg: '#1b2236', exposure: 1.0 };
LIGHTS.night = { amb: 0.8, hemi: 0.6, sun: 0.9, dir: [-6, 16, 8], sunColor: '#a9bcff', bg: '#16203a', exposure: 1.0 };
LIGHTS.dawn = { amb: 1.15, hemi: 0.95, sun: 1.5, dir: [14, 9, 10], sunColor: '#ffc98a', bg: '#f6b98a', exposure: 1.02 };

start(() => {
  // ── sets
  const SHOPS = [['BAKERY', '#f8c5c7', '#e84b6a'], ['TOYS', '#bfe3ff', '#2f7de1'], ['DINER', '#fff0b8', '#e8632b'], ['BOOKS', '#d6f2c4', '#2e9e59'], ['PETS', '#e4d0ff', '#7b3fc4']];
  const town = SETS.street({ shops: SHOPS });
  town.light = 'night'; town.group.remove(town.group.children[0]); town.group.add(sky('#0a1434', '#33447e'));
  const clk = t => sign(t, 3.4, 1.5, { bg: '#121216', fg: '#ff3b30', border: '#444' });
  const clockA = clk('11:59'), clockB = clk('12:00');
  town.group.add(at(box(0.35, 9.4, 0.35, '#17181c'), -6, 4.7, 1.5), at(box(3.8, 1.9, 0.4, '#17181c'), -6, 10.1, 1.5), at(clockA, -6, 10.1, 1.72), at(clockB, -6, 10.1, 1.72));
  town.reset = () => { clockA.visible = true; clockB.visible = false; };

  const dawnSt = SETS.street({ shops: SHOPS }); dawnSt.light = 'dawn'; dawnSt.group.remove(dawnSt.group.children[0]); dawnSt.group.add(sky('#ff9e6b', '#ffe1b0'));

  const kitchen = { group: room({ floorTex: TEX.checker('#ffffff', '#c9ced8'), tile: 4, wallColor: '#fff0d2', trim: '#7cc2b4', trimY: 4.4, w: 34, d: 24, lights: 1 }), light: 'dim' };
  kitchen.group.add(at(counter(13, '#ffffff', '#8a909a'), -7, 0, -5), at(box(3.6, 8, 2.2, '#e9eef2', 0.2), 3.2, 4, -4.9), at(box(0.2, 2.2, 0.3, '#9aa0aa'), 1.7, 4.6, -3.7),
    at(sign(['LOVE YOU', 'BUDDY!', '- MOM'], 2.1, 1.9, { bg: '#fff27a', fg: '#d1304a' }), 3.6, 5.2, -3.78), at(door('BASEMENT', '#7a5634'), 11, 0, -5.9),
    at(sign(['LOCK UP', 'BY 11:59!'], 3.6, 2, { bg: '#e84b4b', fg: '#fff' }), -13, 7.6, -5.85), at(plant(), -15, 0, -4.6));

  const school = SETS.schoolFront({ name: 'OAK RIDGE SCHOOL' });

  const schoolN = SETS.schoolFront({ name: 'OAK RIDGE SCHOOL' }); schoolN.light = 'night'; schoolN.group.remove(schoolN.group.children[0]); schoolN.group.add(sky('#0a1434', '#33447e'));
  const doorL = box(1.5, 6.2, 0.12, '#2f8fe6'), doorR = box(1.5, 6.2, 0.12, '#2f8fe6');
  schoolN.group.add(at(box(3, 6.2, 0.05, '#07080d'), 0, 3.1, -5.76), doorL, doorR);
  schoolN.doors = k => { doorL.position.set(-0.75 - k * 1.45, 3.1, -5.66); doorR.position.set(0.75 + k * 1.45, 3.1, -5.66); };
  schoolN.reset = () => schoolN.doors(0);

  // classroom: desks FACE the camera so the frozen people stare straight at us. Back wall at z = -12.
  const cls = { group: room({ floorTex: TEX.wood('#dca55a'), tile: 6, wallColor: '#cfe9da', trim: '#f0cf63', trimY: 11.2, w: 40, d: 30, back: -12, lights: 2 }), light: 'dim' };
  cls.group.add(at(sign(['STAY', 'ASLEEP'], 11, 5, { bg: '#24402f', fg: '#f4f4ee', weight: 800, border: '#8a5628' }), -2, 6.6, -11.85), at(door('ROOM 4', '#b9783f'), 13, 0, -11.9),
    at(bookshelf(4, 6), -16, 0, -11), at(windowPane(5, 5, '#2a3a6e'), -19.9, 6.5, -2, Math.PI / 2), at(plant(), 17.5, 0, -10.5));
  const ROWS = [-1, -6.5], COLS = [-9, -3, 3, 9], seat = (c, r) => [COLS[c], ROWS[r] - 1.9];
  for (const z of ROWS) for (const x of COLS) cls.group.add(at(desk('#e2b36b'), x, 0, z), at(chair('#2b7de0'), x, 0, z - 1.9));

  const living = { group: room({ floorTex: TEX.wood('#c98f52'), tile: 6, wallColor: '#f6e4c8', trim: '#ffffff', trimY: 0.6, w: 34, d: 24, lights: 1 }), light: 'dawn' };
  living.group.add(at(sofa(), -6, 0, -3.6), at(rug(11, 6, '#9fd3c7'), -6, 0, 2), at(plant(), -14, 0, -4.6), at(windowPane(6, 5, '#ffcf9a'), 2, 7.4, -5.85),
    at(sign('HOME\nSWEET\nHOME', 3, 3, { bg: '#fff', fg: '#e8632b', border: '#b9783f' }), -6, 9, -5.85), at(door('', '#b9783f'), 10, 0, -5.9));

  // ── cast: identical options in every set
  const OPT = {
    jake: { seed: 1, skin: 'light', hair: 'short', hairColor: '#4a2c18', top: 'hoodie', topColor: '#2fae3a', bottom: 'jeans', bottomColor: '#4f79a7' },
    mom: { seed: 2, skin: 'fair', hair: 'long', hairColor: '#7a4a2e', top: 'cardigan', topColor: '#f4f1ea', inner: '#c0392b', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a4a6b', shoe: '#2a2a30', sole: '#111' },
    leo: { seed: 3, skin: 'brown', hair: 'dreads', hairColor: '#1b1210', top: 'zip', topColor: '#940c1b', sleeves: 'long', bottom: 'joggers', bottomColor: '#15151a' },
    nate: { seed: 4, skin: 'tan', hair: 'buzz', hairColor: '#2a1a10', top: 'vest', topColor: '#f2b01e', sleeves: 'long', bottom: 'cargo', bottomColor: '#5b5f44', shoe: '#6b4a2a' },
    teacher: { seed: 5, skin: 'deep', hair: 'bob', hairColor: '#17110f', top: 'sweater', topColor: '#7b3fc4', sleeves: 'long', bottom: 'skirt', bottomColor: '#22262b' },
    kid: { seed: 6, skin: 'light', hair: 'spiky', hairColor: '#e8632b', top: 'stripes', topColor: '#f4f4f4', bottom: 'jeans', bottomColor: '#274b8f', height: 0.8 },
    mail: { seed: 7, skin: 'tan', hair: 'short', hairColor: '#2a1a10', top: 'shirt', topColor: '#5b8fd6', bottom: 'slacks', bottomColor: '#2c3e66', cap: '#2c3e66', logo: 'MAIL', logoColor: '#ffffff' },
    mayor: { seed: 8, skin: 'fair', hair: 'buzz', hairColor: '#cfcfd4', top: 'suit', topColor: '#24262e', tie: '#c0392b', sleeves: 'long', bottom: 'slacks', bottomColor: '#24262e', shoe: '#111', sole: '#000', glasses: true },
    s1: { seed: 9, skin: 'dark', hair: 'curly', hairColor: '#120c0a', top: 'tee', topColor: '#19a7a0', bottom: 'jeans', bottomColor: '#2a3d6b', height: 0.85 },
    s2: { seed: 10, skin: 'light', hair: 'ponytail', hairColor: '#e0b04a', top: 'hoodie', topColor: '#e0228c', bottom: 'joggers', bottomColor: '#222', height: 0.85 },
  };
  const COPY = { fakeLeo: 'leo', fakeTeacher: 'teacher', fakeMayor: 'mayor', fakeMom: 'mom' };
  const cast = (set, keys) => {
    const c = {}; for (const k of keys) { c[k] = makeAvatar(OPT[COPY[k] || k]); set.group.add(c[k].root); }
    return { ...c, sp: makeSparkles(set.group, 1), sp2: makeSparkles(set.group, 2), sp3: makeSparkles(set.group, 3), bulb: makeBulb(set.group), puff: makePuff(set.group), bang: makeEmote(set.group, '!'), q: makeEmote(set.group, '?', '#2f7de1') };
  };
  const T = cast(town, ['jake', 'nate', 'teacher', 'kid', 'fakeLeo']), K = cast(kitchen, ['fakeMom']);
  const D = cast(school, ['jake', 'leo', 'kid']), N = cast(schoolN, ['jake', 'fakeLeo']);
  const C = cast(cls, ['jake', 'leo', 'teacher', 'mail', 'mayor', 'kid', 's1', 's2', 'nate', 'fakeLeo', 'fakeTeacher', 'fakeMayor']);
  const M = cast(dawnSt, ['jake', 'leo']), L = cast(living, ['jake', 'mom']);
  const glitch = (av, t, amt = 1) => { const f = Math.floor(t * 14); av.setFace(['creep', 'stare', 'scream', 'blank', 'creep', 'shock'][f % 6]); av.root.position.x += Math.sin(t * 97) * 0.18 * amt; av.head.rotation.z += Math.sin(t * 71) * 0.25 * amt; };

  // classroom staging. LEO_SEAT = front row, third desk. Copies line up in front of the door.
  const [LX, LZ] = seat(2, 0), JX = 6.3, JZ = -2.4, DOOR = [[13, -9.3], [9.6, -8.8], [16.4, -8.8]];
  const statues = (t, face = 'frozen', cheer = 0) => {
    const sit = (av, c, r, ff) => { const [x, z] = seat(c, r); av.reset().place(x, z, 0).sit(1.5).setFace(ff || face); if (cheer) { av.pose('cheer', cheer); av.jump(remap(Math.sin(t * 7 + x) * 0.5 + 0.5, 0, 1), 0.35); } };
    sit(C.s1, 0, 0); sit(C.kid, 1, 0); sit(C.mail, 0, 1); sit(C.s2, 1, 1); sit(C.mayor, 2, 1); sit(C.nate, 3, 1);
    C.teacher.reset().place(-13.5, -9.5, 0.3).setFace(face); if (cheer) C.teacher.pose('cheer', cheer); else C.teacher.pose({ aR: [70, 0] });
  };
  const leoSit = (face, t) => { C.leo.reset().place(LX, LZ, 0).sit(1.5).setFace(face); if (t !== undefined) C.leo.idle(t, 0.4); return C.leo; };
  const copies = (t, face = 'creep', who = 3) => { const av = [C.fakeLeo, C.fakeTeacher, C.fakeMayor]; av.forEach((a, i) => { if (i < who) a.reset().place(DOOR[i][0], DOOR[i][1], -0.35).setFace(face).idle(t, 0.2); }); return av; };
  const wideCls = (o = {}) => ({ pos: [1, 9.5, 19], look: [1, 3.6, -5], fov: 60, blur: 0.12, push: 0.02, ...o });

  // ───────── HOOK: night street, the clock, someone gets replaced
  shot({ line: 'In this town,', set: town, sfx: [['whoosh', 0]], cam: { pos: [2, 4.4, 24], look: [0, 6.4, 0], fov: 60, blur: 0.1, push: 0.02 },
    act(lt, c) { T.nate.reset().place(-3 + lt * 4.5, 3.5, Math.PI / 2).walk(c.t).setFace('grin'); T.teacher.reset().place(8, 1, -0.5).setFace('smile').idle(c.t); } });
  shot({ line: 'every night at midnight,', set: town, sfx: [['tick', 'every'], ['tick', 'night'], ['thud', 'midnight', 1.2]], cam: { pos: [-4.4, 7.4, 8.5], look: [-6, 9.6, 1.5], fov: 58, blur: 0.5, push: 0.06 },
    act(lt, c) { if (lt >= c.w('midnight')) { clockA.visible = false; clockB.visible = true; } } });
  shot({ line: 'someone gets replaced.', set: town, sfx: [['sparkle', 'replaced'], ['pop', 'replaced', 0.6]], cam: frame(2, 3, { size: 'medium', side: 10 }),
    act(lt, c) { const r = c.w('replaced'); T.nate.reset().place(2, 3, 0).idle(c.t).setFace(lt < r ? 'grin' : 'creep'); if (lt > r && lt < r + 0.4) glitch(T.nate, c.t, 0.8); T.sp.at(lt - r, [2, 0, 3]); } });

  // ───────── RECAP: last week mom, this week Leo
  shot({ line: 'Last week, it was my mom.', set: kitchen, sfx: [['pop', 'mom']], cam: frame(-3, -1, { size: 'close', side: -10, push: 0.05 }),
    act(lt, c) { K.fakeMom.reset().place(-3, -1, 0.15).setFace(lt < c.w('mom') ? 'stare' : 'creep'); if (lt > c.w('mom') + 0.25) glitch(K.fakeMom, c.t, 0.5); } });
  shot({ line: 'This week, it was my best friend Leo.', set: school, sfx: [['whoosh', 0, 0.6]], cam: frame(-1.9, 2, { size: 'medium', side: 12 }),
    act(lt, c) { D.leo.reset().place(-1.9, 2, 0.25).pose('wave', remap(lt, c.w('leo'), c.w('leo') + 0.15)).setFace(lt < c.w('leo') ? 'smile' : 'grin').idle(c.t); if (lt > c.w('leo')) D.leo.armR.rotation.z += Math.sin(c.t * 14) * 0.25; D.kid.reset().place(8 - lt * 2.5, -1.5, -Math.PI / 2).walk(c.t).setFace('smile'); } });
  shot({ line: 'I knew because he called me sweetie.', set: school, sfx: [['pop', 'sweetie']], cam: frame(-1.9, 2, { size: 'face', side: -8, low: 0.3, push: 0.06 }),
    act(lt, c) { const s = c.w('sweetie'); D.leo.reset().place(-1.9, 2, 0.1).setFace(lt < s ? 'neutral' : lt < s + 0.35 ? 'say' : 'creep'); if (lt > s && lt < s + 0.35) D.leo.talk(c.t, 0.5); } });
  shot({ line: 'Leo never says sweetie.', set: school, cam: frame(2, 2, { size: 'close', side: 16 }),
    act(lt, c) { D.jake.reset().place(2, 2, -0.3).setFace(lt < c.w('never') ? 'sus' : 'serious').idle(c.t, 0.5); D.q.at(lt - c.w('says'), D.jake, 1.4); } });

  // ───────── FOLLOWING HIM
  shot({ line: 'So that night, I snuck out at eleven fifty-nine', set: town, sfx: [['tick', 'eleven']], cam: { pos: [9, 4.2, 16], look: [2, 3.6, 3], fov: 60, blur: 0.2, push: 0, to: { pos: [3, 4.2, 15], look: [-3, 3.6, 3] }, ease: 'lin' },
    act(lt, c) { T.jake.reset().place(8 - lt * 3.2, 3.6, -Math.PI / 2).walk(c.t, 0.7, 26).setFace('serious'); T.jake.hip.rotation.x = 0.25; T.jake.hip.position.y -= 0.35; } });
  shot({ line: 'and followed him.', set: town, cam: { pos: [-2, 4.6, 17], look: [-8, 3.8, 3], fov: 60, blur: 0.2, push: 0.03 },
    act(lt, c) { T.fakeLeo.reset().place(-9 - lt * 2.2, 3.2, -Math.PI / 2).walk(c.t, 0.8).setFace('stare'); T.jake.reset().place(-2.5 - lt * 2.2, 4.2, -Math.PI / 2).walk(c.t, 0.7, 26).setFace('worried'); T.jake.hip.rotation.x = 0.25; T.jake.hip.position.y -= 0.35; } });
  shot({ line: 'He walked straight into our school.', set: schoolN, cam: { pos: [6, 5, 22], look: [0, 4.5, -4], fov: 60, blur: 0.12, push: 0.03 },
    act(lt, c) { const k = remap(lt, 0, c.d); N.fakeLeo.reset().place(0.4, 5 - k * 9.5, Math.PI).walk(c.t, 0.8).setFace('stare'); N.jake.reset().place(7, 8, -2.6).setFace('worried').idle(c.t); schoolN.doors(remap(lt, c.d * 0.35, c.d * 0.75)); } });
  shot({ line: 'The doors opened by themselves.', set: schoolN, sfx: [['whoosh', 'opened', 0.7]], cam: { pos: [0, 4.6, 6.5], look: [0, 4, -5.8], fov: 58, blur: 0.25, push: 0.04 },
    act(lt, c) { schoolN.doors(E.out(remap(lt, c.w('opened'), c.w('opened') + 0.6))); } });

  // ───────── THE CLASSROOM
  shot({ line: 'Inside, every classroom was full of people.', set: cls, sfx: [['whoosh', 0, 0.6]], cam: wideCls({ to: { pos: [1, 7.4, 15] }, ease: 'out' }),
    act(lt, c) { statues(c.t); leoSit('frozen'); } });
  shot({ line: 'My teacher.', set: cls, sfx: [['tick', 'teacher']], cam: frame(-13.5, -9.5, { size: 'close', side: 14, push: 0.05 }),
    act(lt, c) { statues(c.t); } });
  shot({ line: 'The mailman.', set: cls, sfx: [['tick', 'mailman']], cam: frame(...seat(0, 1), { size: 'close', side: -10, push: 0.05 }),
    act(lt, c) { statues(c.t); leoSit('frozen'); } });
  shot({ line: 'Even the mayor.', set: cls, sfx: [['tick', 'mayor'], ['pop', 'mayor', 0.5]], cam: frame(...seat(2, 1), { size: 'face', side: 8, push: 0.06 }),
    act(lt, c) { statues(c.t); leoSit('frozen'); } });
  shot({ line: 'They were all frozen like statues.', set: cls, cam: { pos: [-12, 6.5, 10], look: [0, 3.6, -5], fov: 60, blur: 0.15, push: 0, to: { pos: [12, 6.5, 10] }, ease: 'lin' },
    act(lt, c) { statues(c.t); leoSit('frozen'); C.jake.reset().place(-6 + lt * 3.5, 2.5, Math.PI / 2).walk(c.t, 0.6).setFace('worried'); C.jake.head.rotation.y = -0.6; } });
  shot({ line: 'And in the front row,', set: cls, cam: { pos: [3, 4.6, 9], look: [3, 3.8, -3], fov: 60, blur: 0.4, push: 0.04 },
    act(lt, c) { statues(c.t); leoSit('frozen'); } });
  shot({ line: 'there was the real Leo.', set: cls, sfx: [['pop', 'real', 0.7]], cam: frame(LX, LZ, { size: 'face', side: -6, push: 0.06 }),
    act(lt, c) { statues(c.t); leoSit('frozen'); } });
  shot({ line: 'I shook him and whispered, Leo, wake up!', set: cls, sfx: [['thud', 'shook', 0.6], ['pop', 'wake']], cam: frame(LX + 1.5, LZ, { size: 'medium', side: -22, dist: 1.1 }),
    act(lt, c) { statues(c.t); const l = leoSit('frozen'); if (lt > c.w('shook') && lt < c.w('whispered')) { l.root.position.x += Math.sin(c.t * 40) * 0.14; l.head.rotation.z = Math.sin(c.t * 34) * 0.12; }
      C.jake.reset().place(JX, JZ, -Math.PI / 2).pose('reach', 0.55).setFace(lt < c.w('leo') ? 'worried' : 'say').idle(c.t); if (lt > c.w('leo')) C.jake.talk(c.t); } });
  shot({ line: 'His eyes opened.', set: cls, sfx: [['pop', 'opened']], cam: frame(LX, LZ, { size: 'face', side: 10, push: 0.07 }),
    act(lt, c) { statues(c.t); leoSit(lt < c.w('opened') ? 'sleepy' : 'shock', c.t); } });
  shot({ line: 'He said, Jake, the copies are coming.', set: cls, cam: frame(LX, LZ, { size: 'close', side: -14 }),
    act(lt, c) { statues(c.t); leoSit(lt < c.w('jake') ? 'worried' : 'say', c.t).talk(c.t, lt > c.w('jake') ? 0.7 : 0); if (lt > c.w('copies')) C.leo.pose({ aR: [70, 0] }, remap(lt, c.w('copies'), c.w('copies') + 0.15)); } });
  shot({ line: 'I turned around.', set: cls, sfx: [['whoosh', 'turned', 0.6]], cam: frame(JX, JZ, { size: 'close', side: -8 }),
    act(lt, c) { statues(c.t); const k = E.out(remap(lt, c.w('turned'), c.w('turned') + 0.35)); C.jake.reset().place(JX, JZ, lerp(-Math.PI / 2, 0.15, k)).setFace(k < 1 ? 'worried' : 'shock').idle(c.t); } });
  shot({ line: 'The fake Leo was standing in the doorway.', set: cls, sfx: [['thud', 'doorway', 1.1]], cam: frame(13, -9.3, { size: 'full', side: 12, low: 0.12 }),
    act(lt, c) { copies(c.t, 'creep', 1); } });
  shot({ line: 'Then the fake teacher.', set: cls, sfx: [['pop', 'teacher']], cam: frame(12, -9, { size: 'full', side: 12, low: 0.12, dist: 1.15 }),
    act(lt, c) { copies(c.t, 'creep', lt < c.w('teacher') ? 1 : 2); C.puff.at(lt - c.w('teacher'), [9.6, 0, -8.8]); } });
  shot({ line: 'Then the fake mayor.', set: cls, sfx: [['pop', 'mayor']], cam: frame(14, -9, { size: 'wide', side: 10, low: 0.15, dist: 0.85 }),
    act(lt, c) { copies(c.t, 'creep', lt < c.w('mayor') ? 2 : 3); C.puff.at(lt - c.w('mayor'), [16.4, 0, -8.8]); } });
  shot({ line: 'All smiling.', set: cls, cam: frame(13, -9, { size: 'close', side: 4, low: 0.4, dist: 1.6, push: 0.07 }),
    act(lt, c) { copies(c.t, 'creep'); } });

  // ───────── THE QUESTION
  shot({ line: 'I needed a question only the real Leo would know.', set: cls, sfx: [['ding', 'question']], cam: frame(JX, JZ, { size: 'close', side: 16 }),
    act(lt, c) { statues(c.t); C.jake.reset().place(JX, JZ, 0.15).pose(lt < c.w('question') ? 'idle' : 'think', 0.8).setFace(lt < c.w('question') ? 'worried' : 'smirk').idle(c.t); C.bulb.at(lt - c.w('question'), C.jake); } });
  shot({ line: 'I pointed at both of them and asked,', set: cls, cam: { pos: [-2, 6, 9], look: [8, 3.6, -5.5], fov: 62, blur: 0.12, push: 0.02 },
    act(lt, c) { statues(c.t); leoSit('worried', c.t); copies(c.t, 'creep', 1); C.jake.reset().place(JX, JZ, 0.9).pose('point', remap(lt, c.w('pointed'), c.w('pointed') + 0.15)).setFace('serious').idle(c.t); } });
  shot({ line: 'What did we bury in the park in second grade?', set: cls, cam: frame(JX, JZ, { size: 'medium', side: -18, facing: 0.9 }),
    act(lt, c) { statues(c.t); C.jake.reset().place(JX, JZ, 0.9).pose('point').setFace('say').talk(c.t).idle(c.t); } });
  shot({ line: 'The real Leo said, A time capsule.', set: cls, sfx: [['ding', 'capsule', 0.6]], cam: frame(LX, LZ, { size: 'close', side: 12 }),
    act(lt, c) { statues(c.t); leoSit(lt < c.w('time') ? 'worried' : lt < c.w('capsule') + 0.4 ? 'say' : 'smile', c.t); if (lt > c.w('time') && lt < c.w('capsule') + 0.4) C.leo.talk(c.t, 0.7); } });
  shot({ line: 'The fake Leo froze.', set: cls, sfx: [['tick', 'froze']], cam: frame(13, -9.3, { size: 'close', side: -6, push: 0.07 }),
    act(lt, c) { copies(c.t, lt < c.w('froze') ? 'creep' : 'stare'); } });
  shot({ line: 'His face started glitching.', set: cls, sfx: [['tick', 'face'], ['tick', 'started'], ['tick', 'glitching'], ['pop', 'glitching', 0.6]], cam: frame(13, -9.3, { size: 'face', side: 10, push: 0.05 }),
    act(lt, c) { const [f] = copies(c.t, 'stare'); if (lt > c.w('glitching')) glitch(f, c.t); else if (lt > c.w('started')) glitch(f, c.t, 0.3); } });
  shot({ line: 'Then all the copies flickered, sparkled, and disappeared.', set: cls, sfx: [['tick', 'flickered'], ['sparkle', 'sparkled'], ['whoosh', 'disappeared'], ['pop', 'disappeared', 0.6]], cam: frame(14, -9, { size: 'wide', side: 10, low: 0.15, dist: 0.85 }),
    act(lt, c) { const tf = c.w('flickered'), ts = c.w('sparkled'), td = c.w('disappeared'), av = copies(c.t, lt < ts ? 'stare' : 'scream'), sps = [C.sp, C.sp2, C.sp3];
      av.forEach((a, i) => { if (lt > tf) glitch(a, c.t + i, 0.6); if (lt > tf && lt < td && Math.floor(c.t * 18 + i) % 3 === 0) a.root.visible = false; if (lt > ts) a.pose({ aL: [20, 70], aR: [20, 70] });
        sps[i].at(lt - ts - i * 0.06, [DOOR[i][0], 0, DOOR[i][1]]); const k = E.in(remap(lt, td, td + 0.3)); if (k >= 1) a.root.visible = false; else a.size(1 - k * 0.999); });
      C.puff.at(lt - td - 0.2, [13, 0, -9]); } });
  shot({ line: 'Everyone woke up and cheered.', set: cls, sfx: [['pop', 'woke'], ['sparkle', 'cheered', 0.6]], cam: wideCls({ pos: [1, 7.8, 16] }),
    act(lt, c) { const w = c.w('woke'), ch = c.w('cheered'); statues(c.t, lt < w ? 'frozen' : lt < ch ? 'wow' : 'grin', lt < ch ? 0 : remap(lt, ch, ch + 0.15));
      C.leo.reset().place(LX, LZ + (lt < ch ? 0 : 1.2), 0).setFace(lt < w ? 'smile' : 'grin'); if (lt < ch) C.leo.sit(1.5); else C.leo.pose('cheer', remap(lt, ch, ch + 0.15)).jump(remap(Math.sin(c.t * 7) * 0.5 + 0.5, 0, 1), 0.5);
      C.jake.reset().place(JX, JZ + 1, 0).setFace('grin').pose(lt < ch ? 'open' : 'cheer', lt < ch ? 1 : remap(lt, ch, ch + 0.15)).idle(c.t); } });

  // ───────── BUTTON: home at sunrise
  shot({ line: 'I walked home as the sun came up.', set: dawnSt, sfx: [['whoosh', 0, 0.6]], cam: { pos: [6, 4.4, 20], look: [0, 5.2, 2], fov: 60, blur: 0.15, push: 0.02 },
    act(lt, c) { M.jake.reset().place(-3 + lt * 2.4, 3.4, Math.PI / 2).walk(c.t, 0.8).setFace('happy'); } });
  shot({ line: 'Mom opened the door and said,', set: living, cam: frame(9.5, -2, { size: 'full', side: -22 }),
    act(lt, c) { L.mom.reset().place(8, -2.6, 0.9).pose('open', 0.6).setFace('smile').idle(c.t); L.jake.reset().place(10.5, -5 + remap(lt, 0, 0.8) * 2.4, -0.6).walk(c.t, lt < 0.8 ? 0.8 : 0).setFace('smile'); } });
  shot({ line: 'Welcome home, buddy.', set: living, sfx: [['ding', 'buddy', 0.5]], cam: frame(8, -2.6, { size: 'close', side: 30, facing: 0.9 }),
    act(lt, c) { L.mom.reset().place(8, -2.6, 0.9).pose('hug', 0.5).setFace(lt < c.w('buddy') + 0.35 ? 'say' : 'happy').idle(c.t); if (lt < c.w('buddy') + 0.35) L.mom.talk(c.t, 0.6); } });
  shot({ line: 'I smiled.', set: living, cam: frame(10.5, -2.6, { size: 'face', side: -24, facing: -0.6 }),
    act(lt, c) { L.jake.reset().place(10.5, -2.6, -0.6).setFace('happy').idle(c.t, 0.5); } });
  shot({ line: 'Then I heard her voice again, from the kitchen.', set: living, sfx: [['pop', 'voice'], ['whoosh', 'kitchen', 0.6]], cam: frame(10.5, -2.6, { size: 'close', side: -10, facing: -0.6 }),
    act(lt, c) { const v = c.w('voice'); L.jake.reset().place(10.5, -2.6, -0.6).setFace(lt < v ? 'happy' : 'shock').idle(c.t); if (lt > c.w('kitchen')) L.jake.head.rotation.y = 0.9 * E.out(remap(lt, c.w('kitchen'), c.w('kitchen') + 0.2)); L.bang.at(lt - v, L.jake, 2.5); } });
  shot({ line: 'Welcome home, sweetie.', set: kitchen, sfx: [['pop', 'sweetie'], ['thud', 'sweetie', 0.9]], cam: frame(-3, -1, { size: 'face', side: 6, low: 0.35, push: 0.06 }),
    act(lt, c) { const s = c.w('sweetie') + 0.3; K.fakeMom.reset().place(-3, -1, 0.1).setFace(lt < s ? 'say' : 'creep'); if (lt < s) K.fakeMom.talk(c.t, 0.5); } });
});
