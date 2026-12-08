// story.js: "In this town, every time someone says your name, you grow a little taller."
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import { start, shot, frame, LIGHTS } from './core.js';
import { makeAvatar, FACES } from './avatar.js';
import { SETS, room, TEX, door, sky, bookshelf, desk, chair } from './sets.js';
import { makeSparkles, makeBulb, makePuff, makeEmote, grow } from './fx.js';
import { remap, E, lerp, box, at, grp, sign } from './util.js';

LIGHTS.night = { amb: 0.8, hemi: 0.6, sun: 0.9, dir: [-6, 16, 8], sunColor: '#a9bcff', bg: '#16203a', exposure: 1.0 };
LIGHTS.lamp = { amb: 1.0, hemi: 0.7, sun: 1.0, dir: [8, 14, 10], sunColor: '#ffd9a0', bg: '#2a2236', exposure: 1.0 };

const MAXS = 0.72, TYS = 1.6, GIANT = 3.4, HUGE = 11;   // body scales: tiny Max, tall Tyler, Max past the roof, Max past the clouds
const poster = () => sign(['MY NAME', 'IS', 'MAX!'], 2.2, 2.8, { bg: '#ffe45c', fg: '#e8413c', border: '#e8413c' });

start(() => {
  // ── sets
  const town = SETS.street({ shops: [['BAKERY', '#f8c5c7', '#e84b6a'], ['TOYS', '#bfe3ff', '#2f7de1'], ['DINER', '#fff0b8', '#e8632b'], ['BOOKS', '#d6f2c4', '#2e9e59'], ['PETS', '#e4d0ff', '#7b3fc4']] });
  // posters on every shop wall (hidden until the night Max puts them up)
  const posters = grp(); for (let i = 0; i < 5; i++) for (const dx of [-5, 5]) posters.add(at(poster(), (i - 2) * 16.5 + dx, 4.2, -1.85));
  town.group.add(posters); town.reset = () => { posters.visible = true; };

  const night = SETS.street({ shops: [['BAKERY', '#c9a0a8', '#a83a52'], ['TOYS', '#9ab6d4', '#24609f'], ['DINER', '#d6c58e', '#b04e22'], ['BOOKS', '#a9c39a', '#22744a'], ['PETS', '#b7a6d3', '#5c2f93']] });
  night.light = 'night'; night.group.remove(night.group.children[0]); night.group.add(sky('#0a1434', '#33447e'));
  const nPosters = []; for (let i = 0; i < 5; i++) for (const dx of [-5, 5]) { const p = at(poster(), (i - 2) * 16.5 + dx, 4.2, -1.85); night.group.add(p); nPosters.push(p); }
  night.reset = () => nPosters.forEach(p => { p.visible = true; });

  const hall = SETS.hallway({ banner: 'GO\nTITANS!', poster: 'TYLER\n#1', posterBg: '#e8413c' });
  const cls = SETS.classroom({ board: ['ROLL CALL', 'Tyler ✓   Mia ✓   ???'] });
  const school = SETS.schoolFront({ name: 'BIG OAK SCHOOL' });
  const field = SETS.park(); field.group.add(at(sign(['GO', 'TYLER!'], 5, 3, { bg: '#e8413c', fg: '#fff' }), -2, 7, -9), at(box(0.3, 6, 0.3, '#ddd'), -4.6, 3, -9.2), at(box(0.3, 6, 0.3, '#ddd'), 0.6, 3, -9.2));

  const bed = SETS.bedroom({ poster: 'NOBODY\nKNOWS\nME', bed: '#2f7de1' }); bed.light = 'lamp';
  const deskPosters = grp(at(poster(), 9, 2.85, 3.2), at(poster(), 9.15, 2.9, 3.1), at(poster(), 9.3, 2.95, 3));
  deskPosters.children.forEach(p => { p.rotation.x = -Math.PI / 2; }); bed.group.add(deskPosters);
  const pile = grp(); for (let i = 0; i < 14; i++) { const p = poster(); p.rotation.set(-Math.PI / 2, 0, (i * 0.7) % 1.2 - 0.6); p.position.set(3 + (i % 4) * 1.1 - 1.6, 0.08 + i * 0.03, 4 + Math.floor(i / 4) * 0.9 - 1.2); pile.add(p); }
  bed.group.add(pile); bed.reset = () => { deskPosters.visible = true; pile.visible = true; };

  // ── cast: identical options in every set
  const OPT = {
    max: { seed: 1, skin: 'light', hair: 'messy', hairColor: '#d9a441', top: 'hoodie', topColor: '#f2b01e', bottom: 'jeans', bottomColor: '#4f79a7', height: MAXS },
    tyler: { seed: 2, skin: 'tan', hair: 'swoop', hairColor: '#2a1a10', top: 'jersey', topColor: '#e8413c', number: '1', bottom: 'shorts', bottomColor: '#15151a', height: TYS },
    teach: { seed: 3, skin: 'deep', hair: 'bob', hairColor: '#17110f', top: 'cardigan', topColor: '#2e9e59', inner: '#f4f1ea', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a4a6b', shoe: '#2a2a30', sole: '#111' },
    lady: { seed: 4, skin: 'fair', hair: 'long', hairColor: '#a0522d', top: 'sweater', topColor: '#7b3fc4', sleeves: 'long', bottom: 'skirt', bottomColor: '#22262b' },
    nate: { seed: 5, skin: 'brown', hair: 'buzz', hairColor: '#1b1210', top: 'vest', topColor: '#2f7de1', sleeves: 'long', bottom: 'cargo', bottomColor: '#5b5f44', shoe: '#6b4a2a' },
    kid: { seed: 6, skin: 'light', hair: 'spiky', hairColor: '#e8632b', top: 'stripes', topColor: '#f4f4f4', bottom: 'jeans', bottomColor: '#274b8f', height: 0.85 },
    girl: { seed: 7, skin: 'tan', hair: 'ponytail', hairColor: '#3b2414', top: 'tee', topColor: '#e0228c', bottom: 'shorts', bottomColor: '#2b3f6b', height: 0.88 },
  };
  const cast = set => {
    const c = {}; for (const [k, o] of Object.entries(OPT)) { c[k] = makeAvatar(o); set.group.add(c[k].root); }
    return { ...c, sp: makeSparkles(set.group), sp2: makeSparkles(set.group, 5), bulb: makeBulb(set.group), puff: makePuff(set.group), bang: makeEmote(set.group, '!'), q: makeEmote(set.group, '?', '#2f7de1'), heart: makeEmote(set.group, '♥', '#e0228c') };
  };
  const T = cast(town), N = cast(night), H = cast(hall), C = cast(cls), S = cast(school), F = cast(field), B = cast(bed);
  // every shot calls P() for each avatar it shows: reset + size + place (size is not reset by reset())
  const P = (av, x, z, ry = 0, s = av.o.height, y = 0) => av.reset().size(s).place(x, z, ry, y);
  const cheer = (av, t, ph = 0) => { av.pose('cheer'); av.armL.rotation.z += Math.sin(t * 9 + ph) * 0.2; av.armR.rotation.z -= Math.sin(t * 9 + ph) * 0.2; av.jump(Math.abs(Math.sin(t * 4.5 + ph)), 0.4); return av; };
  // a scale that pulses up a step on each listed word time (for chants): base + step per word heard, with a pop
  const steps = (lt, ts, base, step) => { let s = base; for (const t0 of ts) s += step * E.back(remap(lt, t0, t0 + 0.3)); return s; };

  // ───────── HOOK: the rule
  shot({ line: 'In this town,', set: town, sfx: [['whoosh', 0]], cam: { pos: [2, 4.4, 24], look: [0, 6.4, 0], fov: 60, blur: 0.1, push: 0.02 },
    act(lt, c) { posters.visible = false; P(T.nate, -3 + lt * 4.5, 3.5, Math.PI / 2).walk(c.t).setFace('smile'); P(T.lady, 8, 1, -0.5).setFace('smile').idle(c.t); P(T.kid, 3, 5, -0.4).setFace('grin').idle(c.t); } });
  shot({ line: 'every time someone says your name,', set: town, sfx: [['pop', 'name', 0.7]], cam: { pos: [0.3, 4.6, 13], look: [0, 4.1, 2], fov: 58, blur: 0.4 },
    act(lt, c) { posters.visible = false; P(T.lady, -2.3, 2, 0.5).pose('open', 0.6).setFace(lt < c.w('says') ? 'smile' : 'say').idle(c.t); if (lt > c.w('says')) T.lady.talk(c.t);
      P(T.nate, 2.3, 2, -0.5).setFace('smile').idle(c.t); } });
  shot({ line: 'you grow a little taller.', set: town, sfx: [['sparkle', 'grow'], ['rise', 'grow', 0.6]], cam: frame(2.3, 2, { size: 'full', side: -8 }),
    act(lt, c) { posters.visible = false; P(T.nate, 2.3, 2, -0.2).idle(c.t).setFace('smile'); if (!grow(T.nate, T.sp, lt, c.w('grow'), 1, 1.18, 'grin')) T.nate.pose('open', 0.4); } });
  shot({ line: "That's why famous people are giants.", set: town, sfx: [['thud', 'giants', 1.2]], cam: { pos: [3, 1.2, 22], look: [0, 11, 0], fov: 62, blur: 0.15, push: 0.03 },
    act(lt, c) { posters.visible = false; P(T.lady, 0, 1, 0, 2.6).pose('wave').setFace('grin').idle(c.t); T.lady.armR.rotation.z += Math.sin(c.t * 10) * 0.25;
      P(T.kid, -5, 6, 0.3).setFace('wow').pose('cheer'); P(T.girl, 5, 6.5, -0.3).setFace('wow').pose('cheer'); } });
  shot({ line: 'And nobody ever said my name.', set: town, sfx: [['sad', 'name', 0.6]], cam: { pos: [-6, 3.2, 14], look: [-4, 2.4, 3], fov: 58, blur: 0.5, push: 0.04 },
    act(lt, c) { posters.visible = false; P(T.max, -4, 3, 0.2).pose('slump').setFace('sad').idle(c.t, 0.5); P(T.nate, -12 + lt * 4, -0.5, Math.PI / 2, 1.18).walk(c.t).setFace('smile'); } });

  // ───────── MAX + TYLER
  shot({ line: 'My name is Max,', set: hall, cam: frame(2, 3, { size: 'medium', h: MAXS, side: 8 }),
    act(lt, c) { P(H.max, 2, 3, 0).pose('open').setFace(lt < c.w('max') ? 'smile' : 'grin').idle(c.t); if (lt > c.w('max')) { H.max.pose('wave', remap(lt, c.w('max'), c.w('max') + 0.15)); H.max.armR.rotation.z += Math.sin(c.t * 14) * 0.25; } } });
  shot({ line: 'and I was the smallest kid at school.', set: hall, sfx: [['boing', 'smallest', 0.6]], cam: { pos: [0, 4.5, 17], look: [0, 3.6, 2], fov: 58, blur: 0.2, push: 0.03 },
    act(lt, c) { P(H.kid, -4.5, 2, 0.2).setFace('smile').idle(c.t); P(H.girl, -1.8, 2.4, 0.1).setFace('grin').idle(c.t); P(H.nate, 4.6, 1.6, -0.2).setFace('smile').idle(c.t);
      P(H.max, 1.4, 3.6, 0).setFace(lt < c.w('smallest') ? 'neutral' : 'worried').idle(c.t); H.q.at(lt - c.w('smallest'), H.max, 1.6); } });
  shot({ line: 'Even my teacher called me, hey, you.', set: cls, cam: { pos: [1, 4.8, 15], look: [0, 4, 1], fov: 58, blur: 0.25, push: 0.03 },
    act(lt, c) { cls.desks.visible = false; P(C.teach, -3, 0.5, 0.4).pose('point', remap(lt, c.w('hey') - 0.1, c.w('hey') + 0.1)).setFace(lt < c.w('hey') ? 'neutral' : 'say').idle(c.t); if (lt > c.w('hey')) C.teach.talk(c.t);
      P(C.max, 3, 3.5, -0.5).setFace(lt < c.w('hey') ? 'smile' : 'sad').idle(c.t); } });
  shot({ line: 'The tallest kid was Tyler.', set: hall, sfx: [['whoosh', 'tyler', 0.6]], cam: { pos: [0.5, 1.2, 15], look: [0, 6.6, 1], fov: 60, blur: 0.2, push: 0.04 },
    act(lt, c) { P(H.tyler, 0, 1, 0).pose('hips').setFace(lt < c.w('tyler') ? 'smirk' : 'smug').idle(c.t); P(H.max, 3.5, 4, -0.4).setFace('worried').idle(c.t); } });
  shot({ line: 'Everyone chanted his name at every game.', set: field, sfx: [['whoosh', 0, 0.6]], cam: { pos: [0, 5, 22], look: [0, 5, 0], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { P(F.tyler, 0, -2, 0, 1.75).pose('flex').setFace('grin').idle(c.t); F.tyler.jump(Math.abs(Math.sin(c.t * 3)), 0.3);
      P(F.kid, -6, 4, 0.5).setFace('laugh'); cheer(F.kid, c.t); P(F.girl, -3, 6, 0.3).setFace('grin'); cheer(F.girl, c.t, 1); P(F.nate, 4, 5, -0.4).setFace('laugh'); cheer(F.nate, c.t, 2); P(F.lady, 7, 3.5, -0.6).setFace('grin'); cheer(F.lady, c.t, 3); } });
  shot({ line: 'Tyler! Tyler! Tyler!', set: field, sfx: [['pop', 0], ['pop', 'tyler', 0.6], ['rise', 0, 0.4]], cam: { pos: [0, 2.2, 20], look: [0, 8, -2], fov: 62, blur: 0.15, push: 0.02 },
    act(lt, c) { const ts = [c.w('tyler', 0), c.w('tyler', 1), c.w('tyler', 2)]; P(F.tyler, 0, -2, 0, steps(lt, ts, 1.75, 0.12)).pose('flex').setFace('grin').idle(c.t);
      P(F.kid, -5, 6, 0.5).setFace('laugh'); cheer(F.kid, c.t); P(F.girl, 4.5, 6.5, -0.3).setFace('grin'); cheer(F.girl, c.t, 1); for (const t0 of ts) F.sp.at(lt - t0, [0, 0, -2], 1.8); } });
  shot({ line: 'He was so tall he had to duck through doors.', set: hall, sfx: [['thud', 'duck', 0.8]], cam: { pos: [7, 4.6, 15], look: [2.7, 4.8, -2], fov: 58, blur: 0.2, push: 0.03 },
    act(lt, c) { const k = remap(lt, 0, c.d); const z = lerp(-6.5, 1.5, k), bend = Math.max(0, 1 - Math.abs(z + 5.4) / 2.2);
      P(H.tyler, 2.7, z, 0, 2.05).walk(c.t, 0.8).setFace(bend > 0.2 ? 'mad' : 'smug'); H.tyler.hip.rotation.x = bend * 0.55; } });
  shot({ line: 'One day, Tyler stepped right over me', set: hall, sfx: [['thud', 'stepped'], ['thud', 'over', 0.8]], cam: { pos: [3.5, 1.1, 9], look: [0, 3.2, 2], fov: 64, blur: 0.25, push: 0.02 },
    act(lt, c) { const k = remap(lt, c.w('stepped') - 0.3, c.d); P(H.max, 0.5, 2.6, 0.5).setFace(k < 0.3 ? 'neutral' : 'shock').idle(c.t); H.max.pose({ aL: [60, 30], aR: [60, 30] }, k > 0.3 ? 1 : 0);
      P(H.tyler, lerp(-7, 7, k), 2.2, Math.PI / 2, TYS).walk(c.t, 0.7, 55).setFace('smug'); } });
  shot({ line: 'and laughed.', set: hall, sfx: [['pop', 'laughed', 0.7]], cam: frame(4, 2, { size: 'close', h: TYS, side: -14, low: 0.3 }),
    act(lt, c) { P(H.tyler, 4, 2, -0.5).setFace('laugh').idle(c.t); H.tyler.hip.position.y += Math.abs(Math.sin(c.t * 14)) * 0.08; H.tyler.head.rotation.x = -0.2; } });
  shot({ line: 'He said, nobody will ever know your name, tiny.', set: hall, sfx: [['boing', 'tiny', 0.8]], cam: { pos: [-1.5, 4.8, 14], look: [0.5, 4.6, 2], fov: 58, blur: 0.3 },
    act(lt, c) { P(H.tyler, -1.5, 1.5, 0.6).pose('point', remap(lt, c.w('tiny') - 0.2, c.w('tiny'))).setFace(lt < c.w('tiny') ? 'say' : 'smug').idle(c.t); if (lt < c.w('tiny') + 0.2) H.tyler.talk(c.t);
      P(H.max, 3, 3, -0.7).setFace(lt < c.w('tiny') ? 'sad' : 'cry').idle(c.t); } });
  shot({ line: 'Everyone laughed with him.', set: hall, sfx: [['pop', 'laughed', 0.6]], cam: { pos: [0, 4.5, 17], look: [0, 3.8, 2], fov: 58, blur: 0.2, push: 0.03 },
    act(lt, c) { for (const [a, x, z, r] of [[H.kid, -5, 2, 0.3], [H.girl, -2.5, 1.5, 0.2], [H.nate, 4.5, 1.5, -0.3], [H.tyler, 1.2, 0.5, 0]]) { P(a, x, z, r).setFace('laugh').idle(c.t); a.hip.position.y += Math.abs(Math.sin(c.t * 13 + x)) * 0.07; }
      P(H.max, 1, 4.5, Math.PI * 0.9).setFace('cry').pose('slump').idle(c.t, 0.4); } });

  // ───────── THE PLAN
  shot({ line: 'That night, I had an idea.', set: bed, sfx: [['ding', 'idea']], cam: frame(3, 2.5, { size: 'close', h: MAXS, side: 12 }),
    act(lt, c) { pile.visible = false; deskPosters.visible = false; P(B.max, 3, 2.5, 0.2).setFace(lt < c.w('idea') ? 'sad' : 'grin').idle(c.t); if (lt > c.w('idea')) B.max.pose('think', remap(lt, c.w('idea'), c.w('idea') + 0.2)); B.bulb.at(lt - c.w('idea'), B.max); } });
  shot({ line: 'I made a poster with my name on it.', set: bed, sfx: [['pop', 'poster', 0.7]], cam: { pos: [8.4, 7.4, 6.2], look: [9, 2.9, 3.1], fov: 58, blur: 0.5, push: 0.03 },
    act(lt, c) { pile.visible = false; P(B.max, 12.2, 4.8, -Math.PI * 0.7, MAXS + 0.2).pose('reach', 0.4).setFace('smile'); B.max.armR.rotation.x += Math.sin(c.t * 16) * 0.15;
      deskPosters.children.forEach((p, i) => { p.visible = i === 0 && lt > c.w('poster') - 0.1; }); } });
  shot({ line: 'Then I made a hundred more.', set: bed, sfx: [['pop', 'hundred'], ['pop', 'more']], cam: { pos: [3.5, 6.2, 13], look: [3, 1.5, 3.5], fov: 58, blur: 0.3, push: 0.03 },
    act(lt, c) { const k = remap(lt, 0, c.w('more') + 0.3); pile.children.forEach((p, i) => { p.visible = i < Math.ceil(k * 14); });
      P(B.max, 6, 5, -0.6).pose('cheer', remap(lt, c.w('more'), c.w('more') + 0.2)).setFace(lt < c.w('more') ? 'smile' : 'grin').idle(c.t); } });
  shot({ line: 'I stuck them on every wall in town.', set: night, sfx: [['thud', 'stuck', 0.6], ['thud', 'every', 0.6], ['thud', 'wall', 0.6], ['thud', 'town', 0.6]], cam: { pos: [-14, 4.2, 14], look: [-12, 3.6, -1], fov: 60, blur: 0.2, push: 0, to: { pos: [4, 4.2, 14], look: [6, 3.6, -1] }, ease: 'lin' },
    act(lt, c) { const x = lerp(-19, 4.5, remap(lt, 0, c.d)); nPosters.forEach(p => { p.visible = p.position.x < x - 0.5; }); P(N.max, x, 0.4, Math.PI / 2).run(c.t).setFace('grin'); } });
  shot({ line: 'It took me all night.', set: night, sfx: [['tick', 'all'], ['tick', 'night']], cam: frame(6, 0.6, { size: 'close', h: MAXS, side: -14 }),
    act(lt, c) { P(N.max, 6, 0.6, -0.3).pose('slump').setFace('sleepy').idle(c.t); N.max.hip.position.y += Math.sin(c.t * 2) * 0.04; } });

  // ───────── THE NEXT MORNING
  shot({ line: 'The next morning, people started reading them out loud.', set: town, sfx: [['whoosh', 0, 0.6]], cam: { pos: [-6, 4.6, 16], look: [-8, 4, -1], fov: 60, blur: 0.2, push: 0.03 },
    act(lt, c) { P(T.lady, -13, 1, Math.PI * 0.95).setFace('wow').idle(c.t); P(T.nate, -3, 1, Math.PI * 1.05, 1.18).setFace(lt < c.w('reading') ? 'neutral' : 'say').idle(c.t); if (lt > c.w('reading')) T.nate.talk(c.t);
      P(T.kid, -8, 4, Math.PI).setFace('wow').idle(c.t); } });
  shot({ line: "Max? Who's Max?", set: town, sfx: [['pop', 0, 0.6]], cam: frame(-3, 1, { size: 'close', h: 1.18, side: 0, facing: Math.PI * 0.05 }),
    act(lt, c) { P(T.nate, -3, 1, 0.1, 1.18).pose('shrug').setFace('say').talk(c.t).idle(c.t); T.q.at(lt - c.w(1), T.nate, 2); } });
  shot({ line: 'Then someone else said it. And another.', set: town, sfx: [['pop', 'said', 0.6], ['pop', 'another', 0.6]], cam: { pos: [-3, 4.6, 16], look: [-4, 4, 0], fov: 60, blur: 0.2, push: 0.03 },
    act(lt, c) { P(T.lady, -9, 1.5, 0.4).setFace(lt < c.w('said') ? 'neutral' : 'say').idle(c.t); if (lt > c.w('said')) T.lady.talk(c.t);
      P(T.kid, 1, 2.5, -0.4).setFace(lt < c.w('another') ? 'neutral' : 'say').idle(c.t); if (lt > c.w('another')) { T.kid.talk(c.t); T.kid.pose('point'); } P(T.nate, -4, 0.5, 0, 1.18).setFace('wow').idle(c.t); } });
  shot({ line: 'I grew a little.', set: town, sfx: [['sparkle', 'grew'], ['rise', 'grew', 0.5]], cam: frame(2, 3, { size: 'full', h: 1, side: 8 }),
    act(lt, c) { P(T.max, 2, 3, 0).setFace('smile').idle(c.t); grow(T.max, T.sp, lt, c.w('grew'), MAXS, 0.88, 'wow'); } });
  shot({ line: 'Then a lot.', set: town, sfx: [['sparkle', 'lot'], ['rise', 'lot', 0.7]], cam: frame(2, 3, { size: 'full', h: 1.3, side: -6, low: 0.3 }),
    act(lt, c) { P(T.max, 2, 3, 0).idle(c.t); grow(T.max, T.sp, lt, c.w('lot'), 0.88, 1.25, 'grin'); } });
  shot({ line: 'By lunch, I was taller than my teacher.', set: school, sfx: [['ding', 'taller', 0.5]], cam: { pos: [0, 4.6, 19], look: [0, 4.8, 3], fov: 58, blur: 0.2, push: 0.03 },
    act(lt, c) { P(S.teach, -2.2, 3, 0.4).setFace(lt < c.w('taller') ? 'neutral' : 'shock').idle(c.t); S.teach.head.rotation.x = -0.15; P(S.max, 2.2, 3, -0.4, 1.3).setFace('grin').pose('hips').idle(c.t); } });
  shot({ line: 'By the end of the day, I was taller than Tyler.', set: school, sfx: [['sparkle', 'taller'], ['rise', 'taller', 0.5]], cam: { pos: [0, 2.6, 24], look: [0, 6.4, 3], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { P(S.tyler, -2.8, 3, 0.4, TYS).setFace(lt < c.w('taller') ? 'smug' : 'shock').idle(c.t); S.tyler.head.rotation.x = -0.25 * remap(lt, c.w('taller'), c.w('taller') + 0.3);
      P(S.max, 2.6, 3, -0.4).setFace('grin').idle(c.t); grow(S.max, S.sp, lt, c.w('taller'), 1.3, 1.85, 'grin'); } });
  shot({ line: 'Everyone was chanting my name.', set: school, cam: { pos: [0, 3, 30], look: [0, 6, 2], fov: 60, blur: 0.1, push: 0.03 },
    act(lt, c) { P(S.max, 0, -1, 0, 1.95).pose('wave').setFace('grin').idle(c.t); S.max.armR.rotation.z += Math.sin(c.t * 10) * 0.25;
      P(S.kid, -7, 6, 0.5).setFace('laugh'); cheer(S.kid, c.t); P(S.girl, -3.5, 8, 0.2).setFace('grin'); cheer(S.girl, c.t, 1); P(S.nate, 4, 7, -0.3).setFace('laugh'); cheer(S.nate, c.t, 2); P(S.lady, 8, 5, -0.6).setFace('grin'); cheer(S.lady, c.t, 3); P(S.teach, 11, 7, -0.6).setFace('grin'); cheer(S.teach, c.t, 4); } });
  shot({ line: 'Max! Max! Max!', set: school, sfx: [['pop', 0], ['pop', 'max', 0.6], ['rise', 0, 0.5]], cam: { pos: [0, 1.4, 26], look: [0, 10, 0], fov: 62, blur: 0.1, push: 0.02 },
    act(lt, c) { const ts = [c.w('max', 0), c.w('max', 1), c.w('max', 2)]; P(S.max, 0, -1, 0, steps(lt, ts, 1.95, 0.25)).pose('cheer').setFace('laugh').idle(c.t); for (const t0 of ts) S.sp.at(lt - t0, [0, 0, -1], 2.5);
      P(S.kid, -5, 9, 0.4).setFace('laugh'); cheer(S.kid, c.t); P(S.girl, 5, 9.5, -0.3).setFace('grin'); cheer(S.girl, c.t, 1); } });

  // ───────── TOO BIG
  shot({ line: "But I couldn't stop growing.", set: school, sfx: [['rise', 'stop'], ['sparkle', 'growing']], cam: { pos: [0, 5, 46], look: [0, 12, 0], fov: 60, blur: 0.05, push: 0.02 },
    act(lt, c) { P(S.max, 0, 0, 0, lerp(2.7, GIANT, E.inOut(remap(lt, c.w('stop'), c.d)))).setFace(lt < c.w('stop') ? 'grin' : 'worried').pose({ aL: [40, 40], aR: [40, 40] }).idle(c.t); S.sp.at(lt - c.w('growing'), [0, 0, 0], GIANT); } });
  shot({ line: 'I grew past the roof.', set: school, sfx: [['thud', 'roof', 1.2]], cam: { pos: [6, 3, 52], look: [0, 16, -6], fov: 62, blur: 0.05, push: 0.02 },
    act(lt, c) { P(S.max, 0, -3, 0, lerp(GIANT, 5, E.out(remap(lt, 0, c.d)))).setFace('shock').pose({ aL: [60, 50], aR: [60, 50] }).idle(c.t);
      P(S.kid, -6, 12, 0.3).setFace('shock'); P(S.girl, 7, 13, -0.3).setFace('scream'); } });
  shot({ line: 'Past the clouds.', set: school, sfx: [['whoosh', 0], ['rise', 0, 0.8]], cam: { pos: [0, 2, 40], look: [0, 30, -4], fov: 70, blur: 0.05, push: 0, to: { look: [0, 58, -6] } },
    act(lt, c) { P(S.max, 0, -3, 0, lerp(5, HUGE, E.inOut(remap(lt, 0, c.d * 0.9)))).setFace('scream').pose({ aL: [20, 70], aR: [20, 70] }); } });
  shot({ line: 'The whole town looked like a toy.', set: school, sfx: [['whoosh', 'whole', 0.6]], cam: { pos: [0, HUGE * 4.6, 6], look: [0, 0, 10], fov: 64, blur: 0.05, push: 0.03 },
    act(lt, c) { for (const [a, x, z] of [[S.kid, -5, 10], [S.girl, -2, 12], [S.nate, 2, 11], [S.lady, 5, 9], [S.tyler, 0, 14], [S.teach, 8, 13]]) { P(a, x, z, Math.PI).pose('cheer').setFace('grin'); cheer(a, c.t, x); } } });
  shot({ line: 'I yelled, stop saying my name!', set: school, sfx: [['thud', 'stop', 1.3]], cam: { pos: [0, HUGE * 4.3, 26], look: [0, HUGE * 4.6, -3], fov: 60, blur: 0.1, push: 0.04 },
    act(lt, c) { P(S.max, 0, -3, 0, HUGE).pose('open').setFace(lt < c.w('stop') ? 'worried' : 'angry').idle(c.t); if (lt > c.w('stop')) S.max.talk(c.t, 1.5); } });
  shot({ line: 'But that only made them say it louder.', set: school, sfx: [['pop', 'louder'], ['pop', 'louder', 0.6]], cam: { pos: [0, 4.5, 20], look: [0, 3.6, 6], fov: 60, blur: 0.25, push: 0.04 },
    act(lt, c) { P(S.kid, -4.5, 6, 0).setFace('laugh'); cheer(S.kid, c.t); P(S.girl, -1.4, 7, 0).setFace(lt < c.w('louder') ? 'grin' : 'laugh'); cheer(S.girl, c.t, 1); P(S.nate, 1.8, 6.5, 0).setFace('laugh'); cheer(S.nate, c.t, 2); P(S.lady, 4.8, 5.5, 0).setFace('grin'); cheer(S.lady, c.t, 3);
      for (const a of [S.kid, S.girl, S.nate, S.lady]) a.head.rotation.x = -0.5; } });

  // ───────── THE TURN
  shot({ line: 'Then Tyler looked up at me,', set: school, cam: frame(2, 6, { size: 'medium', h: TYS, side: 18, low: 0.3, y: 0.4 }),
    act(lt, c) { P(S.tyler, 2, 6, 0.3, TYS).setFace('neutral').idle(c.t, 0.5); S.tyler.head.rotation.x = -0.6 * E.out(remap(lt, c.w('looked'), c.w('looked') + 0.4)); } });
  shot({ line: 'and for the first time, he looked scared.', set: school, sfx: [['sad', 'scared', 0.6]], cam: frame(2, 6, { size: 'close', h: TYS, side: -10, low: 0.2, y: 0.8, push: 0.05 }),
    act(lt, c) { P(S.tyler, 2, 6, 0.1, TYS).setFace(lt < c.w('scared') ? 'worried' : 'cry').idle(c.t, 0.3); S.tyler.head.rotation.x = -0.45; } });
  shot({ line: "He whispered, Max, I'm sorry.", set: school, cam: frame(2, 6, { size: 'close', h: TYS, side: 12, low: 0.2, y: 0.8 }),
    act(lt, c) { P(S.tyler, 2, 6, 0.2, TYS).pose('shy').setFace(lt < c.w('max') ? 'sad' : 'say').idle(c.t, 0.3); S.tyler.head.rotation.x = -0.4; if (lt > c.w('max')) S.tyler.talk(c.t, 0.5); } });
  shot({ line: 'And something weird happened.', set: school, sfx: [['tick', 'something'], ['tick', 'weird']], cam: { pos: [0, HUGE * 4.3, 26], look: [0, HUGE * 4.6, -3], fov: 60, blur: 0.1, push: 0.06 },
    act(lt, c) { P(S.max, 0, -3, 0, HUGE).setFace(lt < c.w('weird') ? 'sad' : 'wow').idle(c.t); } });
  shot({ line: 'I shrank.', set: school, sfx: [['fall', 'shrank'], ['sparkle', 'shrank', 0.6]], cam: { pos: [0, 4, 52], look: [0, 18, -3], fov: 66, blur: 0.05, push: 0 },
    act(lt, c) { const k = E.inOut(remap(lt, c.w('shrank'), c.d)); P(S.max, 0, -3, 0, lerp(HUGE, 4.4, k)).setFace('wow').idle(c.t); } });
  shot({ line: 'Just a little.', set: school, sfx: [['fall', 'little', 0.5]], cam: { pos: [0, 4, 52], look: [0, 18, -3], fov: 66, blur: 0.05, push: 0.02 },
    act(lt, c) { P(S.max, 0, -3, 0, lerp(4.4, 4, remap(lt, 0, c.d))).pose('shrug').setFace('wow').idle(c.t); } });
  shot({ line: 'Turns out, a name said with sorry works the other way.', set: school, sfx: [['fall', 'sorry', 0.6], ['ding', 'way', 0.5]], cam: { pos: [0, 4, 40], look: [0, 10, -3], fov: 60, blur: 0.08, push: 0.02 },
    act(lt, c) { P(S.max, 0, -3, 0, lerp(4, 2.2, E.out(remap(lt, c.w('sorry'), c.d)))).pose('shrug').setFace('smile').idle(c.t); } });
  shot({ line: 'So one by one, everyone said sorry,', set: school, sfx: [['fall', 'one'], ['fall', 'everyone', 0.8], ['fall', 'sorry', 0.6]], cam: { pos: [0, 4.6, 26], look: [0, 4.6, 3], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { const xs = [-6, -3, 3, 6], who = [S.kid, S.girl, S.nate, S.lady], ts = [c.w('one'), c.w('one', 1), c.w('everyone'), c.w('sorry')];
      who.forEach((a, i) => { P(a, xs[i], 6 + (i % 2), Math.PI).setFace('sad'); if (lt > ts[i]) a.pose('shy'); });
      P(S.max, 0, 0, 0, steps(lt, ts, 2.2, -0.3)).setFace('smile').idle(c.t); } });
  shot({ line: 'and I came back down.', set: school, sfx: [['whoosh', 'down', 0.6], ['thud', 'down', 0.7]], cam: frame(0, 2, { size: 'full', side: 6 }),
    act(lt, c) { const k = E.inOut(remap(lt, 0, c.w('down') + 0.2)); P(S.max, 0, 2, 0, lerp(1.0, MAXS + 0.06, k)).setFace(k < 1 ? 'wow' : 'grin').idle(c.t); S.puff.at(lt - c.w('down'), [0, 0, 2]); } });
  shot({ line: 'Right back to my normal size.', set: school, sfx: [['ding', 'normal', 0.6]], cam: frame(0, 2, { size: 'medium', h: MAXS, side: -10 }),
    act(lt, c) { P(S.max, 0, 2, 0, MAXS + 0.06).pose('open').setFace('grin').idle(c.t); } });

  // ───────── BUTTON: Tyler alone
  shot({ line: 'The next day, I saw Tyler sitting alone.', set: field, sfx: [['whoosh', 0, 0.6]], cam: { pos: [-5, 5.6, 16], look: [-6, 4.6, -1.4], fov: 58, blur: 0.3, push: 0.03 },
    act(lt, c) { P(F.tyler, -7, -1.4, 0, TYS).sit(1.4 / TYS).pose('slump', 0.7).setFace('sad').idle(c.t, 0.4); P(F.max, 4 - lt * 2.5, 3, -Math.PI / 2).walk(c.t).setFace('neutral'); } });
  shot({ line: 'Nobody was chanting his name anymore.', set: field, cam: { pos: [3, 5, 20], look: [-2, 4, -3], fov: 60, blur: 0.2, push: 0.02 },
    act(lt, c) { P(F.tyler, -7, -1.4, 0, TYS).sit(1.4 / TYS).pose('slump', 0.7).setFace('sad').idle(c.t, 0.4); P(F.kid, 6 + lt * 3, 4, Math.PI / 2).walk(c.t).setFace('smile'); P(F.girl, 3 + lt * 3, 5, Math.PI / 2).walk(c.t).setFace('smile'); } });
  shot({ line: 'So I walked up to him and said, hey, Tyler.', set: field, cam: { pos: [-3, 5, 13], look: [-5.5, 4.4, -0.5], fov: 58, blur: 0.35 },
    act(lt, c) { P(F.tyler, -7, -1.4, 0.5, TYS).sit(1.4 / TYS).setFace(lt < c.w('tyler') ? 'sad' : 'wow').idle(c.t, 0.4); if (lt < c.w('tyler')) F.tyler.pose('slump', 0.7);
      const k = remap(lt, 0, c.w('said')); P(F.max, lerp(-1, -3.6, k), lerp(2, 0.6, k), -Math.PI * 0.62).setFace(lt < c.w('hey') ? 'neutral' : 'smile').idle(c.t); if (k < 1) F.max.walk(c.t); else F.max.pose('wave'); } });
  shot({ line: 'He grew a little.', set: field, sfx: [['sparkle', 'grew'], ['rise', 'grew', 0.5]], cam: frame(-7, -1.4, { size: 'medium', h: TYS, side: 12 }),
    act(lt, c) { P(F.tyler, -7, -1.4, 0.3).setFace('wow').idle(c.t, 0.4); grow(F.tyler, F.sp, lt, c.w('grew'), TYS, TYS * 1.08, 'wow'); const sc = F.tyler.root.scale.x; F.tyler.sit(1.4 / sc); F.tyler.idle(c.t, 0.4); } });
  shot({ line: 'And he smiled.', set: field, sfx: [['ding', 'smiled', 0.6]], cam: { pos: [-4.5, 5.8, 14], look: [-5.4, 5, -0.6], fov: 58, blur: 0.4, push: 0.04 },
    act(lt, c) { P(F.tyler, -7, -1.4, 0.5, TYS * 1.08).sit(1.4 / TYS / 1.08).setFace(lt < c.w('smiled') ? 'wow' : 'grin').idle(c.t, 0.4); P(F.max, -3.6, 0.6, -Math.PI * 0.62).setFace('grin').idle(c.t); F.heart.at(lt - c.w('smiled'), F.tyler, 2); } });
  shot({ line: 'Then he said, thanks, Max.', set: field, cam: frame(-7, -1.4, { size: 'medium', h: TYS * 1.08, y: -1.2, side: 16 }),
    act(lt, c) { P(F.tyler, -7, -1.4, 0.4, TYS * 1.08).sit(1.4 / TYS / 1.08).setFace(lt < c.w('thanks') ? 'smile' : 'talk').idle(c.t, 0.4); if (lt > c.w('thanks')) F.tyler.talk(c.t, 0.6); } });
  shot({ line: 'And we both grew a little.', set: field, sfx: [['sparkle', 'grew'], ['rise', 'grew', 0.6], ['ding', 'little', 0.5]], cam: { pos: [-4.5, 5.4, 16], look: [-5.2, 4.8, -0.4], fov: 58, blur: 0.3, push: 0.03 },
    act(lt, c) { P(F.tyler, -7, -1.4, 0.5).setFace('grin'); grow(F.tyler, F.sp, lt, c.w('grew'), TYS * 1.08, TYS * 1.16, 'grin'); const sc = F.tyler.root.scale.x; F.tyler.sit(1.4 / sc).idle(c.t, 0.4);
      P(F.max, -3.6, 0.6, -Math.PI * 0.62).idle(c.t); grow(F.max, F.sp2, lt, c.w('grew') + 0.1, MAXS, MAXS * 1.1, 'grin'); } });
});
