/* The journey: turns scroll into a trip through the rooms, with drag, tap, arrow keys and menu jumps. */
import { T, $, clamp, ease, mix, small, still, renderer, scene, camera, sun, sky, wall, drawWindow, MAT, sign, plain, load, makeLabels, letter, wallWord } from './stage.js';
import { S, rooms, items, buildCrate, buildRest, setCrate, enter, air, quarter, TOWNS } from './rooms.js';
import { list, toggle, onChange } from './pack.js';

S.list = list; onChange(() => { S.sent = false; });
$('send').addEventListener('click', () => { S.sent = list.size > 0; });

/* ── Between two rooms stands a thick wall, clad like the crate. It hides the change of scene. ── */
const divider = new T.Group(), planks = new T.InstancedMesh(new T.BoxGeometry(1, 2.16, 14), plain('lacquer'), 12), straps = [0, 1].map(() => new T.Mesh(new T.BoxGeometry(.5, 26, .9), plain('gold')));
let seal; divider.add(planks, ...straps); divider.visible = false; scene.add(divider);
const TRIP = 1.2; let span = 30, thick = 9;

const bar = [...document.querySelectorAll('header a')].map(el => ({ el, x: 0 }));
const secs = rooms.map(r => $(r.id)), texts = secs.map(s => [...s.querySelectorAll('.text')].map(el => ({ el, on: el.dataset.on.split(' ').map(Number) })));
let begin = [], unit = 1, quality = Math.min(devicePixelRatio, 1.5);
function layout() {
  const w = innerWidth, h = innerHeight; S.tall = w / h < 1; S.far = S.tall ? 1 : Math.max(1, 1.65 * h / w);
  renderer.setPixelRatio(quality); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = S.tall ? 36 : 28; camera.updateProjectionMatrix();
  const half = Math.tan(camera.fov * Math.PI / 360) * camera.aspect, z = S.tall ? 20.5 : 18 * S.far;
  thick = 2 * half * (z - 8) * 1.22 + 1; span = 2 * (half * (z + 6) + 1) + thick;
  const m = new T.Matrix4(); for (let i = 0; i < 12; i++) { m.makeScale(thick, 1, 1).setPosition(0, i * 2.2 - 6, 1); planks.setMatrixAt(i, m); } planks.instanceMatrix.needsUpdate = true; planks.computeBoundingSphere();
  straps.forEach((s, i) => s.position.set((i ? 1 : -1) * (thick / 2 - .22), 4, 7.62)); if (seal) { const k = S.tall ? 2.6 : 3; seal.scale.set(k * .92, k, 1); seal.position.set(0, S.tall ? 7.4 : 4, 8.1); }
  secs.forEach((s, i) => { s.style.height = (rooms[i].long + (i < rooms.length - 1 ? TRIP : 1)) * 100 + 'svh'; });
  unit = secs[0].offsetHeight / (rooms[0].long + TRIP); begin = secs.map(s => s.offsetTop);
  for (const b of bar) { const r = b.el.getBoundingClientRect(); b.x = (r.left + r.right) / w - 1; }
}
const stopY = (i, k) => begin[i] + rooms[i].stops[k] * rooms[i].long * unit;
function where(y) {
  let i = rooms.length - 1; while (i > 0 && y < begin[i]) i--;
  const at = (y - begin[i]) / unit, long = rooms[i].long;
  return at <= long || i === rooms.length - 1 ? { a: i, b: i, s: clamp(at / long), k: 0 } : { a: i, b: i + 1, s: 1, k: clamp((at - long) / TRIP) };
}

/* ── Moving through it ── */
let pos = 0, tween = null, jump = null, room = null, now = 0;
function go(y, secs_ = 1.8) { tween = { from: scrollY, to: Math.round(y), t: 0, d: still ? .01 : secs_ }; }
function visit(i, k = 0) {   // near rooms are scrolled to; far ones are flown to directly
  const here = jump ? jump.b : where(pos).a; if (S.held) pick(null);
  if (i === here || (i === here + 1 && !jump)) return go(stopY(i, k), i === here ? 1.8 : 3.4);
  jump = { ...where(pos), b: i, t: 0, k0: k }; jump.k = 0; tween = null; pos = begin[i]; scrollTo(0, begin[i]);
}
for (const e of ['wheel', 'touchstart']) addEventListener(e, () => { tween = null; }, { passive: true });
const entry = { top: 0, frozen: 1, chilled: 1, dry: 1, nonfood: 1, origins: 0, serve: 0, contact: 0 };
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); const id = a.hash.slice(1); visit(rooms.findIndex(r => r.id === id), entry[id]); }));
const rangeTabs = [...$('rangeTabs').children], serveTabs = [...$('serveTabs').children], SERVE = rooms.findIndex(r => r.id === 'serve');
rangeTabs.forEach(b => { b.onclick = () => visit(rooms.findIndex(r => r.id === b.dataset.go), 1); });
serveTabs.forEach((b, k) => { b.onclick = () => { if (S.held) pick(null); go(stopY(SERVE, k)); }; });
let aim = null;
addEventListener('keydown', e => {   // arrow keys and presentation clickers step through it like slides
  if (e.key === 'Escape') return pick(null); if (e.altKey || e.ctrlKey || e.metaKey) return;
  const dir = { PageDown: 1, ArrowRight: 1, PageUp: -1, ArrowLeft: -1 }[e.key]; if (!dir) return; e.preventDefault(); if (jump) return;
  const all = rooms.flatMap((r, i) => r.stops.map((_, k) => stopY(i, k))), from = tween ? aim : scrollY, next = dir > 0 ? all.find(y => y > from + 8) : all.findLast(y => y < from - 8);
  if (next === undefined) return; if (S.held) pick(null); aim = next; go(next, 1.2 + Math.abs(next - scrollY) / unit * .75);
});

/* ── Touch ── */
function pick(it) {
  if (S.held === it) it = null; S.held = it; S.spin = S.spinV = 0; const h = $('held'); h.classList.toggle('on', !!it);
  if (it) { h.children[0].textContent = it.name; h.children[1].textContent = it.note; }
}
$('held').querySelector('button').onclick = () => pick(null);
const ray = new T.Raycaster(), cv = $('set'); let drag = null, view = { s: 0, k: 0 };
function under(e) {
  ray.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, camera); if (!room || view.k) return null;
  const goods = (room.ids || []).filter(id => items[id]?.g.visible).map(id => (items[id].g.userData.item = items[id]).g);
  let o = ray.intersectObjects([...goods, ...room.tap.filter(o => o.visible)], true)[0]?.object; while (o && !o.userData.item && !o.userData.tap) o = o.parent; return o?.userData;
}
cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, far: 0 }; S.dragging = true; });
addEventListener('pointermove', e => {
  S.mx = e.clientX / innerWidth * 2 - 1; S.my = e.clientY / innerHeight * 2 - 1; if (!drag) { hover = e; return; }
  const d = e.clientX - drag.x; drag.x = e.clientX; drag.far += Math.abs(d); if (S.held) S.spinV += d * .0016; else S.turnV += d * .0009;
});
let hover = null;
addEventListener('pointerup', e => {
  if (drag && drag.far < 7 && e.target === cv) { const u = S.held ? null : under(e); if (u?.tap) u.tap(); else if (u?.item && room.packing) toggle(u.item.id); else pick(u?.item || null); }
  drag = null; S.dragging = false;
});
addEventListener('pointercancel', () => { drag = null; S.dragging = false; });
addEventListener('resize', () => {   // turning a phone or resizing the window keeps you in the same scene
  const w = where(tween ? tween.to : pos); layout(); tween = null; pos = begin[w.a] + (w.k ? rooms[w.a].long + w.k * TRIP : w.s * rooms[w.a].long) * unit; scrollTo(0, pos);
});
cv.addEventListener('webglcontextlost', () => location.reload());

const towns = Object.keys(TOWNS).map(name => { const el = document.createElement('span'); el.textContent = name; $('towns').append(el); return { name, el }; });
const SIDE = { Qatar: [12, 12], Bahrain: [-14, -26, 1], 'Saudi Arabia': [-12, 8, 1], Oman: [14, 6], 'United Arab Emirates': [14, -12], Kuwait: [14, -14] }, SIDE_TALL = { ...SIDE, Qatar: [-30, 16], 'Saudi Arabia': [-12, -8, 1], Bahrain: [-12, -34, 1], Kuwait: [10, -34], Oman: [10, 4], 'United Arab Emirates': [10, -26] };

function dressRoom(r) {
  const th = r.theme; room = r; enter(r);
  wall.material.color.set(th.wall); scene.background.set(th.wall); wall.position.z = th.back || 0;
  sun.color.set(th.sun); sun.intensity = th.power; sky.color.set(th.top); sky.groundColor.set(th.low); sky.intensity = th.fill; scene.environmentIntensity = th.env;
  document.body.classList.toggle('dark', !!th.dark); document.querySelector('meta[name=theme-color]').content = th.wall;
  const range = !!document.querySelector(`#rangeTabs [data-go=${r.id}]`);
  document.querySelectorAll('nav a').forEach(a => { const on = a.hash === '#' + r.id || (a.hash === '#frozen' && range); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
  rangeTabs.forEach(b => b.dataset.go === r.id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  $('reach').replaceChildren(...(r.packing ? [] : r.ids || []).filter(id => items[id]).map(id => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = 'Pick up ' + items[id].name; b.onclick = () => { if (view.s < .8) go(stopY(rooms.indexOf(r), r.stops.length - 1), 1.4); pick(items[id]); }; li.append(b); return li; }));
}

const look = new T.Vector3(), MIX = ['x', 'y', 'z', 'ry', 's', 'wing', 'tilt'], blend = (a, b, t) => Object.fromEntries(MIX.map(k => [k, mix(a[k] || 0, b[k] || 0, t)]));
let slow = 0, n = 0;
function step(dt) {
  if (jump) { jump.t += dt / (still ? .02 : 2.6); jump.k = clamp(jump.t); if (jump.t >= 1) { const { b, k0 } = jump; jump = null; if (k0 || rooms[b].stops[0] > .02) go(stopY(b, k0), 2.2); } }
  if (tween) { tween.t = Math.min(1, tween.t + dt / tween.d); const e = tween.t < .5 ? 2 * tween.t * tween.t : 1 - Math.pow(-2 * tween.t + 2, 2) / 2; scrollTo(0, mix(tween.from, tween.to, e)); pos = mix(tween.from, tween.to, e); if (tween.t >= 1) tween = null; }
  else if (!jump) pos += (scrollY - pos) * (still ? 1 : 1 - Math.exp(-dt * 6));
  view = jump || where(pos);

  const A = rooms[view.a], B = rooms[view.b], away = clamp(view.k / .26), u = clamp((view.k - .18) / .82), first = u < .5, r = view.a === view.b || first ? A : B, s = r === A && (first || view.a !== view.b) ? view.s : 0, dir = view.b >= view.a ? 1 : -1;
  if (r !== room || (r.ready && !r.shown)) { r.shown = r.ready; const same = r === room; dressRoom(r); wallWord((r.word && r.word(s)) || [' '], r.wordAt ? { ...r.wordAt(s), ink: r.theme.ink } : wordFor(s, r), !same, dt); }
  S.turn += S.turnV; S.turnV *= .93; S.turn *= room.id === 'origins' || room.id === 'serve' ? .992 : .985; S.spin += S.spinV; S.spinV *= .95; if (!drag) S.spin += (Math.round(S.spin / (Math.PI * 2)) * Math.PI * 2 - S.spin) * .012;
  if (S.held && (view.k > 0 || (s < .3 && !tween))) pick(null);

  const shift = still ? 0 : (first ? dir * ease(u) : -dir * (1 - ease(u))) * span, c0 = A.cam(view.s), c = u > 0 ? (c1 => Object.fromEntries(Object.keys(c0).map(k => [k, mix(c0[k], c1[k], ease(u))])))(B.cam(0)) : c0;
  camera.position.set(c.x + shift + S.mx * .55, c.y - S.my * .3, c.z); camera.lookAt(look.set(c.lx + shift, c.ly, -1)); camera.updateMatrixWorld();
  divider.visible = !still && u > 0 && u < 1; divider.position.x = (first ? dir : -dir) * span / 2;
  const edge = (k, z) => look.set(divider.position.x + k * thick / 2, c.y, z).project(camera).x, l = divider.visible ? Math.min(edge(-1, 8), edge(-1, -6)) : 9, e = divider.visible ? Math.max(edge(1, 8), edge(1, -6)) : 9;
  for (const b of bar) b.el.classList.toggle('on-navy', b.x > l && b.x < e);   // menu text stays readable while the navy wall slides past

  let p = r.crate(s);
  if (u > 0) {
    const mid = { x: shift, y: c.y - .1 + (still ? 0 : Math.sin(S.t * 2.2) * .12), z: S.tall ? 10.8 : 9.7, ry: -.35 * dir, s: S.tall ? .17 : .25, wing: 1, tilt: -.1 * dir };
    if (first) { const pa = A.crate(view.s), w = ease(u, .03, .36); p = blend(pa, mid, w); p.y += Math.sin(w * Math.PI) * 1.1; p.wing = Math.max(pa.wing || 0, ease(u, 0, .14)); }
    else { const w = ease(u, .62, .97); p = blend(mid, p, w); p.y += Math.sin(w * Math.PI) * .9; p.wing = mix(1, r.crate(0).wing || 0, ease(u, .9, 1)); }
  }
  setCrate(p, r.lid(s, r === A && first ? away : 0));
  if (r.ready) r.frame(s, r === A && first ? away : 0);
  if (r.word && r.word(s)) wallWord(r.word(s), r.wordAt ? { ...r.wordAt(s), ink: r.theme.ink } : wordFor(s, r), false, dt); else wallWord([' '], { y: 5, opacity: 0, size: [1, 1], ink: r.theme.ink }, false, dt);
  if (n % 2 === 0) air(!!r.cold);

  const quiet = S.held || view.k > .1;
  texts.forEach((set, i) => set.forEach(({ el, on }) => el.classList.toggle('on', !quiet && rooms[i] === r && s >= on[0] && (s < on[1] || on[1] === 1))));
  $('rangeTabs').classList.toggle('on', !quiet && !!rangeTabs.find(b => b.dataset.go === r.id)); $('serveTabs').classList.toggle('on', !quiet && r.id === 'serve');
  if (r.id === 'serve') { const q = Math.round(quarter(s)); serveTabs.forEach((b, i) => i === q ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); }
  const globe = r.id === 'origins' && r.ready && !quiet ? r.names(s) : [];
  for (const { name, el } of towns) { const at = globe.includes(name) && r.project(name); el.classList.toggle('on', !!at); if (at) { const [dx, dy, left] = (S.tall ? SIDE_TALL : SIDE)[name] || [14, -12]; el.style.transform = `translate(${at[0] + dx}px, ${at[1] + dy}px)` + (left ? ' translateX(-100%)' : ''); } }
  if (hover && n % 6 === 0) { cv.classList.toggle('over', !S.held && hover.target === cv && !!under(hover)); hover = null; }
}
const wordFor = (s, r) => ({ y: (S.tall ? 6.7 : 5.75) + ease(s, .05, .4) * 2.6, opacity: 1 - ease(s, .1, .32), size: S.tall ? [Math.min(10, 13.5 * camera.aspect), 3] : [12, 3.3], ink: r.theme.ink });

function frame(ms) {
  const t = ms / 1000, gap = t - now; now = t; S.t = t; S.dt = Math.min(.05, gap);
  // drop resolution a step whenever the machine can't hold about 45 frames a second
  if (gap < .25) slow += (gap - slow) * .05; if (++n > 60 && slow > .022 && quality > .8) { quality = Math.max(.8, quality * .85); renderer.setPixelRatio(quality); slow = .016; n = 0; }
  if (!still && n % 2) drawWindow(t);
  step(S.dt); renderer.render(scene, camera); requestAnimationFrame(frame);
}

/* ── Start with the opening, then fetch the rest behind it ── */
history.scrollRestoration = 'manual';
const gl = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder), fetchRest = (tries = 8) => Promise.all([gl.loadAsync('models/journey.glb'), new T.TextureLoader().loadAsync('media/land.webp')]).catch(e => { if (!tries) throw e; return new Promise(ok => setTimeout(ok, 3000)).then(() => fetchRest(tries - 1)); });
const rest = fetchRest(); rest.catch(() => {});
const [first, emblem] = await Promise.all([gl.loadAsync('models/burak.glb'), load('media/emblem.svg'), document.fonts.load('40px Marcellus')]);
makeLabels(emblem); seal = new T.Mesh(new T.PlaneGeometry(1, 1), sign.mat); divider.add(seal);
buildCrate(first); rooms[0].build(); rooms[0].ready = true; for (const id of rooms[0].ids) items[id].g.userData.item = items[id];
layout(); drawWindow(0); S.t = performance.now() / 1000; now = S.t; pos = scrollY; step(.016);
await renderer.compileAsync(scene, camera); renderer.render(scene, camera); document.documentElement.classList.remove('loading'); requestAnimationFrame(frame);
window.__set = { S, scene, camera, renderer, rooms, items, go: (id, s) => { const i = rooms.findIndex(r => r.id === id); jump = tween = null; pos = begin[i] + s * rooms[i].long * unit; scrollTo(0, pos); }, crate: () => view };

const [second, land] = await rest;
buildRest(second, land); enter(room); renderer.initTexture(land); for (const r of rooms) if (r.word) for (const s of [0, .35, .65, 1]) renderer.initTexture(letter(r.word(s)).t);
await renderer.compileAsync(scene, camera);
