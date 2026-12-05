// story.js: "In this town, everyone goes out partying every single night. Except me."
// Max skips the parties to play basketball and says "Huss, huss, huss" every time he dribbles.
// Sets, cast, then one shot() per picture. The spoken script is the shots' `line` strings joined in order.
import * as THREE from 'three';
import { start, shot, frame, LIGHTS } from './core.js';
import { makeAvatar, FACES } from './avatar.js';
import { SETS, TEX, floor, building, sky, bench, tree, bush } from './sets.js';
import { makeSparkles, makeBulb, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, at, grp, sign, glow, canvasTex, mat, PRE } from './util.js';

FACES.chant = ['squeeze', 'up', 'laugh'];
LIGHTS.party = { amb: 1.05, hemi: 0.8, sun: 1.2, dir: [8, 16, 10], sunColor: '#ffc8f0', bg: '#1d1238', exposure: 1.0 };
LIGHTS.court = { amb: 1.1, hemi: 0.85, sun: 1.35, dir: [-6, 18, 10], sunColor: '#eef1ff', bg: '#141c38', exposure: 1.0 };
LIGHTS.dark = { amb: 0.34, hemi: 0.22, sun: 0.32, dir: [-6, 16, 8], sunColor: '#8fa4ff', bg: '#05070f', exposure: 0.95 };
LIGHTS.quiet = { amb: 0.85, hemi: 0.65, sun: 0.95, dir: [-6, 16, 8], sunColor: '#a9bcff', bg: '#16203a', exposure: 1.0 };

const BEAT = 0.5;                                              // party music 120 bpm (only seen, never heard)
const pulse = t => Math.pow(1 - ((t / BEAT) % 1), 2);
const ON = new THREE.Color(1.7, 1.6, 1.3), OFF = new THREE.Color('#2a2c33');

// a party guest dancing: arms pump on the beat, hips bounce, head bobs
function dance(av, t, s = 0, big = 1) {
  const ph = (t + s * 0.13) / BEAT * Math.PI, a = Math.sin(ph), b = Math.abs(Math.sin(ph));
  const style = s % 3;
  if (style === 0) av.pose({ aL: [150 + a * 20, 25], aR: [150 - a * 20, 25] });
  else if (style === 1) av.pose({ aL: [70 + a * 50, 40], aR: [70 - a * 50, 40] });
  else av.pose({ aL: [160, 15 + b * 25], aR: [30 + b * 40, 30] });
  av.hip.position.y += b * 0.35 * big; av.hip.rotation.z = a * 0.08 * big; av.head.rotation.x = b * 0.18; av.head.rotation.z = a * 0.1;
  av.legL.rotation.x = Math.max(0, a) * 0.3 * big; av.legR.rotation.x = Math.max(0, -a) * 0.3 * big;
  return av;
}

start(() => {
  // ───────── sets
  // party street at night: shops, a PARTY! house in the middle, speaker stacks, string lights, glowing dance floor
  const street = SETS.street({ shops: [['DINER', '#fff0b8', '#e8632b'], ['ARCADE', '#bfe3ff', '#2f7de1'], ['PARTY!', '#ffd0f4', '#e0228c'], ['BOOKS', '#d6f2c4', '#2e9e59'], ['PETS', '#e4d0ff', '#7b3fc4']] });
  street.light = 'party'; street.group.remove(street.group.children[0]); street.group.add(sky('#0a0a2a', '#3a2466'));
  const bulbCols = ['#ff3b6b', '#ffd23f', '#3bd1ff', '#7dff6a', '#c86bff'], bulbMats = bulbCols.map(c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false })), bulbBase = bulbCols.map(c => new THREE.Color(c).multiplyScalar(1.8));
  for (let i = 0; i <= 26; i++) { const x = -26 + i * 2, y = 11.2 - Math.sin((i % 9) / 8 * Math.PI) * 0.9; const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), bulbMats[i % 5]); b.position.set(x, y, 3.2); street.group.add(b); }
  const spkTex = canvasTex(128, 256, g => { g.fillStyle = '#141418'; g.fillRect(0, 0, 128, 256); for (const [y, r] of [[70, 44], [190, 52]]) { g.fillStyle = '#2c2c34'; g.beginPath(); g.arc(64, y, r, 0, 7); g.fill(); g.fillStyle = '#0a0a0c'; g.beginPath(); g.arc(64, y, r * 0.45, 0, 7); g.fill(); } });
  const speakers = [-7.5, 7.5].map(x => { const s = box(2.6, 5.2, 2, [mat('#1a1a1f'), mat('#1a1a1f'), mat('#1a1a1f'), mat('#1a1a1f'), new THREE.MeshLambertMaterial({ map: spkTex }), mat('#1a1a1f')], 0); s.position.set(x, 2.6, -0.4); street.group.add(s); return s; });
  const discMats = ['#ff3bd4', '#3bd1ff', '#ffd23f'].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const discs = discMats.map(m => { const d = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), m); d.rotation.x = -Math.PI / 2; d.position.y = 0.06; street.group.add(d); return d; });
  const closed = sign('CLOSED', 3.4, 1.2, { bg: '#ffffff', fg: '#d1304a', border: '#d1304a' }); street.group.add(at(closed, 0, 5.2, -1.62));
  street.power = true;
  street.reset = () => { street.power = true; closed.visible = false; };
  street.update = (t) => {
    const p = street.power ? pulse(t) : 0;
    bulbMats.forEach((m, i) => m.color.copy(street.power ? bulbBase[i].clone().multiplyScalar(0.75 + 0.45 * (Math.floor(t / BEAT + i) % 2)) : OFF));
    speakers.forEach(s => s.scale.set(1 + p * 0.06, 1 + p * 0.06, 1));
    discs.forEach((d, i) => { d.visible = street.power; d.position.x = Math.sin(t * 1.3 + i * 2.1) * 7; d.position.z = 2.6 + Math.cos(t * 1.1 + i * 1.7) * 1.6; d.material.opacity = 0.3 + p * 0.35; });
  };

  // basketball court at night: painted court, hoop, chain-link fence, floodlights, houses behind
  const court = { group: grp(sky('#070b22', '#22305e'), at(floor(200, 120, TEX.grass('#3f8a3a'), 6), 0, -0.03, -20)), light: 'court' };
  const courtTex = canvasTex(512, 640, (g, w, h) => {
    g.fillStyle = '#2f6fd8'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8632b'; g.fillRect(w * 0.3, 0, w * 0.4, h * 0.36);
    g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.strokeRect(w * 0.3, 0, w * 0.4, h * 0.36);
    g.beginPath(); g.arc(w / 2, h * 0.36, w * 0.2, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(w / 2, 40, w * 0.42, 0.05, Math.PI - 0.05); g.stroke();
    g.beginPath(); g.moveTo(0, h - 6); g.lineTo(w, h - 6); g.stroke(); g.beginPath(); g.arc(w / 2, h, w * 0.16, Math.PI, 0); g.stroke();
  });
  const cf = new THREE.Mesh(new THREE.PlaneGeometry(30, 36), new THREE.MeshLambertMaterial({ map: courtTex })); cf.rotation.x = -Math.PI / 2; cf.position.set(0, 0.02, 10); cf.receiveShadow = true;
  court.group.add(at(floor(44, 46, TEX.concrete('#9a9ca4'), 5), 0, 0, 10), cf);
  // hoop: pole, backboard, rim, net. Rim centre (0, 8.8, -3.4)
  const RIM = [0, 8.8, -3.4];
  const net = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.6, 1.3, 14, 3, true), new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true }));
  net.position.set(RIM[0], RIM[1] - 0.65, RIM[2]);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.09, 8, 28), mat('#ff5a1f')); rim.rotation.x = Math.PI / 2; rim.position.set(...RIM);
  const boardTex = canvasTex(256, 160, g => { g.fillStyle = '#f6f8fb'; g.fillRect(0, 0, 256, 160); g.strokeStyle = '#e02828'; g.lineWidth = 10; g.strokeRect(6, 6, 244, 148); g.strokeRect(84, 70, 88, 64); });
  court.group.add(at(box(0.5, 11, 0.5, '#3b3d44'), 0, 5.5, -6.6), at(box(0.4, 0.4, 2.4, '#3b3d44'), 0, 10.4, -5.6), at(box(4.6, 2.9, 0.2, [mat('#ddd'), mat('#ddd'), mat('#ddd'), mat('#ddd'), new THREE.MeshLambertMaterial({ map: boardTex }), mat('#ddd')]), 0, 9.9, -4.5), rim, net, at(box(0.3, 0.2, 0.6, '#ff5a1f'), 0, 8.8, -4.3));
  const fenceTex = canvasTex(64, 64, g => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#c9ccd4'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); }); fenceTex.wrapS = fenceTex.wrapT = THREE.RepeatWrapping; fenceTex.repeat.set(40, 6);
  const fence = new THREE.Mesh(new THREE.PlaneGeometry(48, 8), new THREE.MeshLambertMaterial({ map: fenceTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide })); fence.position.set(0, 4, -12);
  court.group.add(fence, at(box(48, 0.25, 0.25, '#8d9099'), 0, 8, -12)); for (let x = -24; x <= 24; x += 6) court.group.add(at(box(0.25, 8, 0.25, '#8d9099'), x, 4, -12));
  court.group.add(at(building(15, 12, 8, '#f2c7d0', { windows: [2, 2], doorColor: '#e84b6a' }), -18, 0, -24), at(building(14, 14, 8, '#cfe0ff', { windows: [2, 2], doorColor: '#2f7de1' }), 0, 0, -26), at(building(15, 12, 8, '#d6f2c4', { windows: [2, 2], doorColor: '#2e9e59' }), 18, 0, -24), at(tree(10), -28, 0, -14), at(tree(9), 28, 0, -13), at(bench(), -14, 0, -4, Math.PI / 2), at(bush(), 14, 0, -8));
  const lampMat = new THREE.MeshBasicMaterial({ color: ON.clone(), toneMapped: false });
  for (const x of [-17, 17]) court.group.add(at(box(0.4, 15, 0.4, '#2a2c33'), x, 7.5, -6), at(box(3.4, 1.4, 1.2, '#2a2c33'), x, 15, -6), at(box(3, 1, 0.2, lampMat), x, 15, -5.35));
  const flashSpot = new THREE.SpotLight('#fff3c8', 0, 80, 0.32, 0.45, 0); court.group.add(flashSpot, flashSpot.target);
  const beamTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,246,190,0.75)'); gr.addColorStop(1, 'rgba(255,246,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const beamGeo = new THREE.ConeGeometry(2.2, 14, 24, 1, true); beamGeo.translate(0, -7, 0);
  court.power = true;
  court.reset = () => { court.power = true; flashSpot.intensity = 0; rim.position.set(...RIM); net.scale.set(1, 1, 1); };
  court.update = () => { lampMat.color.copy(court.power ? ON : OFF); };

  // ───────── cast: identical options in every set
  const OPT = {
    max: { seed: 1, skin: 'tan', hair: 'messy', hairColor: '#3a2416', top: 'jersey', number: '7', topColor: '#e8632b', sleeves: 'none', bottom: 'shorts', bottomColor: '#1d2a5a', shoe: '#ffffff', sole: '#e8632b' },
    neighbor: { seed: 2, skin: 'light', hair: 'spiky', hairColor: '#f2c94c', top: 'tee', topColor: '#e0228c', bottom: 'jeans', bottomColor: '#274b8f', glasses: '#111' },
    mayor: { seed: 3, skin: 'fair', hair: 'short', hairColor: '#9a9aa2', top: 'suit', topColor: '#22262e', tie: '#d1304a', sleeves: 'long', bottom: 'slacks', bottomColor: '#22262e', shoe: '#111', sole: '#000', glasses: true },
    p1: { seed: 4, skin: 'deep', hair: 'bob', hairColor: '#17110f', top: 'dress', topColor: '#ffd23f', bottom: 'skirt', bottomColor: '#ffd23f' },
    p2: { seed: 5, skin: 'brown', hair: 'dreads', hairColor: '#1b1210', top: 'zip', topColor: '#2e9e59', sleeves: 'long', bottom: 'joggers', bottomColor: '#15151a' },
    p3: { seed: 6, skin: 'fair', hair: 'long', hairColor: '#c0392b', top: 'stripes', topColor: '#ffffff', stripe: '#7b3fc4', bottom: 'jeans', bottomColor: '#4f79a7' },
    p4: { seed: 7, skin: 'light', hair: 'buzz', hairColor: '#2a1a10', top: 'shirt', topColor: '#3bd1ff', bottom: 'cargo', bottomColor: '#5b5f44' },
    p5: { seed: 8, skin: 'tan', hair: 'ponytail', hairColor: '#4a2c18', top: 'sweater', topColor: '#ff7aa8', sleeves: 'long', bottom: 'slacks', bottomColor: '#22262b' },
    p6: { seed: 9, skin: 'dark', hair: 'afro', hairColor: '#120c0a', top: 'hoodie', topColor: '#7b3fc4', bottom: 'joggers', bottomColor: '#2a2a30' },
  };
  const CROWD = ['neighbor', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
  const cast = set => {
    const c = {}; for (const [k, o] of Object.entries(OPT)) { c[k] = makeAvatar(o); set.group.add(c[k].root); }
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 16), new THREE.MeshLambertMaterial({ map: BALL })); ball.castShadow = true; ball.visible = false; set.group.add(ball);
    PRE.push(() => { ball.visible = false; beam.visible = false; });
    const torch = box(0.28, 0.8, 0.28, '#ffd23f', 0.05); torch.position.y = -0.2; c.mayor.handR.add(torch);
    const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); beam.visible = false; c.mayor.handR.add(beam);
    return { ...c, ball, torch, beam, sp: makeSparkles(set.group), bulb: makeBulb(set.group), puff: makePuff(set.group), bang: makeEmote(set.group, '!'), q: makeEmote(set.group, '?', '#2f7de1'), heart: makeEmote(set.group, '♥', '#ff3b6b') };
  };
  const BALL = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#e8701f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a1408'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); for (const x of [w / 4, w * 3 / 4]) { g.moveTo(x, 0); g.lineTo(x, h); } g.stroke(); g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.14, h * 0.5, 0, 0, 7); g.stroke(); });
  const S = cast(street), C = cast(court);

  // Ball dribbled in the right hand. hits = local times the ball touches the floor (synced to each "huss").
  // Between hits the ball goes floor -> hand -> floor; before/after them it keeps a steady 0.46 s rhythm.
  function dribble(X, av, lt, hits = [], P = 0.46) {
    let k;
    if (hits.length && lt >= hits[0] && lt <= hits[hits.length - 1]) { let i = 0; while (i < hits.length - 2 && lt > hits[i + 1]) i++; k = (lt - hits[i]) / (hits[i + 1] - hits[i]); }
    else { const ref = hits.length ? (lt < hits[0] ? hits[0] : hits[hits.length - 1]) : 0; k = (((lt - ref) / P) % 1 + 1) % 1; }
    const up = Math.sin(clamp(k) * Math.PI), s = av.root.scale.x, ry = av.root.rotation.y, p = av.root.position;
    const lx = -1.55 * s, lz = 1.0 * s, y = lerp(0.46 * s, 2.55 * s, E.out(up));
    X.ball.visible = true; X.ball.position.set(p.x + lx * Math.cos(ry) + lz * Math.sin(ry), p.y + y, p.z - lx * Math.sin(ry) + lz * Math.cos(ry)); X.ball.rotation.x = k * 3;
    av.pose({ aR: [38 + up * 22, 6] }); av.hip.rotation.x = 0.12; av.legL.rotation.x = -0.2; av.legR.rotation.x = 0.25; av.hip.position.y -= 0.12;
    return k;
  }
  const husses = c => [c.w('huss', 0), c.w('huss', 1), c.w('huss', 2), c.w('huss', 2) + 0.46];
  const dark = (lt, c) => 'dark';

  // ───────── HOOK: the party street
  shot({ line: 'In this town,', set: street, sfx: [['whoosh', 0]], cam: { pos: [0, 9, 30], look: [0, 6, 0], fov: 60, blur: 0.1, push: 0.03, to: { pos: [0, 6, 22] }, ease: 'out' },
    act(lt, c) { CROWD.forEach((n, i) => dance(S[n].reset().place(-11 + i * 3.6, 1.5 + (i % 3) * 1.4, (i - 3) * -0.12).setFace(i % 2 ? 'laugh' : 'grin'), c.t, i)); } });
  shot({ line: 'everyone goes out partying every single night.', set: street, sfx: [['pop', 'partying'], ['pop', 'night', 0.7]], cam: { pos: [-8, 5, 14], look: [0, 4.2, 2], fov: 58, blur: 0.3, push: 0, to: { pos: [8, 5, 14] }, ease: 'lin' },
    act(lt, c) { CROWD.forEach((n, i) => dance(S[n].reset().place(-9 + i * 3, 1 + (i % 2) * 2.4, 0).setFace(['grin', 'laugh', 'happy'][i % 3]), c.t, i + 1)); } });
  shot({ line: 'Except me.', set: court, sfx: [['sad', 'me', 0.6]], cam: frame(3, 3, { size: 'wide', side: 4, push: 0.05 }),
    act(lt, c) { C.max.reset().place(3, 3, 0).setFace('neutral').idle(c.t); C.max.pose('carry', 0.6); C.ball.visible = true; C.ball.position.set(3, 3.9, 4.1); } });
  shot({ line: 'My name is Max,', set: court, cam: frame(3, 3, { size: 'medium', side: 10 }),
    act(lt, c) { C.max.reset().place(3, 3, 0).setFace(lt < c.w('max') ? 'smile' : 'grin').idle(c.t); dribble(C, C.max, lt); } });
  shot({ line: 'and while everyone was dancing,', set: street, cam: frame(0, 2.5, { size: 'full', side: -8, push: 0.04 }),
    act(lt, c) { CROWD.forEach((n, i) => dance(S[n].reset().place(-6 + i * 2, 1 + (i % 3) * 1.6, 0).setFace(i % 2 ? 'laugh' : 'grin'), c.t, i + 2)); } });
  shot({ line: 'I was at the basketball court.', set: court, sfx: [['whoosh', 0, 0.6]], cam: { pos: [12, 9, 26], look: [1, 4, 0], fov: 60, blur: 0.12, push: 0.03 },
    act(lt, c) { C.max.reset().place(3, 3, -0.3).setFace('grin').idle(c.t); dribble(C, C.max, lt); } });
  shot({ line: 'Every time I dribble,', set: court, sfx: [['thud', 0.1, 0.6], ['thud', 0.56, 0.6], ['thud', 1.02, 0.6]], cam: { pos: [-0.6, 1.4, 8.6], look: [1.2, 1.6, 3.6], fov: 56, blur: 0.6, push: 0.04 },
    act(lt, c) { C.max.reset().place(3, 3, -0.3).setFace('serious').idle(c.t); const k = dribble(C, C.max, lt + 0.36); } });
  shot({ line: 'I say the same thing.', set: court, cam: frame(3, 3, { size: 'close', side: -14 }),
    act(lt, c) { C.max.reset().place(3, 3, 0.1).setFace(lt < c.w('same') ? 'smirk' : 'smug').idle(c.t); dribble(C, C.max, lt); } });
  const hussShot = (cam, extra) => ({ line: 'Huss, huss, huss.', set: court, sfx: [['thud', 'huss'], ['thud', 0.48], ['thud', 0.96]], cam,
    act(lt, c) { const h = husses(c); C.max.reset().place(3, 3, 0).idle(c.t); dribble(C, C.max, lt, h); const sayIt = h.slice(0, 3).some(x => lt >= x && lt < x + 0.28); C.max.setFace(sayIt ? 'say' : 'smug'); if (sayIt) C.max.talk(c.t, 1.4); if (extra) extra(lt, c); } });
  shot(hussShot(frame(3, 3, { size: 'full', side: 16, low: 0.2, dist: 0.8 })));

  // ───────── the laughing neighbors
  shot({ line: 'People laughed at me.', set: court, sfx: [['pop', 'laughed', 0.7]], cam: { pos: [-3, 4.6, 20], look: [-6, 4, 8], fov: 58, blur: 0.25, push: 0.03 },
    act(lt, c) { ['neighbor', 'p1', 'p3', 'p4'].forEach((n, i) => { const a = C[n].reset().place(-10 + i * 2.3, 10 + (i % 2) * 1.2, Math.PI * 0.62).setFace(lt < c.w('laughed') ? 'smirk' : 'laugh').idle(c.t); if (lt > c.w('laughed')) { a.pose({ aL: [30, 20], aR: [30, 20], head: [-10, 0, 0] }); a.hip.position.y += Math.abs(Math.sin(c.t * 14 + i)) * 0.15; } }); C.ball.visible = false; } });
  shot({ line: 'My neighbor yelled, Come on Max, the party is right there!', set: court, sfx: [['pop', 'yelled']], cam: frame(-8, 10, { size: 'medium', side: -18, facing: Math.PI * 0.62 }),
    act(lt, c) { const a = C.neighbor.reset().place(-8, 10, Math.PI * 0.62).setFace(lt < c.w('yelled') ? 'grin' : 'say').idle(c.t); if (lt > c.w('yelled')) a.talk(c.t, 1.2); if (lt > c.w('party')) a.pose({ aR: [95, -40] }, remap(lt, c.w('party'), c.w('party') + 0.15)); C.p1.reset().place(-11, 11.2, Math.PI * 0.6).setFace('laugh').idle(c.t); } });
  shot({ line: 'I just said,', set: court, cam: frame(3, 3, { size: 'close', side: 12 }),
    act(lt, c) { C.max.reset().place(3, 3, 0).setFace('smug').idle(c.t); dribble(C, C.max, lt); } });
  shot(hussShot(frame(2.4, 3, { size: 'full', side: -12, low: 0.3, dist: 0.75 }), (lt, c) => C.q.at(lt - c.w('huss', 2) - 0.2, C.max)));

  // ───────── the night the power went out
  shot({ line: 'One night, the music got so loud,', set: street, sfx: [['whoosh', 0, 0.6], ['thud', 'loud']], cam: { pos: [0, 5.5, 13], look: [0, 4, 0], fov: 60, blur: 0.25, push: 0.05 },
    act(lt, c) { const big = lt > c.w('loud') ? 1.6 : 1; CROWD.forEach((n, i) => dance(S[n].reset().place(-7 + i * 2.3, 1.5 + (i % 2) * 2, 0).setFace(big > 1 ? 'chant' : 'grin'), c.t, i, big)); if (lt > c.w('loud')) speakers.forEach(s => s.scale.multiplyScalar(1.04)); } });
  shot({ line: 'the whole street was shaking.', set: street, sfx: [['thud', 'whole'], ['thud', 'shaking', 1.2]], cam: (lt) => { const a = 0.35 * (0.6 + 0.4 * Math.sin(lt * 40)); return { pos: [Math.sin(lt * 53) * a, 7 + Math.sin(lt * 61) * a, 24], look: [Math.sin(lt * 47) * a, 6, 0], fov: 60, blur: 0.1, push: 0.02, roll: Math.sin(lt * 37) * 1.6 }; },
    act(lt, c) { CROWD.forEach((n, i) => dance(S[n].reset().place(-10 + i * 3.3, 1.5 + (i % 3) * 1.4, 0).setFace('chant'), c.t, i, 1.7)); } });
  shot({ line: 'Then the power went out.', set: street, light: (lt, c) => (lt < c.w('out') ? 'party' : 'dark'), sfx: [['thud', 'out', 1.3]], cam: { pos: [0, 5.5, 18], look: [0, 4.5, 0], fov: 60, blur: 0.2, push: 0.03 },
    act(lt, c) { const off = lt >= c.w('out'); street.power = !off; CROWD.forEach((n, i) => { const a = S[n].reset().place(-8 + i * 2.7, 1.5 + (i % 2) * 2, 0); if (off) a.setFace('shock').idle(c.t); else dance(a.setFace('grin'), c.t, i); }); } });
  shot({ line: 'Everything went dark.', set: court, light: dark, cam: { pos: [0, 10, 34], look: [0, 4, 0], fov: 60, blur: 0.1, push: 0.02 },
    act(lt, c) { court.power = false; } });
  shot({ line: 'Everyone started screaming.', set: street, light: dark, sfx: [['pop', 'screaming'], ['whoosh', 'screaming', 0.7]], cam: frame(0, 2, { size: 'wide', side: 8, dist: 0.85 }),
    act(lt, c) { street.power = false; const ts = c.w('screaming'); CROWD.forEach((n, i) => { const a = S[n].reset().place(-6 + i * 2, 1 + (i % 3) * 1.3, (i % 2 ? 1 : -1) * 0.5); if (lt > ts) { a.setFace('scream').pose({ aL: [170, 30], aR: [170, 30] }); a.root.position.x += Math.sin(c.t * 9 + i) * 0.6; a.hip.position.y += Math.abs(Math.sin(c.t * 12 + i)) * 0.4; } else a.setFace('worried').idle(c.t); }); S.bang.at(lt - ts, S.p3, 2); } });
  shot({ line: 'Except me.', set: court, light: dark, cam: frame(3, 3, { size: 'close', side: -8 }),
    act(lt, c) { court.power = false; C.max.reset().place(3, 3, 0).setFace('smirk').idle(c.t); dribble(C, C.max, lt); } });
  shot({ line: 'Because I was still dribbling.', set: court, light: dark, sfx: [['thud', 0.3, 0.5], ['thud', 0.76, 0.5]], cam: { pos: [-0.6, 1.4, 8.6], look: [1.2, 1.6, 3.6], fov: 56, blur: 0.6, push: 0.04 },
    act(lt, c) { court.power = false; C.max.reset().place(3, 3, -0.3).setFace('grin').idle(c.t); dribble(C, C.max, lt + 0.16); } });
  shot({ ...hussShot(frame(2.4, 3, { size: 'full', side: 8, low: 0.25, dist: 0.8 })), light: dark,
    act(lt, c) { court.power = false; const h = husses(c); C.max.reset().place(3, 3, 0).idle(c.t); dribble(C, C.max, lt, h); const sayIt = h.slice(0, 3).some(x => lt >= x && lt < x + 0.28); C.max.setFace(sayIt ? 'say' : 'smug'); if (sayIt) C.max.talk(c.t, 1.4); } });
  shot({ line: 'They followed my voice all the way to the court.', set: court, light: dark, cam: { pos: [-14, 5, 24], look: [-4, 3.6, 8], fov: 60, blur: 0.15, push: 0.02 },
    act(lt, c) { court.power = false; ['mayor', ...CROWD].forEach((n, i) => { const k = lt / c.d; C[n].reset().place(-20 + k * 9 + (i % 3) * 1.6, 9 + i * 1.3 - k * 3, Math.PI * 0.55).walk(c.t + i * 0.3).setFace(i === 0 ? 'serious' : 'worried'); }); } });
  const torchOn = (lt, c) => { const m = C.mayor; m.pose('point'); C.beam.visible = true; m.root.updateMatrixWorld(true); const hp = new THREE.Vector3(); m.handR.getWorldPosition(hp); flashSpot.position.copy(hp); flashSpot.target.position.set(3, 3.5, 3); flashSpot.intensity = 7; };
  shot({ line: 'The mayor pointed his flashlight at me and said,', set: court, light: dark, sfx: [['tick', 'flashlight'], ['whoosh', 'flashlight', 0.5]], cam: frame(-5, 9, { size: 'medium', side: 28, facing: Math.PI * 0.8 }),
    act(lt, c) { court.power = false; const m = C.mayor.reset().place(-5, 9, Math.PI * 0.8).setFace('serious').idle(c.t); if (lt > c.w('flashlight')) torchOn(lt, c); else m.pose('point', remap(lt, c.w('pointed'), c.w('flashlight'))); C.p2.reset().place(-8, 10.4, Math.PI * 0.75).setFace('worried').idle(c.t); C.p5.reset().place(-2.4, 11, Math.PI * 0.9).setFace('worried').idle(c.t); } });
  shot({ line: 'Who is that kid?', set: court, light: dark, cam: frame(3, 3, { size: 'medium', side: -6 }),
    act(lt, c) { court.power = false; C.mayor.reset().place(-5, 9, Math.PI * 0.8); torchOn(lt, c); C.mayor.root.visible = false; C.max.reset().place(3, 3, 0).setFace('wow').idle(c.t); C.max.pose('carry', 0.6); C.ball.visible = true; C.ball.position.set(3, 3.3, 4.2); C.q.at(lt - 0.2, C.max, 2); } });

  // ───────── the last shot
  shot({ line: 'I took one last shot.', set: court, light: dark, sfx: [['whoosh', 'shot']], cam: { pos: [4.6, 5.6, 15], look: [1.4, 6.4, -2], fov: 58, blur: 0.2, push: 0.02 },
    act(lt, c) { court.power = false; C.mayor.reset().place(-5, 9, Math.PI * 0.8); torchOn(lt, c); flashSpot.target.position.set(3, 4, 5); C.mayor.root.visible = false;
      const tl = c.w('shot'), k = remap(lt, tl, c.d + 0.3); const m = C.max.reset().place(3, 5, Math.PI).setFace('serious'); m.pose('reach', remap(lt, 0, tl)); if (lt < tl) m.hip.position.y -= remap(lt, tl - 0.4, tl) * 0.4; else m.jump(remap(lt, tl, tl + 0.5), 1.2);
      C.ball.visible = true; if (lt < tl) C.ball.position.set(3, 7.6 + m.hip.position.y - 2, 4.4); else C.ball.position.set(lerp(3, 0.2, k), lerp(8.2, 11.4, k) + Math.sin(k * Math.PI) * 3.6, lerp(4.4, -3.3, k)); } });
  shot({ line: 'Swish.', set: court, light: dark, sfx: [['sparkle', 'swish'], ['whoosh', 'swish', 0.7]], cam: { pos: [1.6, 7.6, 3.2], look: [0, 8.8, -3.4], fov: 56, blur: 0.4, push: 0.04 },
    act(lt, c) { court.power = false; const k = remap(lt, -0.05, 0.45); C.ball.visible = true; C.ball.position.set(0.1, lerp(11.2, 6.2, E.in(k)), -3.35); C.ball.rotation.x = lt * 6; const nk = remap(lt, 0.15, 0.6); net.scale.set(1 + Math.sin(nk * Math.PI * 3) * 0.12 * (1 - nk), 1 + Math.sin(nk * Math.PI) * 0.25, 1); C.sp.at(lt - 0.15, [0, 6.6, -3.4], 0.7); } });
  shot({ line: 'The lights came back on,', set: court, light: (lt, c) => (lt < c.w('on') ? 'dark' : 'court'), flash: lt => 0, sfx: [['ding', 'on'], ['sparkle', 'on', 0.6]], cam: { pos: [0, 12, 36], look: [0, 5, 0], fov: 60, blur: 0.1, push: 0.02 },
    act(lt, c) { court.power = lt >= c.w('on'); const shot = c.shot; shot.flash = l => (l >= c.w('on') ? Math.pow(1 - remap(l, c.w('on'), c.w('on') + 0.35), 2) * 0.7 : 0);
      C.max.reset().place(1, 0, 0).setFace(court.power ? 'grin' : 'smirk').pose('cheer', court.power ? 1 : 0); ['mayor', ...CROWD].forEach((n, i) => C[n].reset().place(-14 + (i % 4) * 2 + (i > 3 ? 20 : 0), 6 + (i % 3) * 2, i > 3 ? -Math.PI / 2 : Math.PI / 2).setFace(court.power ? 'shock' : 'worried').idle(c.t)); } });
  shot({ line: 'and the whole town went crazy.', set: court, sfx: [['pop', 'whole'], ['pop', 'crazy'], ['sparkle', 'crazy', 0.6]], cam: { pos: [0, 4.6, 20], look: [0, 4.4, 2], fov: 60, blur: 0.25, push: 0.04 },
    act(lt, c) { const ok = lt > c.w('crazy');
      ['mayor', ...CROWD].forEach((n, i) => { const x = [-9, -6, -3, 3.6, 6.6, 9.6, -12, 12.4][i], a = C[n].reset().place(x, 4 + (i % 2) * 2.2, x > 0 ? -0.3 : 0.3).setFace(i === 0 ? 'happy' : 'chant').pose('cheer'); a.jump(((c.t * 2.2 + i * 0.37) % 1), 1); a.armL.rotation.z += Math.sin(c.t * 10 + i) * 0.2; a.armR.rotation.z -= Math.sin(c.t * 10 + i) * 0.2; });
      const m = C.max.reset().place(0.8, 2, 0).setFace('grin').pose('flex').jump((c.t * 1.8) % 1, 1.4); C.sp.at(lt - c.w('crazy'), [0.8, 0, 2]); } });

  // ───────── BUTTON: Friday nights
  shot({ line: 'Now, every Friday night, nobody goes partying.', set: street, light: 'quiet', sfx: [['tick', 'friday'], ['sad', 'nobody', 0.5]], cam: { pos: [0, 6, 22], look: [0, 5.2, 0], fov: 60, blur: 0.15, push: 0.03 },
    act(lt, c) { street.power = false; closed.visible = lt > c.w('nobody'); if (closed.visible) closed.scale.setScalar(Math.max(0.01, E.back(remap(lt, c.w('nobody'), c.w('nobody') + 0.25)))); } });
  shot({ line: 'They all come to the court,', set: court, sfx: [['whoosh', 0, 0.7]], cam: { pos: [-10, 8, 30], look: [0, 4, 4], fov: 60, blur: 0.12, push: 0, to: { pos: [10, 8, 30] }, ease: 'lin' },
    act(lt, c) { const ring = ['mayor', ...CROWD]; ring.forEach((n, i) => { const a = (i / ring.length) * Math.PI * 1.3 + Math.PI * 0.85; const x = Math.cos(a) * 9 + 3, z = Math.sin(a) * -5 + 6; C[n].reset().place(x, z, Math.atan2(3 - x, 6 - z)).setFace('grin').idle(c.t); }); C.max.reset().place(3, 4, 0).setFace('grin').idle(c.t); dribble(C, C.max, lt); } });
  shot({ line: 'and they chant,', set: court, cam: { pos: [-2, 4.6, 16], look: [-4, 4.4, 4], fov: 58, blur: 0.35, push: 0.04 },
    act(lt, c) { ['neighbor', 'p1', 'p2', 'mayor', 'p5'].forEach((n, i) => { const a = C[n].reset().place(-10 + i * 2.6, 3 + (i % 2) * 1.6, 0.5).setFace(lt < c.w('chant') ? 'grin' : 'say'); if (lt > c.w('chant')) { a.talk(c.t, 1.5); a.pose({ aL: [140, 20], aR: [140, 20] }, 0.7); } else a.idle(c.t); }); } });
  shot({ line: 'Huss, huss, huss.', set: court, sfx: [['thud', 'huss'], ['thud', 0.44], ['thud', 0.88], ['sparkle', 0.88, 0.7]], cam: { pos: [3, 4.8, 18], look: [3, 4.6, 3], fov: 60, blur: 0.2, push: 0.06 },
    act(lt, c) { const h = husses(c), beatK = h.slice(0, 3).reduce((m, x) => (lt >= x ? Math.max(0, 1 - (lt - x) / 0.3) : m), 0), sayIt = beatK > 0;
      C.max.reset().place(3, 4, 0).idle(c.t); dribble(C, C.max, lt, h); C.max.setFace(sayIt ? 'say' : 'grin'); if (sayIt) C.max.talk(c.t, 1.4);
      ['neighbor', 'p1', 'p2', 'p3', 'mayor', 'p4', 'p5', 'p6'].forEach((n, i) => { const x = [-6, -3.4, -8.6, 0, 6, 9.4, 12, -11][i], z = [1, -1.6, -1, -3, -1.6, 0.6, -2.4, 2.2][i]; const a = C[n].reset().place(x, z, x < 3 ? 0.35 : -0.35).setFace(sayIt ? 'chant' : 'grin').pose('cheer', 0.6 + beatK * 0.4); a.hip.position.y += beatK * 0.6; }); } });
});
