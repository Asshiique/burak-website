/* The eight rooms the crate visits. Each room says where the crate stands, what the camera does and what moves. */
import { T, scene, camera, renderer, MAT, sign, plain, wall, clamp, ease, out, mix, small, still, paint } from './stage.js';

/* Shared state: tall screen, time, pointer, what is being held, how far something was turned by hand */
export const S = { tall: false, far: 1, t: 0, dt: 0, mx: 0, my: 0, held: null, spin: 0, spinV: 0, turn: 0, turnV: 0, dragging: false, list: new Set(), sent: false };
const V = (x, y, z) => new T.Vector3(x, y, z), v = V(), q = V(), PI = Math.PI;
const bob = (i, a = .09, f = .8) => still ? 0 : Math.sin(S.t * f + i * 1.7) * a;
const group = (...kids) => { const g = new T.Group(); if (kids.length) g.add(...kids); return g; };

/* ── What can be picked up ── */
const INFO = {
  rice: ['Basmati rice', 'Long, separate grains for biryani, pilaf and everyday service.'],
  oil: ['Sunflower oil', 'A light, neutral oil for frying, baking and dressing.'],
  milk: ['Fresh dairy', 'Milk and cream for coffee, baking and the breakfast table.'],
  masala: ['Biryani masala', 'A ready blend for a consistent pot every time.'],
  ghee: ['Desi ghee', 'Clarified butter with a nutty, toasted flavour.'],
  cheese: ['Cheese', 'For slicing, grating and melting.'],
  spice: ['Whole spices', 'The base notes of the kitchen, ready to toast and grind.'],
  cup: ['Cups', 'Hot drink cups with lids.'],
  prawn: ['Prawns', 'Peeled, tail on, frozen and ready to cook.'],
  steak: ['Beef', 'Marbled cuts for the grill.'],
  fries: ['Fries', 'Straight cut, from freezer to fryer.'],
  butter: ['Butter', 'For pastry, sauces and toast.'],
  yoghurt: ['Yoghurt', 'Thick and creamy, for breakfast or marinades.'],
  bag: ['Carrier bags', 'Paper bags with twisted handles.'],
  soap: ['Cleaning supplies', 'For the kitchen, the counter and the hands.'],
  roll: ['Paper rolls', 'For wiping, drying and wrapping.'],
  carton: ['Boxes', 'Flat when they arrive, folded when you need them.'],
};
export const items = {};
const box = new T.Box3();
function addItem(id, node) {
  box.setFromObject(node); const c = box.getCenter(V()), g = group(); g.position.copy(c); g.updateMatrixWorld(true); g.attach(node);
  g.visible = false; scene.add(g); return items[id] = { id, g, name: INFO[id][0], note: INFO[id][1], h: box.max.y - box.min.y, held: 0, back: 0, i: Object.keys(items).length };
}
const dress = root => root.traverse(o => { if (!o.isMesh) return; o.material = MAT[o.material.name] || MAT.card; const clear = o.material === MAT.glass || o.material === MAT.ice; o.castShadow = o.receiveShadow = !clear; if (clear) o.renderOrder = o.material === MAT.ice ? 3 : 2; });

/* ── The crate and its wings ── */
export const crate = group(); scene.add(crate);
const pose = { x: 0, y: 0, z: 0, ry: 0, s: 1, wing: 0, tilt: 0 };
let lid, wings = [];
const nodes = {};

export function buildCrate(gltf) {
  gltf.scene.updateMatrixWorld(true); dress(gltf.scene);
  for (const n of [...gltf.scene.children]) nodes[n.name] = n;
  const hinge = group(); hinge.position.set(0, 2.212, -1.5); hinge.updateMatrixWorld(true); hinge.attach(nodes.lid);
  crate.add(nodes.crate, hinge); lid = hinge;
  for (const id of ['rice', 'oil', 'milk', 'masala', 'ghee', 'cheese', 'spice', 'cup']) addItem(id, nodes[id]);
}

const FEATHERS = [...Array(9)].map((_, i) => ({ u: 1 - i / 8, a: mix(1.18, -.42, i / 8), l: mix(3.5, 1.5, Math.pow(i / 8, .8)), z: i * .012 }))
  .concat([...Array(8)].map((_, i) => ({ u: .96 - i / 8.4, a: mix(1.12, -.3, i / 7), l: mix(1.9, .95, i / 7), z: .14 + i * .01 })));
function buildWings(feather) {
  feather.updateMatrix(); plume.copy(feather.matrix);
  for (const side of [1, -1]) {
    const m = new T.InstancedMesh(feather.geometry, MAT.gold, FEATHERS.length); m.castShadow = true; m.frustumCulled = false;
    const g = group(m); g.position.set(side * 2.2, 1.55, -.35); g.scale.x = side; crate.add(g); wings.push({ g, m });
  }
}
const M = new T.Matrix4(), plume = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P3 = V(), S3 = V();
function setWings(w, t) {
  const beat = still ? .15 : Math.sin(t * 7.5) * .42;
  for (const { g, m } of wings) {
    g.visible = w > .01; if (!g.visible) continue;
    g.rotation.set(0, -.35 - .25 * w, beat * w);
    FEATHERS.forEach((f, i) => {
      const lag = still ? 0 : Math.sin(t * 7.5 - .9 * f.u) * .16 * f.u, a = mix(1.75, f.a, w) + lag * w, l = f.l * mix(.15, 1, w);
      P3.set(f.u * 1.5 * w, f.u * 1.05 * w, f.z); S3.set(l, l * 1.25, l); m.setMatrixAt(i, M.compose(P3, Q.setFromEuler(E.set(0, 0, a)), S3).multiply(plume));
    });
    m.instanceMatrix.needsUpdate = true;
  }
}
export function setCrate(p, open) {
  Object.assign(pose, { wing: 0, tilt: 0, ...p });
  crate.position.set(pose.x, pose.y, pose.z); crate.rotation.set(0, pose.ry, pose.tilt); crate.scale.setScalar(pose.s);
  if (lid) lid.rotation.x = -out(open) * 1.95;
  MAT.oak.emissiveIntensity = open * .3; setWings(pose.wing, S.t);
}

/* Move something from inside the crate to its floating place. to: [x, y, z, turn] */
function start(at, y0) { const c = Math.cos(pose.ry), s = Math.sin(pose.ry), x = at[0] * .92, z = at[1] * .92; return v.set(x * c + z * s, y0, -x * s + z * c).multiplyScalar(pose.s).add(q.set(pose.x, pose.y, pose.z)); }
function float(it, at, to, k, size, { from, rx = 0, arc = 0 } = {}) {
  const r = out(k), slide = ease(k, .3, 1), y0 = .14 + it.h * .39, i = it.i;
  if (from) v.copy(from); else start(at, y0);
  v.x += (to[0] - v.x) * slide; v.z += (to[2] - v.z) * slide; v.y += (to[1] - v.y) * (from ? slide : out(Math.min(1, k * 1.7))) + bob(i) * k + Math.sin(k * PI) * arc;
  it.held += ((S.held === it ? 1 : 0) - it.held) * (1 - Math.exp(-S.dt * 7)); const hd = it.held * it.held * (3 - 2 * it.held);
  q.set(0, S.tall ? .7 : 0, S.tall ? -9.4 : -8.2).applyMatrix4(camera.matrixWorld); v.lerp(q, hd);
  it.back += ((S.held && S.held !== it ? 1 : 0) - it.back) * (1 - Math.exp(-S.dt * 5)); v.z -= it.back * 1.6; v.x *= 1 + it.back * .22;
  it.g.position.copy(v);
  const big = clamp(1.95 / it.h, .7, 1.7);
  it.g.scale.setScalar(mix(mix(.72 * pose.s, size * (S.tall ? .92 : 1), k), big, hd));
  it.g.rotation.set(bob(i, .05, .6) * k + hd * .06 + rx * mix(k, .85, hd), (from ? 0 : pose.ry * (1 - k) + (1 - r) * k * 5) + ((to[3] || 0) + S.mx * .12) * k * (1 - hd) + hd * (S.spin + (still ? 0 : Math.sin(S.t * .9) * .38)), bob(i * 2, .05, .5) * k * (1 - hd) + (to[3] || 0) * -.25 * k * (1 - hd));
  it.g.visible = true;
}
/* Small things that drift around the main ones */
function scatter(list) {
  return list.map(([n, x, y, z, size = .9], i) => { const g = group(nodes[n].clone()); g.visible = false; scene.add(g); return { g, x, y, z, i, size, r: (i * 2.399) % 6 }; });
}
function drift(bits, k, from) {
  for (const b of bits) {
    const e = ease(k, b.i * .05, .55 + b.i * .04), r = out(e), m = S.tall ? .42 : 1; b.g.visible = e > .001; if (!b.g.visible) continue;
    const f = from || pose; b.g.position.set(mix(f.x, b.x * m, ease(e, .1, 1)), mix(f.y + 1, b.y * (S.tall ? 1.15 : 1), r) + bob(b.i, .12, .7), mix(f.z, b.z, e));
    b.g.scale.setScalar(b.size * mix(.6, 1, e)); b.g.rotation.set(b.r + (still ? 0 : S.t * .16 * (b.i % 2 ? 1 : -1)), b.r * 2 + (still ? 0 : S.t * .2) + r * 4, b.r);
  }
}

/* A tube that grows along its length: milk, and the routes on the globe */
function growing(points, radius, material, segs = 260, sides = 12, wobble = 0) {
  const curve = new T.CatmullRomCurve3(points), g = new T.TubeGeometry(curve, segs, 1, sides), pos = g.attributes.position, mid = new Float32Array(pos.count * 4), p = V();
  for (let i = 0; i <= segs; i++) { curve.getPointAt(i / segs, p); for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; mid.set([p.x, p.y, p.z, i / segs], k * 4); } }
  g.setAttribute('mid', new T.BufferAttribute(mid, 4));
  const u = { grow: { value: 0 }, time: { value: 0 }, thick: { value: radius }, wob: { value: wobble } }, mat = material.clone();
  const patch = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = 'attribute vec4 mid; uniform float grow, time, thick, wob;\n' + sh.vertexShader.replace('#include <begin_vertex>', `float live = smoothstep(0.0, 0.05, grow - mid.w) * smoothstep(0.0, 0.02, mid.w);
    float fat = thick * live * (1.0 + wob * (sin(mid.w * 46.0 - time * 2.4) * 0.35 + sin(mid.w * 17.0 + time * 1.3) * 0.5));
    vec3 transformed = mid.xyz + (position - mid.xyz) * fat;`); };
  mat.onBeforeCompile = patch; const m = new T.Mesh(g, mat); m.frustumCulled = false; m.castShadow = !!wobble; m.receiveShadow = !!wobble;
  if (wobble) { m.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.customDepthMaterial.onBeforeCompile = patch; }
  return { m, u, curve };
}

/* Dust in the light; it becomes snow in the cold room */
const N = small ? 90 : 170, dust = new Float32Array(N * 3), seeds = [...Array(N)].map(() => [Math.random(), Math.random(), Math.random()]);
const dot = paint(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
const motes = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(dust, 3)), new T.PointsMaterial({ map: dot, size: .07, transparent: true, depthWrite: false, opacity: .7 }));
motes.frustumCulled = false; scene.add(motes);
export function air(fall) {
  seeds.forEach(([a, b, c], i) => { const t = still ? 0 : S.t; dust[i * 3] = (a - .5) * 19 + Math.sin(t * .3 + b * 9) * .6; dust[i * 3 + 1] = (((b - t * (fall ? .05 + c * .05 : -.006)) % 1) + 1) % 1 * 9; dust[i * 3 + 2] = mix(-4, 9, c); });
  motes.geometry.attributes.position.needsUpdate = true; motes.material.size = fall ? .13 : .06; motes.material.opacity = fall ? .85 : .55;
}

/* ── Rooms ── */
const SAND = { wall: '#efd395', sun: '#fff2d8', power: 5, top: '#fff4de', low: '#c9a566', fill: .85, ink: '#26364f', env: .62 };
const NIGHT = { wall: '#30477a', sun: '#d6e5ff', power: 5.6, top: '#a9c4f4', low: '#24365f', fill: 1.05, ink: '#f3d894', env: .5, dark: true };
const ICE = { wall: '#86aedd', sun: '#f4f9ff', power: 4.3, top: '#cfe3ff', low: '#6f97cc', fill: 1.15, ink: '#26364f', env: .75 };
const CREAM = { wall: '#f8f0dc', sun: '#fffaf0', power: 4.4, top: '#ffffff', low: '#dccfae', fill: 1.05, ink: '#26364f', env: .66 };
const SAFFRON = { wall: '#e3a850', sun: '#ffe9bd', power: 5, top: '#ffe2ae', low: '#b06a1c', fill: .95, ink: '#26364f', env: .6 };
const KRAFT = { wall: '#d9b98d', sun: '#fff3df', power: 4.8, top: '#fff2dd', low: '#a98658', fill: .9, ink: '#26364f', env: .62 };

export const camAt = (o = {}) => S.tall ? { x: 0, y: 4.6, z: 20.5, lx: 0, ly: 3.2, ...o.tall } : { x: 0, y: 4, z: 18 * S.far, lx: 0, ly: 3.8, ...o.wide };
const stand = (wide, tall) => () => ({ x: 0, y: 0, z: 0, ry: 0, s: 1, wing: 0, ...(S.tall ? tall : wide) });
// how far item i is out of the crate, given progress through the room and how far it has been packed away again
const outOf = (s, away, i, a = .16, d = .32) => ease(s, a + i * .035, a + d + i * .035) * (1 - ease(away, i * .04, .55 + i * .04));
const lidOf = (s, away) => ease(s, .05, .28) * (1 - ease(away, .6, 1));

const PLACES = {
  rice: { at: [-1.15, -.35], wide: [-4.9, 4.55, .6, .22], tall: [-1.75, 7.3, 0, .2], size: 1.02 },
  oil: { at: [.2, -.55], wide: [2.95, 4.6, .2, -.2], tall: [1.45, 6.9, 0, -.2], size: .98 },
  milk: { at: [1.4, -.6], wide: [-2.75, 3.85, .9, .1], tall: [-.15, 8.0, -.4, .1], size: .9 },
  masala: { at: [1.05, .6], wide: [.15, 5.3, -.4, -.32], tall: [1.6, 4.45, .4, -.3], size: .95 },
  ghee: { at: [-.45, .75], wide: [5.15, 5.3, .5, -.25], tall: [-1.7, 5.35, .5, .25], size: .95 },
  cheese: { at: [-1.35, .7], wide: [-1.15, 3.55, 1.7, .3], tall: [.0, 4.0, 1.4, .2], size: .92 },
  spice: { at: [.45, .2], wide: [1.5, 3.55, 1.5, .25], tall: [.35, 5.95, .9, .15], size: .95 },
  cup: { at: [.35, .95], wide: [4.45, 3.1, 1.3, .15], tall: [2.0, 3.0, 1.2, .1], size: .9 },
};
const place = (id, p, k, opt) => float(items[id], p.at || [0, 0], S.tall ? p.tall : p.wide, k, p.size || .95, opt);

export const rooms = [];
const room = o => { rooms.push({ things: [], tap: [], ready: false, lid: lidOf, cam: () => camAt(), crate: stand({}, {}), theme: SAND, word: null, build() {}, frame() {}, ...o }); };

/* 1. The crate opens */
room({
  id: 'top', long: 3, stops: [0, .97], word: () => S.tall ? ['A world', 'of taste'] : ['A world of taste'],
  wordAt: s => ({ y: (S.tall ? 6.3 : 5.5) + ease(s, .1, .5) * 3, opacity: 1 - ease(s, .2, .42), size: S.tall ? [Math.min(11, 14.2 * camera.aspect), 9] : [Math.min(15, 13.2 * camera.aspect / 1.6), 9] }),
  lid: (s, away) => ease(s, .1, .34) * (1 - ease(away, .6, 1)),
  crate: s => ({ x: 0, y: 0, z: 0, ry: -.42 + ease(s, 0, .24) * .42 + S.turn, s: 1, wing: 0 }),
  cam(s) { const hi = ease(s, .22, .8), open = ease(s, .1, .34); return S.tall ? { x: 0, y: 3.4 + hi * 1.4 + open * (1 - hi) * 1.1, z: 20.5, lx: 0, ly: 2.7 + hi * 1.3 } : { x: 0, y: 3 + hi + open * (1 - hi) * 1.1, z: (15.4 + hi * 2.6 - ease(s, 0, .2) * (1 - hi) * 1.2) * S.far, lx: 0, ly: 2.75 + hi * 1.05 }; },
  build() { this.ids = Object.keys(PLACES); this.bits = scatter([['lemon', -3.6, 6.4, -.5], ['chilli', -1.4, 6.0, .3], ['anise', 1.75, 6.6, .4], ['cinnamon', -6.6, 6.7, -1], ['anise', -.1, 4.1, 2.2], ['lemon', 3.9, 6.75, -1], ['chilli', 3.1, 2.65, 2], ['cinnamon', 6.35, 3.7, -.4], ['anise', -6.7, 4.2, -.4], ['chilli', -3.2, 2.7, .6], ['anise', 6.3, 6.6, -.6]]); },
  frame(s, away) {
    this.ids.forEach((id, i) => place(id, PLACES[id], ease(s, .22 + i * .045, .48 + i * .045) * (1 - ease(away, i * .04, .55 + i * .04))));
    drift(this.bits, ease(s, .3, .84) * (1 - ease(away, 0, .7)));
  },
});

/* 2. Frozen: a block of ice comes out, then breaks */
const spot = V(), ray = new T.Raycaster(), flatZ = new T.Plane(V(0, 0, 1), -1);
room({
  id: 'frozen', long: 1.8, stops: [0, .92], theme: ICE, word: () => ['Frozen'], cold: true,
  build() {
    this.ice = group(); scene.add(this.ice); this.shards = [];
    for (let i = 0; nodes['ice' + i]; i++) { const m = nodes['ice' + i], c = m.position.clone(); c.y -= 1.45; this.ice.add(m); this.shards.push({ m, c, push: V(), r: [(i * 1.7) % 2 - 1, (i * 2.3) % 2 - 1, (i * 3.1) % 2 - 1] }); }
    this.extra = [[-.85, .75, .1], [.95, -.7, .3], [-.2, -.95, -.2]].map((c, i) => { const g = group(nodes.prawn.clone()); g.visible = false; scene.add(g); return { g, c: V(...c), to: [[-3.1, 6.7, -.6], [5.9, 6.4, -.8], [-6.4, 6.2, -.9]][i], tall: [[-1.9, 7.9, -.4], [1.9, 7.4, -.6], [-2.2, 5.0, -.4]][i], i }; });
    const pea = new T.InstancedMesh(new T.SphereGeometry(.13, 18, 12), plain('stem', { color: '#7fb23f', roughness: .35 }), 34); pea.castShadow = true; pea.frustumCulled = false; pea.visible = false; scene.add(pea); this.peas = pea;
    this.pea = [...Array(34)].map((_, i) => { const a = i * 2.399, r = Math.sqrt(i / 34); return { c: V(Math.cos(a) * r * 1.2, Math.sin(a * 1.3) * 1.1, Math.sin(a) * r * .6), to: V(Math.cos(a) * (2 + r * 5.6), 5 + Math.sin(a) * (1 + r * 1.9), Math.sin(a * 2) * 1.6) }; });
    this.ids = ['prawn', 'steak', 'fries'];
  },
  frame(s, away) {
    const back = 1 - ease(away, 0, .75), up = ease(s, .16, .46) * back, b = ease(s, .5, .86) * back, y = mix(1.35, S.tall ? 5.6 : 4.95, out(up)), size = mix(.62, S.tall ? .8 : 1.02, up);
    this.ice.position.set(0, y, mix(0, .4, up)); this.ice.scale.setScalar(size); this.ice.rotation.y = (1 - up) * -1.1 + S.turn * 1.4 + (still ? 0 : Math.sin(S.t * .3) * .12); this.ice.visible = up > .001; this.ice.updateMatrixWorld();
    ray.setFromCamera({ x: S.mx, y: -S.my }, camera); ray.ray.intersectPlane(flatZ, spot); this.ice.worldToLocal(spot);
    for (const { m, c, push, r } of this.shards) {
      const e = out(b), wide = S.tall ? 1.0 : 2.3; q.set(c.x * (1 + e * wide), c.y * (1 + e * 1.15), c.z * (1 + e * 1.5) - e * .3);
      const dx = q.x - spot.x, dy = q.y - spot.y, d = Math.hypot(dx, dy) || 1, f = b * Math.max(0, 1.7 - d) * .55; push.lerp(v.set(dx / d * f, dy / d * f, f * .3), .08);
      m.position.copy(q).add(push); m.position.y += bob(c.x * 9, .07) * b; m.rotation.set(r[0] * e * 1.1 + push.y, r[1] * e * 1.4 + (still ? 0 : S.t * .1 * r[2] * b) + push.x, r[2] * e * .9); m.scale.setScalar(1 - e * .28);
    }
    const inside = (x, yy, z) => V(x, yy, z).multiplyScalar(size).applyAxisAngle(q.set(0, 1, 0), this.ice.rotation.y).add(this.ice.position), seen = up > .02;
    place('prawn', { wide: [-3.2, 4.0, 1.7, .25], tall: [-1.15, 6.6, 1.2, .2], size: 1.55 }, b, { from: inside(-.75, -.1, .3) });
    place('steak', { wide: [.1, 5.2, 1.1, .12], tall: [.35, 5.0, 1.2, .1], size: 1.25 }, b, { from: inside(.35, .45, 0), rx: 1.12 });
    place('fries', { wide: [3.55, 4.2, 1.5, -.2], tall: [1.25, 6.75, .8, -.2], size: 1.2 }, b, { from: inside(.7, -.45, .1) });
    for (const id of this.ids) { items[id].g.visible = seen; const k = mix(.5 * size, 1, Math.max(b, items[id].held)); items[id].g.scale.multiplyScalar(k); }
    for (const e of this.extra) { e.g.visible = seen; if (!seen) continue; const f = inside(e.c.x, e.c.y, e.c.z), to = S.tall ? e.tall : e.to; e.g.position.set(mix(f.x, to[0], b), mix(f.y, to[1], b) + bob(e.i + 3) * b, mix(f.z, to[2], b)); e.g.scale.setScalar(mix(.55 * size, 1, b)); e.g.rotation.set(e.i + b, e.i * 2 + (still ? 0 : S.t * .25 * b), e.i * 1.3); }
    this.peas.visible = seen; this.pea.forEach((p, i) => { const f = inside(p.c.x, p.c.y, p.c.z), m = S.tall ? .42 : 1; P3.set(mix(f.x, p.to.x * m, b), mix(f.y, p.to.y, b) + bob(i, .08) * b, mix(f.z, p.to.z, b)); this.peas.setMatrixAt(i, M.compose(P3, Q.identity(), S3.setScalar(mix(.55, 1, b)))); }); this.peas.instanceMatrix.needsUpdate = true;
  },
});

/* 3. Chilled: milk winds up out of the crate */
room({
  id: 'chilled', long: 1.7, stops: [0, .9], theme: CREAM, word: () => ['Chilled'],
  build() {
    const path = m => [[0, .9, 0], [.7, 2.3, .4], [2.3, 3.1, 1.5], [.6, 3.5, 2.7], [-2.7, 3.3, 2.2], [-4.3, 4.6, .3], [-2.4, 6.1, -1.5], [1.1, 6.3, -1.6], [4.2, 5.9, -.6], [5.7, 4.6, 1.0], [4.4, 3.3, 2.0], [3.3, 3.1, 1.9]].map(([x, y, z]) => V(x * m, m < 1 ? y * 1.22 : y, z));
    this.rib = [growing(path(1), .2, plain('milk'), 300, 14, .55), growing(path(.43), .14, plain('milk'), 300, 14, .55)]; for (const r of this.rib) { r.m.visible = false; scene.add(r.m); }
    const drops = new T.InstancedMesh(new T.SphereGeometry(1, 18, 14), plain('milk'), 22); drops.castShadow = true; drops.frustumCulled = false; scene.add(drops); drops.visible = false; this.drops = drops;
    this.bits = scatter([['yoghurt', 5.9, 6.4, -1, .95], ['cheese', -6.1, 6.3, -1.2, .6], ['yoghurt', -6.7, 4.0, -.6, .8]]);
    this.ids = ['milk', 'cheese', 'butter', 'yoghurt'];
  },
  frame(s, away) {
    const at = { milk: { at: [1.2, -.4], wide: [-1.9, 4.75, .2, .12], tall: [-1.2, 6.9, 0, .1], size: 1.2 }, cheese: { at: [-1.2, .4], wide: [1.55, 5.0, .3, .35], tall: [1.2, 7.0, .2, .3], size: 1.15 }, butter: { at: [-.1, .6], wide: [-3.75, 3.35, 1.3, .4], tall: [-1.1, 4.9, 1.2, .3], size: 1.15 }, yoghurt: { at: [.6, .3], wide: [3.6, 4.25, 1, -.2], tall: [1.25, 5.0, .9, -.2], size: 1.35 } };
    this.ids.forEach((id, i) => place(id, at[id], outOf(s, away, i, .2)));
    const g = ease(s, .2, .92) * (1 - ease(away, 0, .7)), r = this.rib[S.tall ? 1 : 0]; this.rib.forEach(x => x.m.visible = x === r && g > .005); r.u.grow.value = g * 1.06; r.u.time.value = still ? 0 : S.t;
    this.drops.visible = g > .05; for (let i = 0; i < 22; i++) { const u = (i + .5) / 22, k = clamp((g - u) * 9), a = i * 2.4; r.curve.getPointAt(u, P3); P3.x += Math.cos(a) * .42; P3.y += Math.sin(a) * .42 + bob(i, .06); this.drops.setMatrixAt(i, M.compose(P3, Q.identity(), S3.setScalar((.035 + (i % 4) * .024) * k * (S.tall ? .8 : 1.15)))); } this.drops.instanceMatrix.needsUpdate = true;
    drift(this.bits, ease(s, .3, .85) * (1 - ease(away, 0, .7)));
  },
});

/* 4. Dry goods: the spice souk */
const SPICES = [['Turmeric', '#eaa21a'], ['Paprika', '#c2371c'], ['Cardamom', '#8da04c'], ['Rice', '#f7ecd2'], ['Sumac', '#7e2433'], ['Cinnamon', '#8a4a24']];
room({
  id: 'dry', long: 1.8, stops: [0, .92], theme: SAFFRON, word: () => ['Dry goods'], cam: s => { const k = ease(s, .1, .45), a = camAt(); return S.tall ? { ...a, y: a.y + k * .6, ly: a.ly - k * .25 } : { ...a, y: a.y + k * .9, ly: a.ly - k * 1.15 }; },
  build() {
    this.bowls = SPICES.map(([name, colour], i) => {
      const heap = nodes.mound.clone(), skin = MAT.mound.clone(); skin.color.set(colour); heap.traverse(o => { if (o.isMesh) o.material = skin; }); heap.position.y = .45; const g = group(nodes.bowl.clone(), heap); g.visible = false; scene.add(g);
      const b = { g, heap, i, colour, hop: 0 }; g.userData.tap = () => this.puff(b); return b;
    });
    const n = small ? 90 : 150, dustMat = plain('mound', { map: null, bumpMap: null }); this.puffs = new T.InstancedMesh(new T.TetrahedronGeometry(.05), dustMat, n); this.puffs.frustumCulled = false; this.puffs.visible = false; scene.add(this.puffs);
    this.grains = [...Array(n)].map(() => ({ p: V(), v: V(), life: 0 }));
    this.bits = scatter([['anise', -5.9, 5.4, -.8, 1], ['cinnamon', 6.7, 5.7, -1, 1], ['chilli', -2.7, 5.9, -.4, 1], ['anise', 3.0, 5.9, -.6, .9], ['chilli', 7.0, 3.3, -.3, .9]]);
    this.ids = ['rice', 'oil', 'masala', 'ghee', 'spice'];
    this.tap = this.bowls.map(b => b.g);
  },
  puff(b) { b.hop = 1; this.puffs.material.color.set(b.colour); for (const g of this.grains) { const a = Math.random() * 6.28, r = Math.random(); g.p.copy(b.g.position).add(q.set(Math.cos(a) * r * .35, b.g.scale.x * 1.2, Math.sin(a) * r * .35)); g.v.set(Math.cos(a) * (.4 + r), 2.2 + Math.random() * 2.6, Math.sin(a) * (.4 + r)); g.life = 1; } },
  frame(s, away) {
    const at = { rice: { at: [-1.15, -.35], wide: [-3.95, 4.3, 0, .2], tall: [-1.45, 7.1, 0, .2] }, oil: { at: [.2, -.55], wide: [3.75, 4.3, 0, -.2], tall: [1.45, 6.9, 0, -.2] }, masala: { at: [1.05, .6], wide: [1.75, 4.75, -.2, -.25], tall: [.15, 5.5, -.2, -.2] }, ghee: { at: [-.45, .75], wide: [5.7, 4.1, .2, -.25], tall: [1.6, 4.75, .5, -.25] }, spice: { at: [.45, .2], wide: [-1.65, 4.8, .2, .22], tall: [-1.65, 4.85, .4, .2] } };
    this.ids.forEach((id, i) => place(id, at[id], outOf(s, away, i)));
    const where = S.tall ? [[-2.35, 1.0], [-1.45, 2.3], [-.5, 2.7], [.5, 2.7], [1.45, 2.3], [2.35, 1.0]] : [[-6.8, -1.7], [-5.0, -.9], [-3.2, -.1], [3.2, -.1], [5.0, -.9], [6.8, -1.7]], w = S.tall ? .47 : .8;
    for (const b of this.bowls) {
      const k = ease(s, .3 + b.i * .05, .58 + b.i * .05) * (1 - ease(away, b.i * .04, .6 + b.i * .04)), grow = ease(s, .5 + b.i * .05, .8 + b.i * .05) * (1 - ease(away, 0, .3)), [x, z] = where[b.i];
      b.hop *= Math.exp(-S.dt * 5); b.g.visible = k > .002; start([(b.i - 2.5) * .45, 0], .5); b.g.position.set(mix(v.x, x, ease(k, .1, 1)), mix(.5, 0, k) + Math.sin(k * PI) * 3.1 + Math.sin(b.hop * PI) * .18, mix(v.z, z, ease(k, .1, .9)));
      b.g.scale.setScalar(mix(.35, w, k)); b.g.rotation.y = k * 4 + b.i; b.heap.scale.set(mix(.86, .92, grow), Math.max(.03, grow) * (1 + b.hop * .12), mix(.86, .92, grow));
    }
    let any = false; this.grains.forEach((g, i) => { if (g.life > 0) { any = true; g.life -= S.dt * .75; g.v.y -= 7.5 * S.dt; g.p.addScaledVector(g.v, S.dt); if (g.p.y < .03) { g.p.y = .03; g.v.set(0, 0, 0); } } this.puffs.setMatrixAt(i, M.compose(g.p, Q.setFromEuler(E.set(i, i * 2, g.life * 9)), S3.setScalar(clamp(g.life * 3)))); }); this.puffs.visible = any; this.puffs.instanceMatrix.needsUpdate = true;
    drift(this.bits, ease(s, .3, .85) * (1 - ease(away, 0, .7)));
  },
});

/* 5. Non-food: a flat sheet folds itself into a box */
function makeCarton() {
  const W = 1.6, H = 1.5, D = 1.15, t = .03, card = plain('card'), kraft = plain('kraft', { side: T.FrontSide }), root = group(), hinges = [];
  const panel = (w, h) => { const m = new T.Mesh(new T.BoxGeometry(w - .015, h - .015, t), [kraft, kraft, kraft, kraft, card, kraft]); m.castShadow = m.receiveShadow = true; return m; };
  const hinge = (parent, x, y, axis, dir, m, mx, my) => { const g = group(m); g.position.set(x, y, 0); m.position.set(mx, my, 0); parent.add(g); hinges.push([g, axis, dir]); return g; };
  const front = panel(W, H), mark = new T.Mesh(new T.PlaneGeometry(.86, .93), sign.mat); mark.position.z = t / 2 + .004; front.add(mark); root.add(front);
  const right = hinge(root, W / 2, 0, 'y', 1, panel(D, H), D / 2, 0); hinge(right, D, 0, 'y', 1, panel(W, H), W / 2, 0); hinge(root, -W / 2, 0, 'y', -1, panel(D, H), -D / 2, 0);
  hinge(root, 0, H / 2, 'x', -1, panel(W, D), 0, D / 2); hinge(root, 0, -H / 2, 'x', 1, panel(W, D), 0, -D / 2);
  root.userData.fold = f => { root.position.z = f * D / 2; hinges.forEach(([g, axis, dir], i) => { const k = i > 2 ? ease(f, .55, 1) : ease(f, i * .1, .7); g.rotation[axis] = dir * k * PI / 2; }); };
  root.userData.fold(1); return root;
}
room({
  id: 'nonfood', long: 1.8, stops: [0, .9], theme: KRAFT, word: () => ['Non-food'],
  build() { this.bits = scatter([['cup', 6.2, 6.3, -1, .72], ['cup', -6.2, 6.4, -1, .72], ['roll', 2.0, 6.75, -1.6, .55], ['cup', -6.9, 3.9, -.6, .6]]); this.ids = ['carton', 'bag', 'cup', 'soap', 'roll']; },
  frame(s, away) {
    const at = { carton: { at: [0, 0], wide: [-.1, 4.75, .8, -.42], tall: [0, 6.0, .4, -.4], size: 1.15 }, bag: { at: [-1.1, .3], wide: [-4.1, 4.5, .4, .25], tall: [-1.35, 7.6, -.4, .2], size: 1.05 }, cup: { at: [1.1, .4], wide: [2.6, 4.3, 1.1, -.12], tall: [1.35, 7.5, -.2, -.1], size: 1.0 }, soap: { at: [.5, -.4], wide: [4.7, 4.55, .2, -.2], tall: [1.6, 4.7, .6, -.2], size: 1.0 }, roll: { at: [-.6, -.5], wide: [-2.35, 3.5, 1.4, .3], tall: [-1.5, 4.8, .7, .3], size: .85 } };
    this.ids.forEach((id, i) => place(id, at[id], outOf(s, away, i, .14), id === 'roll' ? { rx: .35 } : undefined));
    const c = items.carton; c.node.userData.fold(Math.max(ease(s, .45, .88) * (1 - ease(away, 0, .3)), c.held)); if (s < .16) c.g.visible = false;
    if (s < .5) c.g.scale.multiplyScalar(mix(.35, 1, ease(s, .16, .42)));   // the flat sheet is bigger than the crate, so it comes out small
    drift(this.bits, ease(s, .3, .85) * (1 - ease(away, 0, .7)));
  },
});

/* 6. Where it comes from: the crate flies around a gold and navy globe */
const DXB = [55.3, 25.2], DEN = [10.2, 56.1], NED = [5.3, 52.1], GULF = { 'Saudi Arabia': [46.7, 24.7], Kuwait: [47.9, 29.3], Bahrain: [50.55, 26.1], Qatar: [51.5, 25.3], Oman: [58.4, 23.6] };
export const TOWNS = { 'United Arab Emirates': DXB, Denmark: DEN, Netherlands: NED, ...GULF };
const onGlobe = ([lon, lat], r = 1) => { const a = lon * PI / 180, b = lat * PI / 180; return V(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, -Math.sin(a) * Math.cos(b) * r); };
const track = (rows, s) => { let i = 1; while (i < rows.length - 1 && s > rows[i][0]) i++; const [a, ...A] = rows[i - 1], [b, ...B] = rows[i], k = ease(s, a, b); return A.map((x, j) => mix(x, B[j], k)); };
const R = 3;
room({
  id: 'origins', long: 3.6, stops: [.08, .36, .58, .93], theme: { ...NIGHT, wall: '#25386a', power: 4.6 }, air: true,
  names: s => s < .22 ? ['United Arab Emirates'] : s < .47 ? ['Denmark'] : s < .7 ? ['Netherlands'] : ['United Arab Emirates', ...Object.keys(GULF)],
  lid: () => 0,
  mid() { return S.tall ? V(0, 5.4, -1.4) : V(2.7, 4.3, -1.2); },
  cam(s) {
    const c = this.mid(), [near] = track([[.1, 0], [.34, .62], [.58, .66], [.68, .2], [.92, 1]], s), half = Math.tan(camera.fov * PI / 360), z = mix(S.tall ? 24 : 18, S.tall ? 12.5 : 9.2, near), d = z - c.z - R;
    const x = S.tall ? 0 : c.x - mix(.27, .16, near) * half * camera.aspect * mix(d + R, d, near), y = S.tall ? c.y - .17 * half * d * 2 : mix(4.2, c.y, near); return { x, y, z, lx: x, ly: y };
  },
  crate(s) {
    const c = this.mid(), g = this.ball; if (!g) return { x: c.x - 3, y: 6, z: 2, ry: .2, s: .25, wing: 1 };
    this.spin(s); const at = s < .5 ? P3.copy(onGlobe(DEN)).lerp(onGlobe(NED), ease(s, .42, .5)) : P3.copy(onGlobe(NED)).lerp(onGlobe(DXB), ease(s, .66, .84)); at.normalize().multiplyScalar(1.2 + Math.sin(ease(s, .66, .84) * PI) * .12); g.localToWorld(at);
    const k = ease(s, .1, .34), x0 = c.x - (S.tall ? 1.7 : 3.4), y0 = c.y + (S.tall ? 3.3 : 1.5);
    return { x: mix(x0, at.x - .1, k), y: mix(y0, at.y + .34, k) + bob(1, .05, 2), z: mix(2.2, at.z, k), ry: mix(.45, .25, k), s: mix(S.tall ? .2 : .27, .115, k), wing: 1, tilt: bob(2, .05, 1.5) };
  },
  spin(s) { const [lon, lat] = track([[0, 78, 22], [.12, 60, 24], [.34, 12, 52], [.44, 12, 52], [.56, 6, 50], [.64, 6, 50], [.84, 50, 25.5]], s); this.ball.rotation.set(lat * PI / 180, -PI / 2 - lon * PI / 180 + S.turn * .8 + (still ? 0 : Math.sin(S.t * .25) * .03), 0); this.ball.updateMatrixWorld(); },
  build({ land }) {
    land.colorSpace = T.NoColorSpace; land.anisotropy = 8; land.wrapS = T.RepeatWrapping;
    const mat = new T.MeshStandardMaterial({ color: '#1f3666', roughness: .42, metalness: .1 });
    mat.onBeforeCompile = sh => {
      sh.uniforms.land = { value: land }; sh.vertexShader = 'varying vec2 vLand;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = uv;');
      sh.fragmentShader = 'uniform sampler2D land; varying vec2 vLand;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `float raw = texture2D(land, vLand).r, wd = max(fwidth(raw), 0.02), dry = smoothstep(0.5 - wd, 0.5 + wd, raw);
          vec2 cell = abs(fract(vLand * vec2(24.0, 12.0) - 0.5) - 0.5) / fwidth(vLand * vec2(24.0, 12.0)); float lines = (1.0 - min(min(cell.x, cell.y), 1.0)) * 0.3 * (1.0 - dry);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.61, 0.15), max(dry, lines));`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.36, dry);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.85, dry);')
        .replace('#include <normal_fragment_maps>', `{ float hh = smoothstep(0.15, 0.85, raw); vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); normal = normalize(abs(det) * normal - 0.028 * sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2)); }`);
    };
    this.ball = new T.Mesh(new T.SphereGeometry(1, 96, 64), mat); this.ball.castShadow = this.ball.receiveShadow = true; this.ball.scale.setScalar(R);
    const gold = plain('gold', { envMapIntensity: 1.5 }), ring = new T.Mesh(new T.TorusGeometry(R * 1.09, .075, 16, 140), gold), post = new T.Mesh(new T.LatheGeometry([[0, 0], [1.25, 0], [1.3, .06], [1.24, .14], [.5, .24], [.2, .42], [.13, .8], [.19, 1.0], [.11, 1.25], [.11, 4]].map(p => new T.Vector2(...p)), 56), gold); ring.castShadow = post.castShadow = true; this.post = post;
    for (const y of [1, -1]) { const p = new T.Mesh(new T.SphereGeometry(.13, 20, 14), gold); p.position.y = y * R * 1.09; ring.add(p); }
    const glow = plain('gold', { emissive: '#ffc44d', emissiveIntensity: .7, metalness: .4, vertexColors: false });
    this.routes = [[DEN, DXB, .34, .84], [NED, DXB, .56, .86], ...Object.values(GULF).map((g, i) => [DXB, g, .82 + i * .012, .92 + i * .012])].map(([a, b, from, to]) => {
      const A = onGlobe(a), B = onGlobe(b), far = A.angleTo(B), pts = [...Array(25)].map((_, i) => { const t = i / 24; return A.clone().lerp(B, t).normalize().multiplyScalar(1.004 + Math.sin(t * PI) * far * .2); }), g = growing(pts, far > .4 ? .0065 : .0042, glow, 80, 8); this.ball.add(g.m); return { g, from, to };
    });
    const pin = new T.InstancedMesh(new T.SphereGeometry(.014, 16, 12), glow, Object.keys(TOWNS).length); Object.values(TOWNS).forEach((p, i) => { pin.setMatrixAt(i, M.compose(onGlobe(p, 1.006), Q.identity(), S3.setScalar(i === 0 ? 1.4 : .9))); }); this.ball.add(pin);
    this.stand = group(ring, post); scene.add(this.stand, this.ball); this.things.push(this.stand, this.ball); this.ring = ring;
  },
  frame(s) { const c = this.mid(); this.ball.position.copy(c); this.ring.position.copy(c); this.post.visible = !S.tall; this.post.position.set(c.x, 0, c.z); this.post.scale.set(1, (c.y - R * 1.09) / 4, 1); for (const { g, from, to } of this.routes) g.u.grow.value = ease(s, from, to) * 1.06; },
  project(town) { v.copy(onGlobe(TOWNS[town], 1.02)); this.ball.localToWorld(v); const front = q.copy(v).sub(this.ball.position).dot(P3.copy(camera.position).sub(v)) > 0; v.project(camera); return front && Math.abs(v.x) < .97 && Math.abs(v.y) < .95 ? [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight] : null; },
});

/* 7. Who we supply: four small places on a turntable */
const HOLD = [.05, .35, .65, .95];
export const quarter = s => { let i = 0; while (i < 3 && s > HOLD[i + 1]) i++; return i === 3 || s < HOLD[0] ? (s < HOLD[0] ? 0 : 3) : i + ease((s - HOLD[i]) / (HOLD[i + 1] - HOLD[i]), .3, .8); };
const WHO = ['Caterers', 'Restaurants', 'Supermarkets', 'Wholesalers'];
room({
  id: 'serve', long: 3.4, stops: HOLD, theme: { ...SAND, back: -5.2 }, lid: () => 0, word: s => [WHO[Math.round(quarter(s))]],
  wordAt: s => { const f = quarter(s) % 1; return { y: S.tall ? 6.1 : 7.05, opacity: 1 - ease(Math.min(f, 1 - f), .02, .3), size: S.tall ? [Math.min(10.5, 15 * camera.aspect), 2.3] : [10, 2.2] }; },
  base: () => S.tall ? { x: 0, z: -3, s: .56 } : { x: 1.9, z: -3.7, s: .88 },
  cam: () => camAt({ wide: { y: 5.3, ly: 3.35 }, tall: { y: 5.6, ly: 2.7 } }),
  crate(s) { const b = this.base(), f = quarter(s) % 1, up = Math.sin(clamp(f * 1.6 - .3) * PI); return { x: b.x, y: 4.14 * b.s + up * .5 + bob(1, .03, 1.4) * up, z: b.z, ry: .0 + up * .3, s: b.s * .5, wing: .35 + up * .65 }; },
  build() {
    this.table = group(nodes.turn); scene.add(this.table); this.things.push(this.table);
    this.spots = ['cater', 'rest', 'market', 'store'].map((n, i) => { const g = group(nodes[n]); nodes[n].position.z += 2.5; g.rotation.y = i * PI / 2; const m = group(nodes.mini.clone()); g.add(m); this.table.add(g); return { g, m, x: [-1.75, .1, 1.35, 1.65][i], z: [4.35, 4.45, 4.15, 4.2][i], i }; });
    this.tap = this.spots.map(p => p.m); this.spots.forEach(p => { p.hop = 0; p.m.userData.tap = () => { p.hop = 1; }; });
  },
  frame(s) {
    const b = this.base(), a = quarter(s); this.table.position.set(b.x, .5 * b.s, b.z); this.table.scale.setScalar(b.s); this.table.rotation.y = -a * PI / 2 + S.turn * 1.2 + (still ? 0 : Math.sin(S.t * .35) * .035) - .06;
    for (const p of this.spots) { p.g.visible = Math.abs(a - p.i) < 1.15 || S.dragging; p.hop *= Math.exp(-S.dt * 3.4); const k = ease(1 - Math.abs(a - p.i) * 2.2), h = p.i ? 1 - out(k) : 0; p.m.visible = h < .98; p.m.position.set(p.x, h * 4.2 + Math.abs(Math.sin(p.hop * PI * 2)) * .7 * p.hop, p.z); p.m.rotation.y = h * 2.4 - .25 + p.hop * 3; p.m.scale.setScalar(.78 * (1 - h * .5)); }
  },
});

/* 8. Pack your own crate */
export const CHOICES = ['rice', 'oil', 'spice', 'ghee', 'milk', 'cheese', 'butter', 'yoghurt', 'prawn', 'steak', 'fries', 'carton'];
room({
  id: 'contact', long: 1.1, stops: [.98], packing: true, theme: { ...SAND, wall: '#ecc77c' },
  lid: s => ease(s, .1, .4) * (S.sent ? 0 : 1),
  cam: () => camAt({ wide: { y: 4.1, ly: 3.7 }, tall: { y: 2.3, ly: 1.4, z: 21 } }),
  crate() { this.w = (this.w || 0) + ((S.sent ? 1 : 0) - (this.w || 0)) * (1 - Math.exp(-S.dt * 3)); return { x: S.tall ? 0 : this.side(), y: this.w * 1.3 + bob(1, .08, 1.6) * this.w, z: S.tall ? -.5 : -.6, ry: S.tall ? 0 : -.12, s: S.tall ? .82 : .92, wing: this.w }; },
  side: () => clamp(camera.aspect * 1.75, 2.85, 4.2) + (innerHeight <= 560 ? 1 : 0), build() { this.ids = CHOICES; this.in = {}; },
  frame(s, away) {
    CHOICES.forEach((id, i) => {
      const inner = i % 3 === 1, n = inner ? (i - 1) / 9 : (i - Math.floor((i + 1) / 3)) / 7, a = mix(PI * 1.02, -PI * .02, inner ? mix(.1, .9, n) : n), rx = inner ? (S.tall ? 1.15 : 1.75) : S.tall ? 2.35 : 3.95, ry = inner ? (S.tall ? 1.5 : 1.35) : S.tall ? 3.5 : 3.5, cx = S.tall ? 0 : this.side(), y = (S.tall ? 3.3 : 2.95) + Math.sin(a) * ry;
      const packed = this.in[id] = (this.in[id] ?? 0) + ((S.list.has(id) ? 1 : 0) - (this.in[id] ?? 0)) * (1 - Math.exp(-S.dt * 5)), k = ease(s, .2 + i * .02, .6 + i * .025) * (1 - ease(away, 0, .7)) * (1 - ease(packed)) * (1 - ease(this.w));
      const to = [cx + Math.cos(a) * rx, y, inner ? .9 : .2, Math.cos(a) * -.25], it = items[id], size = clamp(1.5 / it.h, .5, 1.3) * (S.tall ? .6 : .74) * (id === 'steak' || id === 'butter' || id === 'carton' ? .78 : 1);
      float(it, [(i % 4 - 1.5) * .75, (i % 3 - 1) * .55], to, k, size, { rx: id === 'steak' ? 1.12 : 0, arc: .5 }); if (k < .5) it.g.scale.multiplyScalar(mix(.62, 1, k * 2));
      if (this.w > .5) it.g.visible = false;
    });
  },
});

/* Everything after the opening arrives in a second file, so the first view is quick */
export function buildRest(gltf, land) {
  gltf.scene.updateMatrixWorld(true); dress(gltf.scene);
  // packed models carry their real size and offset in their own transform, so that stays inside a clean group
  for (const n of [...gltf.scene.children]) { const g = nodes[n.name] = group(); if (n.name.startsWith('ice')) { g.position.copy(n.position); n.position.set(0, 0, 0); } g.add(n); }
  buildWings(nodes.feather.children[0]);
  for (const id of ['prawn', 'steak', 'butter', 'yoghurt', 'bag', 'soap', 'roll']) addItem(id, nodes[id].clone());
  const pile = group(); for (let i = 0; i < 17; i++) { const f = nodes.fry.clone(); f.position.set(((i * 7) % 5 - 2) * .14, ((i * 3) % 7 - 3) * .1, ((i * 5) % 4 - 1.5) * .15); f.rotation.set(0, (i % 3 - 1) * .3, PI / 2 + ((i * 11) % 9 - 4) * .13); pile.add(f); } pile.updateMatrixWorld(true); addItem('fries', pile);
  const c = makeCarton(); c.updateMatrixWorld(true); addItem('carton', c); items.carton.node = c; c.position.set(0, 0, 0);
  for (const r of rooms.slice(1)) { r.build({ land }); r.ready = true; for (const t of r.things) t.visible = false; }
}
export function enter(r) {   // only one room is ever on stage
  for (const it of Object.values(items)) it.g.visible = false;
  for (const o of rooms) { const on = o === r; for (const t of o.things) t.visible = on; if (!on) for (const x of [o.ice, o.peas, o.drops, o.puffs, ...(o.rib || []).map(k => k.m), ...(o.bits || []).map(b => b.g), ...(o.extra || []).map(b => b.g), ...(o.bowls || []).map(b => b.g)]) if (x) x.visible = false; }
}
