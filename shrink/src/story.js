// story.js: "In this town, every time someone is mean to you, you shrink."
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import { start, shot, frame } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, tray } from './sets.js';
import { makeSparkles, makeBulb, makePuff, makeEmote, grow } from './fx.js';
import { remap, E, lerp, at } from './util.js';

start(() => {
  // ── sets
  const town = SETS.street();
  const front = SETS.schoolFront({ name: 'PINE VALLEY SCHOOL' });
  const hall = SETS.hallway({ banner: 'BE\nKIND!', bannerBg: '#2e9e59', poster: 'NEW\nYEAR!' });
  const caf = SETS.cafeteria({ menu: 'FRIDAY: TACOS!' });
  const lunchTray = tray(); caf.group.add(at(lunchTray, 0, 2.84, 6.4));
  const cls = SETS.classroom({ board: ['BE NICE', 'TO EACH OTHER :)'] });
  cls.reset = () => { cls.desks.visible = false; };

  // ── cast: identical options in every set. Sizes are set in every shot (reset() keeps scale).
  const OPT = {
    max: { seed: 1, skin: 'light', hair: 'short', hairColor: '#5a3820', top: 'tee', topColor: '#2f7de1', bottom: 'jeans', bottomColor: '#3a4f7a', shoe: '#ffd21e', sole: '#e09a00' },
    tyler: { seed: 2, skin: 'tan', hair: 'buzz', hairColor: '#2a1a10', top: 'hoodie', topColor: '#e8413c', sleeves: 'long', bottom: 'joggers', bottomColor: '#22262b', shoe: '#17181c', sole: '#fff' },
    lily: { seed: 3, skin: 'deep', hair: 'long', hairColor: '#17110f', top: 'sweater', topColor: '#ff7aa8', sleeves: 'long', bottom: 'skirt', bottomColor: '#5b3fa0' },
    nate: { seed: 4, skin: 'brown', hair: 'dreads', hairColor: '#1b1210', top: 'vest', topColor: '#f2b01e', sleeves: 'long', bottom: 'cargo', bottomColor: '#5b5f44', shoe: '#6b4a2a' },
    kid: { seed: 5, skin: 'light', hair: 'spiky', hairColor: '#e8632b', top: 'stripes', topColor: '#f4f4f4', bottom: 'jeans', bottomColor: '#274b8f' },
    teach: { seed: 6, skin: 'fair', hair: 'bob', hairColor: '#7a4a2e', top: 'cardigan', topColor: '#2e9e59', inner: '#fff', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a3d48', shoe: '#2a2a30', sole: '#111', glasses: true },
    newb: { seed: 7, skin: 'fair', hair: 'spiky', hairColor: '#f2d35a', top: 'zip', topColor: '#7b3fc4', sleeves: 'long', bottom: 'shorts', bottomColor: '#2a2a30', shoe: '#ff3b9a', sole: '#fff' },
  };
  const cast = set => {
    const c = {}; for (const [k, o] of Object.entries(OPT)) { c[k] = makeAvatar(o); set.group.add(c[k].root); }
    return { ...c, sp: makeSparkles(set.group, 1), sp2: makeSparkles(set.group, 2), sp3: makeSparkles(set.group, 3), sp4: makeSparkles(set.group, 4),
      bulb: makeBulb(set.group), puff: makePuff(set.group), bang: makeEmote(set.group, '!'), q: makeEmote(set.group, '?', '#2f7de1'), heart: makeEmote(set.group, '♥', '#ff3b7a'), hah: makeEmote(set.group, 'HA!', '#e8632b') };
  };
  const T = cast(town), F = cast(front), H = cast(hall), C = cast(caf), K = cast(cls);
  // put(av, x, z, ry, size, y): reset + scale + place in one call
  const put = (av, x, z, ry = 0, s = 1, y = 0) => av.reset().size(s).place(x, z, ry, y);
  const TY = 1.6, TY2 = 1.8, TY3 = 2.0;   // Tyler: big, bigger, biggest

  // ───────── HOOK: the rule
  shot({ line: 'In this town,', set: town, sfx: [['whoosh', 0]], cam: { pos: [3, 5, 26], look: [0, 6.5, 0], fov: 60, blur: 0.1, push: 0.025 },
    act(lt, c) { put(T.nate, -6 + lt * 3, 3.5, Math.PI / 2).walk(c.t).setFace('grin'); put(T.lily, 7, 2, -0.4).setFace('smile').idle(c.t); put(T.kid, 2, 4, 0).setFace('happy').idle(c.t); } });
  shot({ line: 'every time someone is mean to you,', set: town, sfx: [['pop', 'mean']], cam: frame(0, 3.5, { size: 'full', side: 10 }),
    act(lt, c) { put(T.nate, -2.6, 3.5, 0.9).setFace(lt < c.w('mean') ? 'smirk' : 'laugh').idle(c.t); if (lt > c.w('mean')) { T.nate.pose('point', remap(lt, c.w('mean'), c.w('mean') + 0.15)); T.hah.at(lt - c.w('mean'), T.nate, 2); }
      put(T.kid, 2.4, 3.5, -0.7).setFace(lt < c.w('mean') ? 'smile' : 'sad').idle(c.t); } });
  shot({ line: 'you shrink.', set: town, sfx: [['fall', 'shrink'], ['pop', 'shrink', 0.6]], cam: frame(2.4, 3.5, { size: 'full', side: -6, low: 0.05 }),
    act(lt, c) { put(T.kid, 2.4, 3.5, -0.2).idle(c.t); grow(T.kid, T.sp, lt, c.w('shrink'), 1, 0.5, 'sad'); } });
  shot({ line: 'And every time someone is nice to you,', set: town, sfx: [['ding', 'nice', 0.6]], cam: frame(1, 3.5, { size: 'full', side: 8 }),
    act(lt, c) { put(T.lily, -1.8, 3.5, 0.8).pose('wave', 0.9).setFace(lt < c.w('nice') ? 'smile' : 'happy').idle(c.t); T.lily.armR.rotation.z += Math.sin(c.t * 12) * 0.2; T.heart.at(lt - c.w('nice'), T.lily, 1.6);
      put(T.kid, 2.4, 3.5, -0.6, 0.5).setFace(lt < c.w('nice') ? 'sad' : 'cute').idle(c.t); } });
  shot({ line: 'you grow.', set: town, sfx: [['rise', 'grow'], ['sparkle', 'grow']], cam: frame(2.4, 3.5, { size: 'full', side: 6, low: 0.2 }),
    act(lt, c) { put(T.kid, 2.4, 3.5, -0.1).idle(c.t); if (!grow(T.kid, T.sp, lt, c.w('grow'), 0.5, 1.05, 'grin')) T.kid.setFace('cute'); } });

  // ───────── MAX MEETS TYLER
  shot({ line: 'My name is Max,', set: front, cam: frame(2, 3, { size: 'medium', side: 8 }),
    act(lt, c) { put(F.max, 2, 3, 0).pose('open').setFace(lt < c.w('max') ? 'smile' : 'grin').idle(c.t); if (lt > c.w('max')) { F.max.pose('wave', remap(lt, c.w('max'), c.w('max') + 0.15)); F.max.armR.rotation.z += Math.sin(c.t * 14) * 0.25; } } });
  shot({ line: 'and on my first day at a new school,', set: front, sfx: [['whoosh', 0, 0.6]], cam: { pos: [3, 5, 22], look: [0, 7, -2], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { put(F.max, 1, 6 - lt * 2.4, Math.PI).walk(c.t).setFace('smile'); put(F.kid, -8 + lt * 2, 1, Math.PI * 0.7).walk(c.t).setFace('happy'); put(F.lily, 9, 0, -0.6).idle(c.t).setFace('smile'); } });
  shot({ line: 'I met Tyler.', set: hall, sfx: [['thud', 'tyler', 1.3]], cam: frame(0, 0, { size: 'full', h: TY, side: -10, low: 0.35 }),
    act(lt, c) { put(H.tyler, 0, 0, 0.05, TY).setFace(lt < c.w('tyler') ? 'serious' : 'smug').pose('hips').idle(c.t, 0.4); } });
  shot({ line: 'Tyler was the biggest kid I had ever seen.', set: hall, cam: { pos: [1.5, 5.2, 20], look: [1.5, 5.4, 0], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { put(H.tyler, -2, 0, 0.3, TY).pose('hips').setFace('smug').idle(c.t, 0.4); put(H.max, 4.5, 2, -0.6).setFace(lt < c.w('biggest') ? 'neutral' : 'shock').idle(c.t); H.bang.at(lt - c.w('biggest'), H.max, 1.2); } });
  shot({ line: 'He was taller than the teachers.', set: hall, sfx: [['boing', 'taller', 0.6]], cam: { pos: [0, 6, 18], look: [0, 6.2, 0], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { put(H.teach, -2.6, 0.5, 0.5, 1.15).setFace('worried').idle(c.t); H.teach.pose({ head: [-24, 22, 0] }); put(H.tyler, 2.4, 0, -0.3, 1.7).pose('hips').setFace('smug').idle(c.t, 0.4); } });
  shot({ line: 'He walked right up to me and said,', set: hall, sfx: [['thud', 'walked', 0.7], ['thud', 'right', 0.7], ['thud', 'up', 0.7]], cam: { pos: [9, 4.5, 14], look: [2, 5.5, 0], fov: 60, blur: 0.2, push: 0.02 },
    act(lt, c) { const k = remap(lt, 0, c.w('me')); put(H.tyler, lerp(-6, 1, k), 0.5, Math.PI / 2 * (1 - k) + 0.5 * k, TY).setFace('smug'); if (k < 1) H.tyler.walk(c.t, 0.7); else H.tyler.pose('hips').idle(c.t);
      put(H.max, 4.6, 1.2, -1.2).setFace('worried').idle(c.t); } });
  shot({ line: 'Nice shoes, loser.', set: hall, sfx: [['pop', 'loser']], cam: { pos: [3.6, 4.4, 10.5], look: [1, 7, 0.5], fov: 58, blur: 0.5, push: 0.03 },
    act(lt, c) { put(H.tyler, 1, 0.5, 0.5, TY).pose('point').setFace(lt < c.w('loser') ? 'smug' : 'smirk').talk(c.t, 0.6); H.tyler.head.rotation.x += 0.3; } });
  shot({ line: 'And just like that, I shrank.', set: hall, sfx: [['fall', 'shrank'], ['pop', 'shrank', 0.6]], cam: frame(4.6, 1.2, { size: 'full', side: -8, low: 0.05 }),
    act(lt, c) { put(H.max, 4.6, 1.2, -0.4).idle(c.t); if (!grow(H.max, H.sp, lt, c.w('shrank'), 1, 0.62, 'sad')) H.max.setFace('worried'); } });
  shot({ line: 'Everyone laughed.', set: hall, sfx: [['pop', 'laughed', 0.7], ['boing', 'laughed', 0.6]], cam: { pos: [1, 4.6, 17], look: [1, 4.4, 0], fov: 60, blur: 0.15, push: 0.04 },
    act(lt, c) { const L = lt > c.w('laughed'); for (const [av, x, r, s] of [[H.nate, -6, 0.4, 1], [H.kid, -3, 0.3, 1], [H.lily, 7, -0.5, 1], [H.tyler, 2.5, -0.2, TY]]) { put(av, x, -0.5, r, s).setFace(L ? 'laugh' : 'smirk').idle(c.t); if (L) av.hip.position.y += Math.abs(Math.sin(c.t * 14 + x)) * 0.12; }
      put(H.max, 0, 3, 0, 0.62).setFace('sad').idle(c.t); } });
  shot({ line: 'It got worse every day.', set: hall, cam: frame(0, 3, { size: 'full', h: 0.62, side: 14, push: 0.05 }),
    act(lt, c) { put(H.max, 0, 3, 0.2, 0.62).pose('slump').setFace('sad').idle(c.t); } });
  shot({ line: 'He called me shorty.', set: hall, sfx: [['fall', 'shorty', 0.8]], cam: { pos: [3, 3.6, 12], look: [1.5, 4.4, 1], fov: 60, blur: 0.2, push: 0.03 },
    act(lt, c) { put(H.tyler, -1.5, 0, 0.5, TY).pose('point').setFace('smirk').idle(c.t); put(H.max, 3, 2, -0.6).idle(c.t); grow(H.max, H.sp, lt, c.w('shorty'), 0.62, 0.48, 'sad'); } });
  shot({ line: 'He called me tiny.', set: hall, sfx: [['fall', 'tiny', 0.8]], cam: frame(3, 2, { size: 'full', h: 0.5, side: -12, low: 0 }),
    act(lt, c) { put(H.max, 3, 2, -0.3).idle(c.t); grow(H.max, H.sp, lt, c.w('tiny'), 0.48, 0.34, 'cry'); } });
  shot({ line: 'By Friday, I could stand on my own lunch tray.', set: caf, sfx: [['pop', 'tray']], cam: { pos: [1.2, 4.6, 12.5], look: [0, 3.4, 6.4], fov: 55, blur: 0.4, push: 0.04, focus: [0, 3.5, 6.4] },
    act(lt, c) { put(C.max, 0, 6.6, 0, 0.2, 2.98).setFace(lt < c.w('tray') ? 'sad' : 'shock').idle(c.t); C.max.pose('shrug'); put(C.nate, -2.4, 3.4, 0).sit(1.5).setFace('sus'); } });

  // ───────── THE SECRET
  shot({ line: 'Then I figured out his secret.', set: caf, sfx: [['ding', 'secret']], cam: { pos: [1.6, 4.4, 10.2], look: [0, 3.5, 6.5], fov: 55, blur: 0.5, push: 0.05, focus: [0, 3.5, 6.6] },
    act(lt, c) { put(C.max, 0, 6.6, 0.2, 0.2, 2.98).setFace(lt < c.w('secret') ? 'sus' : 'smirk').pose('think').idle(c.t); C.bulb.at(lt - c.w('secret'), C.max); } });
  shot({ line: 'Everyone was scared of Tyler.', set: hall, sfx: [['thud', 'tyler', 0.9]], cam: { pos: [0, 5.4, 18], look: [0, 5.6, 0], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { put(H.tyler, 0, -1, 0, TY).pose('hips').setFace('smug').idle(c.t, 0.4); for (const [av, x, r] of [[H.nate, -5.5, 0.6], [H.lily, 5, -0.6], [H.kid, -8.5, 0.7]]) { put(av, x, 1.5, r).setFace('worried').pose('shy').idle(c.t); av.hip.position.x = Math.sin(c.t * 40 + x) * 0.03; } } });
  shot({ line: 'So all day long, they told him nice things.', set: hall, cam: { pos: [6, 5, 15], look: [0, 5.2, 0], fov: 60, blur: 0.2, push: 0.02, to: { pos: [-5, 5, 15] }, ease: 'inOut' },
    act(lt, c) { put(H.tyler, 0, -1, 0, TY).pose('hips').setFace('grin').idle(c.t, 0.4); for (const [av, x, r] of [[H.nate, -5, 0.6], [H.lily, 4.6, -0.6], [H.kid, -8, 0.7]]) put(av, x, 1.5, r).pose('open', 0.6).setFace('say').talk(c.t).idle(c.t); } });
  shot({ line: 'Cool hoodie, Tyler.', set: hall, sfx: [['rise', 'tyler', 0.7], ['sparkle', 'tyler']], cam: { pos: [3, 4.4, 16], look: [-1.5, 5.6, 0], fov: 60, blur: 0.25, push: 0.02 },
    act(lt, c) { put(H.nate, -5, 1.5, 0.6).pose('open', 0.6).setFace(lt < c.w('tyler') + 0.3 ? 'say' : 'smile').idle(c.t); if (lt < c.w('tyler') + 0.3) H.nate.talk(c.t);
      put(H.tyler, 0, -1, -0.2).pose('hips').idle(c.t, 0.3); if (!grow(H.tyler, H.sp, lt, c.w('tyler'), TY, TY2, 'smug')) H.tyler.setFace('smug'); } });
  shot({ line: "You're so strong, Tyler.", set: hall, sfx: [['rise', 'tyler', 0.7], ['sparkle', 'tyler']], cam: { pos: [-3, 4.4, 17], look: [1.5, 6, 0], fov: 60, blur: 0.25, push: 0.02 },
    act(lt, c) { put(H.lily, 4.8, 1.5, -0.6).pose('open', 0.6).setFace(lt < c.w('tyler') + 0.3 ? 'say' : 'smile').idle(c.t); if (lt < c.w('tyler') + 0.3) H.lily.talk(c.t);
      put(H.tyler, 0, -1, 0.2).pose('hips').idle(c.t, 0.3); if (!grow(H.tyler, H.sp, lt, c.w('tyler'), TY2, TY3, 'grin')) H.tyler.setFace('smug'); } });
  shot({ line: 'Every compliment made him bigger.', set: hall, sfx: [['thud', 'bigger', 1.2]], cam: frame(0, -1, { size: 'full', h: TY3, side: -8, low: 0.4, dist: 1.05 }),
    act(lt, c) { put(H.tyler, 0, -1, 0, TY3).pose('flex', remap(lt, c.w('bigger') - 0.1, c.w('bigger') + 0.1)).setFace(lt < c.w('bigger') ? 'smug' : 'grin').idle(c.t, 0.3); } });

  // ───────── THE PLAN
  shot({ line: 'So I came up with a plan.', set: caf, sfx: [['ding', 'plan']], cam: { pos: [-1.6, 4.2, 9.8], look: [0, 3.5, 6.5], fov: 55, blur: 0.5, push: 0.05, focus: [0, 3.5, 6.6] },
    act(lt, c) { put(C.max, 0, 6.6, -0.2, 0.2, 2.98).setFace(lt < c.w('plan') ? 'serious' : 'smug').idle(c.t); if (lt > c.w('plan')) C.max.pose('flex', remap(lt, c.w('plan'), c.w('plan') + 0.15)); C.bulb.at(lt - c.w('plan'), C.max); } });
  shot({ line: 'I went to every kid in school and said,', set: hall, sfx: [['whoosh', 0, 0.6]], cam: { pos: [-6, 2.6, 9], look: [-1, 2.8, 1], fov: 60, blur: 0.3, push: 0, to: { pos: [4, 2.6, 9], look: [3, 2.8, 1] }, ease: 'lin' },
    act(lt, c) { put(H.max, -5 + lt * 3.6, 2.5, Math.PI / 2, 0.34).walk(c.t, 1.4).setFace('serious'); for (const [av, x] of [[H.nate, -2], [H.lily, 3], [H.kid, 7.5]]) { put(av, x, -0.5, 0).setFace('neutral').idle(c.t); av.pose({ head: [26, 0, 0] }); } } });
  shot({ line: 'Stop being nice to Tyler.', set: hall, sfx: [['pop', 'stop']], cam: frame(1, 2.5, { size: 'close', h: 0.34, side: 10, low: 0 }),
    act(lt, c) { put(H.max, 1, 2.5, 0, 0.34).pose('point', remap(lt, c.w('stop'), c.w('stop') + 0.15)).setFace('say').talk(c.t).idle(c.t); } });
  shot({ line: 'Be nice to each other instead.', set: hall, sfx: [['ding', 'other', 0.6]], cam: { pos: [0.5, 4.6, 15], look: [0.5, 4, 0], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { put(H.max, 0.5, 2.5, 0, 0.34).pose('open').setFace('grin').idle(c.t); const k = lt > c.w('other'); for (const [av, x, r] of [[H.nate, -4, 0.5], [H.lily, 4.5, -0.5], [H.kid, 8, -0.6], [H.teach, -8, 0.6]]) { put(av, x, -0.5, k ? r * 1.8 : 0, av === H.teach ? 1.15 : 1).setFace(k ? 'happy' : 'neutral').idle(c.t); if (!k) av.pose({ head: [26, 0, 0] }); } } });

  // ───────── THE NEXT MORNING
  shot({ line: 'The next morning, Tyler walked into class and waited.', set: cls, sfx: [['whoosh', 0, 0.6], ['thud', 'walked', 0.7], ['thud', 'waited', 1]], cam: { pos: [0, 6.5, 22], look: [0, 6.5, 0], fov: 60, blur: 0.12, push: 0.02 },
    act(lt, c) { const k = remap(lt, c.w('tyler'), c.w('waited')); put(K.tyler, lerp(-9, -1, k), 0, k < 1 ? Math.PI / 2 : 0, TY3).setFace(k < 1 ? 'smug' : 'sus'); if (k < 1) K.tyler.walk(c.t, 0.7); else K.tyler.pose('hips').idle(c.t, 0.3);
      for (const [av, x] of [[K.nate, -9], [K.lily, 5.5], [K.kid, 10]]) put(av, x, 3.5, -0.2 * Math.sign(x)).setFace('neutral').idle(c.t); put(K.max, 3, 5, 0, 0.34).setFace('serious').idle(c.t); } });
  shot({ line: 'Nobody said a word.', set: cls, sfx: [['tick', 'nobody'], ['tick', 'said'], ['tick', 'word']], cam: { pos: [-2, 4.4, 16], look: [3, 3.6, 3.5], fov: 60, blur: 0.15, push: 0.04 },
    act(lt, c) { for (const [av, x] of [[K.nate, -6], [K.lily, 5.5], [K.kid, 10]]) put(av, x, 3.5, -0.3).setFace('blank'); put(K.max, 2.6, 5, 0, 0.34).setFace('blank'); } });
  shot({ line: 'Then a girl named Lily turned to me and said,', set: cls, cam: frame(4.2, 4.5, { size: 'full', side: 10 }),
    act(lt, c) { const k = E.out(remap(lt, c.w('turned'), c.w('turned') + 0.35)); put(K.lily, 5.5, 4, lerp(0, -1.2, k)).setFace(k < 1 ? 'neutral' : 'smile').idle(c.t); put(K.max, 2.6, 5, lerp(0, 0.8, k), 0.34).setFace('neutral').idle(c.t); } });
  shot({ line: "Max, you're really funny.", set: cls, sfx: [['pop', 'funny', 0.6]], cam: frame(5.5, 4, { size: 'close', side: -24 }),
    act(lt, c) { put(K.lily, 5.5, 4, -1.2).pose('open', 0.5).setFace(lt < c.w('funny') + 0.3 ? 'say' : 'happy').idle(c.t); if (lt < c.w('funny') + 0.3) K.lily.talk(c.t); K.heart.at(lt - c.w('funny'), K.lily, 1.2); } });
  shot({ line: 'I grew.', set: cls, sfx: [['rise', 'grew'], ['sparkle', 'grew']], cam: frame(2.6, 5, { size: 'full', h: 0.55, side: 14, low: 0.1 }),
    act(lt, c) { put(K.max, 2.6, 5, 0.5).idle(c.t); if (!grow(K.max, K.sp, lt, c.w('grew'), 0.34, 0.6, 'wow')) K.max.setFace('shock'); } });
  shot({ line: "Another kid said, You're a good friend.", set: cls, sfx: [['pop', 'friend', 0.6]], cam: frame(-6, 3.5, { size: 'close', side: 20 }),
    act(lt, c) { put(K.nate, -6, 3.5, 0.9).pose('open', 0.6).setFace(lt < c.w("you're") ? 'smile' : 'say').idle(c.t); if (lt > c.w("you're")) K.nate.talk(c.t); } });
  shot({ line: 'I grew again.', set: cls, sfx: [['rise', 'grew'], ['sparkle', 'grew']], cam: frame(2.6, 5, { size: 'full', h: 0.85, side: -10, low: 0.15 }),
    act(lt, c) { put(K.max, 2.6, 5, -0.3).idle(c.t); if (!grow(K.max, K.sp, lt, c.w('grew'), 0.6, 0.85, 'grin')) K.max.setFace('happy'); } });
  shot({ line: 'Soon everyone was saying nice things,', set: cls, cam: { pos: [-4, 5, 20], look: [1, 4.4, 3.5], fov: 60, blur: 0.15, push: 0.02, to: { pos: [5, 5, 20] }, ease: 'inOut' },
    act(lt, c) { const P = [[K.nate, -6, 0.8], [K.kid, -2.5, -0.8], [K.lily, 5.5, 0.8], [K.max, 9, -0.8]]; for (const [av, x, r] of P) { put(av, x, 3.5, r, av === K.max ? 0.85 : 1).pose('open', 0.5).setFace(Math.sin(c.t * 2 + x) > 0 ? 'say' : 'happy').talk(c.t).idle(c.t); }
      K.heart.at((lt % 1.2), K.kid, 1.1); } });
  shot({ line: 'and the whole class was growing.', set: cls, sfx: [['sparkle', 'whole'], ['rise', 'class', 0.6], ['sparkle', 'class'], ['sparkle', 'growing']], cam: { pos: [1.5, 6, 22], look: [1.5, 5.6, 3.5], fov: 60, blur: 0.12, push: 0.02 },
    act(lt, c) { const ts = [c.w('whole'), c.w('class'), c.w('class') + 0.25, c.w('growing')]; const P = [[K.nate, -6, 1, 1.25, K.sp], [K.kid, -2, 1, 1.2, K.sp2], [K.lily, 5, 1, 1.25, K.sp3], [K.max, 9, 0.85, 1.15, K.sp4]];
      P.forEach(([av, x, a, b, sp], i) => { put(av, x, 3.5, 0).idle(c.t); if (!grow(av, sp, lt, ts[i], a, b, 'happy')) av.setFace('smile'); }); } });
  shot({ line: 'Except Tyler.', set: cls, sfx: [['sad', 'tyler', 0.6]], cam: frame(-1, 0, { size: 'full', h: TY3, side: 6, push: 0.05 }),
    act(lt, c) { put(K.tyler, -1, 0, 0.1, TY3).setFace(lt < c.w('tyler') ? 'sus' : 'sad').idle(c.t, 0.3); K.tyler.pose('slump', remap(lt, c.w('tyler'), c.w('tyler') + 0.5)); } });
  shot({ line: 'He looked down at his shoes and said,', set: cls, cam: frame(-1, 0, { size: 'close', h: TY3, side: -14, low: 0.35 }),
    act(lt, c) { put(K.tyler, -1, 0, 0.1, TY3).pose('slump').setFace('sad').idle(c.t, 0.3); K.tyler.head.rotation.x = 0.45 * remap(lt, c.w('down') - 0.1, c.w('shoes')); } });
  shot({ line: 'Can I sit with you guys?', set: cls, sfx: [['pop', 'guys', 0.5]], cam: frame(-1, 0, { size: 'close', h: TY3, side: 10, low: 0.3 }),
    act(lt, c) { put(K.tyler, -1, 0, 0.2, TY3).pose('shy').setFace('say').talk(c.t, 0.5).idle(c.t, 0.3); K.q.at(lt - c.w('guys'), K.tyler, 1.5); } });
  shot({ line: 'And I said yes.', set: cls, sfx: [['ding', 'yes']], cam: { pos: [4, 5.4, 15], look: [3, 5.2, 1.5], fov: 60, blur: 0.2, push: 0.03 },
    act(lt, c) { const y = lt > c.w('yes'); put(K.max, 6, 2.5, -0.6, 1.15).pose(y ? 'open' : 'idle').setFace(y ? 'grin' : 'smile').idle(c.t); put(K.tyler, -0.5, 0.5, 0.6, TY3).pose(y ? 'idle' : 'shy').setFace(y ? 'happy' : 'worried').idle(c.t, 0.3); K.heart.at(lt - c.w('yes'), K.tyler, 1.2); } });

  // ───────── BUTTON
  shot({ line: "Now I'm the tallest kid in school.", set: front, sfx: [['whoosh', 0, 0.6], ['rise', 'tallest'], ['sparkle', 'tallest']], cam: { pos: [1, 7, 31], look: [1, 8.4, 1], fov: 60, blur: 0.1, push: 0.02 },
    act(lt, c) { put(F.max, 1, 2, 0).pose('hips').idle(c.t); grow(F.max, F.sp, lt, c.w('tallest'), 1.15, 2.2, 'grin'); if (lt < c.w('tallest')) F.max.setFace('smile');
      for (const [av, x, r] of [[F.nate, -6, 0.5], [F.lily, 7.5, -0.5], [F.kid, -9.5, 0.6]]) { put(av, x, 3, r, 1.15).setFace(lt < c.w('tallest') + 0.2 ? 'smile' : 'wow').idle(c.t); av.pose({ head: [-22, 0, 0] }, remap(lt, c.w('tallest'), c.w('tallest') + 0.3)); } } });
  shot({ line: 'And honestly? I kind of like it.', set: front, cam: frame(1, 2, { size: 'close', h: 2.2, side: -12, low: 0.45 }),
    act(lt, c) { put(F.max, 1, 2, -0.2, 2.2).pose('hips').setFace(lt < c.w('like') ? 'smirk' : 'smug').idle(c.t, 0.4); } });
  shot({ line: 'Yesterday, a new kid walked in.', set: hall, sfx: [['pop', 'new', 0.6]], cam: { pos: [-2, 4.2, 14], look: [2.7, 3.8, -3], fov: 60, blur: 0.2, push: 0.03 },
    act(lt, c) { put(H.newb, 2.7, lerp(-5, 1.5, remap(lt, 0, c.d - 0.2)), 0).walk(c.t).setFace('smile'); } });
  shot({ line: 'I looked down at him and said,', set: hall, cam: { pos: [3.2, 10.6, 9.6], look: [3, 2.6, 1.5], fov: 58, blur: 0.4, push: 0.03 },
    act(lt, c) { put(H.newb, 3, 1.5, 0.15).setFace(lt < c.w('down') ? 'smile' : 'worried').idle(c.t); H.newb.pose({ head: [-30, 0, 0] }); } });
  shot({ line: 'Nice shoes, loser.', set: hall, sfx: [['pop', 'shoes'], ['thud', 'loser', 1.2]], cam: { pos: [2.6, 6.2, 8.2], look: [1, 10.6, -1], fov: 58, blur: 0.6, push: 0.04 },
    act(lt, c) { put(H.max, 1, -1, 0.3, 2.2).pose(lt < c.w('loser') ? 'hips' : 'point').setFace(lt < c.w('loser') ? 'smug' : 'smirk').talk(c.t, 0.5); H.max.head.rotation.x += 0.35; } });
});
