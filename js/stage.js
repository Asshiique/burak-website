/* The studio: renderer, light through the window, materials, foil labels and the words painted on the wall. */
import * as T from '../vendor/three.min.js';
export { T };

export const $ = id => document.getElementById(id);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x, a = 0, b = 1) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const out = t => 1 - Math.pow(1 - t, 3);
export const mix = (a, b, t) => a + (b - a) * t;
export const small = Math.min(screen.width, screen.height) < 700;
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const renderer = new T.WebGLRenderer({ canvas: $('set'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.toneMapping = T.NeutralToneMapping;
export const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, 1, 90);
scene.background = new T.Color('#d8b26a');

/* Studio reflections: soft panels that only the shiny things see */
{
  const room = new T.Scene(), panel = (c, k, x, y, z, w, h) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  room.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ color: '#8a6c3a', side: T.BackSide })));
  panel('#fff3d6', 9, -9, 6, 6, 5, 10); panel('#ffe2a4', 4, 10, 3, 3, 2.2, 12); panel('#ffffff', 5, 0, 12, 0, 9, 5); panel('#fff0cc', 3.2, 2, 4, 13, 9, 3.5); panel('#3a2c18', 1, 0, -10, 0, 30, 30);
  const p = new T.PMREMGenerator(renderer); scene.environment = p.fromScene(room, 0.03).texture; p.dispose();
  scene.environmentIntensity = 0.62;
}

export const paint = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };

/* The set: a plaster wall that curves into the floor */
const plaster = paint(512, 512, (g, n) => { g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, n, n); for (let i = 0; i < 5200; i++) { const v = Math.random() < .5 ? 200 : 255; g.fillStyle = `rgba(${v},${v},${v},.05)`; g.beginPath(); g.ellipse(Math.random() * n, Math.random() * n, 2 + Math.random() * 16, 1 + Math.random() * 6, Math.random() * 3, 0, 7); g.fill(); } });
plaster.repeat.set(10, 5);
export const wall = (() => {
  const pts = [[30, 0]]; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; pts.push([-3.4 - Math.sin(a) * 2.6, 2.6 - Math.cos(a) * 2.6]); } pts.push([-6, 26]);
  const P = [], I = [], U = []; let L = 0;
  pts.forEach(([z, y], i) => { if (i) L += Math.hypot(z - pts[i - 1][0], y - pts[i - 1][1]); for (const x of [-40, 40]) { P.push(x, y, z); U.push((x + 40) / 80, L / 40); } });
  for (let i = 0; i < pts.length - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: plaster })); m.receiveShadow = true; scene.add(m); return m;
})();

/* Sunlight through a pointed window, with palm leaves moving outside. Drawn small on purpose: the blur is the softness. */
const gobo = document.createElement('canvas'); gobo.width = gobo.height = 256;
const mini = document.createElement('canvas'); mini.width = mini.height = 160;
const gg = mini.getContext('2d'), gs = gobo.getContext('2d'), goboMap = new T.CanvasTexture(gobo); goboMap.generateMipmaps = false; goboMap.minFilter = T.LinearFilter;
export function drawWindow(t) {
  const n = 160; gg.setTransform(1, 0, 0, 1, 0, 0); gg.fillStyle = '#1d1407'; gg.fillRect(0, 0, n, n);
  const arch = (x, w, top, base) => { gg.beginPath(); gg.moveTo(x - w, base); gg.lineTo(x - w, top + w * 1.25); gg.quadraticCurveTo(x - w, top + w * .45, x, top); gg.quadraticCurveTo(x + w, top + w * .45, x + w, top + w * 1.25); gg.lineTo(x + w, base); gg.closePath(); };
  gg.fillStyle = '#fff'; arch(76, 26, 22, 140); gg.fill(); arch(32, 12, 48, 140); gg.fill(); arch(120, 12, 48, 140); gg.fill();
  gg.fillStyle = '#1d1407'; gg.fillRect(75, 0, 2, n); gg.fillRect(0, 88, n, 2);
  gg.strokeStyle = 'rgba(40,28,10,.62)'; gg.lineCap = 'round';
  for (const [x, y, a, s] of [[150, 6, 2.5, 1], [158, 40, 2.9, .9], [2, 0, .75, .9]]) {
    gg.setTransform(1, 0, 0, 1, x, y); gg.rotate(a + Math.sin(t * .7 + x) * .045); gg.scale(s, s);
    for (let i = 4; i < 26; i++) { const u = i * 2.6, l = 24 * Math.sin(i / 27 * Math.PI) + 3; gg.lineWidth = 2; gg.beginPath(); gg.moveTo(u, u * u * .003); gg.lineTo(u + l * .8, u * u * .003 + l); gg.moveTo(u, u * u * .003); gg.lineTo(u + l * .8, u * u * .003 - l); gg.stroke(); }
  }
  gs.imageSmoothingQuality = 'high'; gs.globalAlpha = 1; gs.drawImage(mini, 0, 0, 256, 256); gs.globalAlpha = .3; for (const [x, y] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) gs.drawImage(mini, x, y, 256, 256);
  goboMap.needsUpdate = true;
}
export const sun = new T.SpotLight('#fff2d8', 5, 0, 0.36, 0.2, 0), sky = new T.HemisphereLight('#fff4de', '#c9a566', 0.85);
sun.position.set(-13, 13, 17); sun.target.position.set(1.6, 2.7, -2); sun.map = goboMap; sun.castShadow = true;
sun.shadow.mapSize.setScalar(1024); sun.shadow.camera.near = 8; sun.shadow.camera.far = 48; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2.5;
scene.add(sun, sun.target, sky);

/* Materials, by the names used in the models */
const grain = paint(512, 512, (g, n) => { g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, n, n); for (let i = 0; i < 1500; i++) { const v = Math.random() < .6 ? 40 : 220; g.strokeStyle = `rgba(${v},${v},${v},${.05 + Math.random() * .13})`; g.lineWidth = .5 + Math.random() * 1.6; const y = Math.random() * n, x = Math.random() * n, l = 60 + Math.random() * 260; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * .3, y + Math.random() * 4 - 2, x + l * .6, y + Math.random() * 6 - 3, x + l, y); g.stroke(); } });
const speck = paint(256, 256, (g, n) => { g.fillStyle = '#b9b9b9'; g.fillRect(0, 0, n, n); for (let i = 0; i < 5000; i++) { const v = Math.random() * 255 | 0; g.fillStyle = `rgba(${v},${v * .8 | 0},${v * .6 | 0},.55)`; g.fillRect(Math.random() * n, Math.random() * n, 1 + Math.random() * 3, 1 + Math.random() * 3); } });
speck.colorSpace = T.SRGBColorSpace; speck.repeat.set(3, 2);
const powder = paint(256, 256, (g, n) => { g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, n, n); for (let i = 0; i < 9000; i++) { const v = 150 + Math.random() * 105 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(Math.random() * n, Math.random() * n, 1.5, 1.5); } });
powder.repeat.set(3, 3);
const meat = paint(512, 512, (g, n) => {
  g.fillStyle = '#f0dcc0'; g.fillRect(0, 0, n, n); g.translate(n / 2, n / 2);
  const shape = k => { g.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, r = (1 + .1 * Math.cos(2 * a + .5) + .09 * Math.sin(a) - .12 * Math.exp(-(((a - 3.9) / .4) ** 2)) + .03 * Math.sin(5 * a)) * k; g[i ? 'lineTo' : 'moveTo'](r * 1.02 * Math.cos(a) / 2.5 * n, r * .72 * Math.sin(a) / 2.5 * n); } g.closePath(); };
  shape(.88); g.fillStyle = '#a01f24'; g.fill(); g.save(); g.clip();
  g.strokeStyle = 'rgba(250,226,205,.75)'; g.lineCap = 'round';
  for (let i = 0; i < 90; i++) { let x = (Math.random() - .5) * n * .8, y = (Math.random() - .5) * n * .6, a = Math.random() * 6.3; g.lineWidth = .8 + Math.random() * 3.2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { a += (Math.random() - .5) * 1.3; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); } g.stroke(); }
  g.lineWidth = 11; g.beginPath(); g.moveTo(-150, 30); g.bezierCurveTo(-60, -50, 40, 70, 150, -30); g.stroke(); g.restore();
});
meat.colorSpace = T.SRGBColorSpace; meat.flipY = false;

const phys = o => new (o.clearcoat ? T.MeshPhysicalMaterial : T.MeshStandardMaterial)({ vertexColors: true, ...o });
export const MAT = {
  lacquer: phys({ color: '#1b2d4e', roughness: 0.46, bumpMap: grain, bumpScale: 1.2, envMapIntensity: .8 }),
  oak: phys({ color: '#e2b36b', roughness: 0.62, map: grain, emissive: '#e8a23c', emissiveIntensity: 0 }),
  gold: phys({ color: '#f3cd6a', metalness: 1, roughness: 0.3, envMapIntensity: 1.9 }),
  card: phys({ color: '#22304a', roughness: 0.55 }), cap: phys({ color: '#14181f', roughness: 0.38 }),
  kraft: phys({ color: '#c79660', roughness: 0.85, side: T.DoubleSide }), tape: phys({ color: '#e7cfa4', roughness: 0.4 }), tin: phys({ color: '#a8281c', roughness: 0.4 }),
  white: phys({ color: '#fbf5e6', roughness: 0.6, side: T.DoubleSide }), cream: phys({ color: '#f1dfb8', roughness: 0.7 }), plaster: phys({ color: '#eccd8b', roughness: 0.9 }),
  leaf: phys({ color: '#5d7f36', roughness: 0.6, side: T.DoubleSide }), glow: phys({ color: '#ffdf9a', emissive: '#ffb84a', emissiveIntensity: .55, roughness: .4 }),
  glass: new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.04, transparent: true, depthWrite: false, envMapIntensity: 3 }),
  ice: new T.MeshStandardMaterial({ color: '#eef6ff', roughness: 0.07, transparent: true, depthWrite: false, envMapIntensity: 2.6, flatShading: true }),
  oil: phys({ color: '#a86c00', roughness: 0.12, emissive: '#a86200', emissiveIntensity: 0.3 }),
  ghee: phys({ color: '#f3bd3c', roughness: 0.4, emissive: '#5a3500', emissiveIntensity: 0.25 }),
  spice: phys({ color: '#c96a24', roughness: 0.9, map: speck, bumpMap: speck, bumpScale: 3 }),
  mound: phys({ color: '#ffffff', roughness: 0.95, map: powder, bumpMap: powder, bumpScale: 2.5 }),
  milk: phys({ color: '#fbfaf6', roughness: 0.25, emissive: '#8f98a8', emissiveIntensity: .16 }),
  butter: phys({ color: '#ffe48f', roughness: 0.45, emissive: '#6b4a00', emissiveIntensity: .12 }),
  cheese: phys({ color: '#f7c343', roughness: 0.5 }),
  prawn: phys({ color: new T.Color(2.3, 1.3, .95), roughness: 0.3, clearcoat: .6, clearcoatRoughness: .2, emissive: '#b8482a', emissiveIntensity: .22 }),
  fry: phys({ color: '#f6bd45', roughness: 0.6, emissive: '#7a4300', emissiveIntensity: .2 }),
  steak: phys({ map: meat, roughness: 0.32 }),
  anise: phys({ color: '#b0632f', roughness: 0.7 }), seed: phys({ color: '#5a2407', roughness: 0.15 }),
  cinnamon: phys({ color: '#c77b41', roughness: 0.8, bumpMap: grain, bumpScale: 2, side: T.DoubleSide }),
  chilli: phys({ color: '#c4150f', roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.15 }), stem: phys({ color: '#6c8b2f', roughness: 0.6 }),
  lemon: phys({ color: '#f8d21f', roughness: 0.42, bumpMap: speck, bumpScale: 0.8 }),
};
// glass and ice show at their edges and highlights, and are clear face-on
const seeThrough = (m, rim, floor) => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0); diffuseColor.a = clamp(rim * ${rim} + dot(totalSpecular, vec3(0.3)) * 0.8, ${floor}, 0.92);\n#include <opaque_fragment>`); }; };
seeThrough(MAT.glass, '0.55', '0.03'); seeThrough(MAT.ice, '1.1', '0.24');
// the same finishes for shapes made here, which carry no baked shading
export const plain = (name, o = {}) => { const m = MAT[name].clone(); m.vertexColors = false; m.setValues(o); return m; };

/* Labels in gold foil: one drawing makes the colour, a second pass makes the gold shine */
export const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const inked = (img, ink) => { const m = document.createElement('canvas'), k = m.getContext('2d'); m.width = 472; m.height = 512; k.drawImage(img, 0, 0, 472, 512); k.globalCompositeOperation = 'source-in'; k.fillStyle = ink; k.fillRect(0, 0, 472, 512); return m; };
function label(name, w, h, emblem, draw) {
  const make = (paper, ink, extra) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h; g.fillStyle = paper; g.fillRect(0, 0, w, h);
    g.fillStyle = g.strokeStyle = ink; g.textAlign = 'center'; draw(g, w, h, inked(emblem, ink), extra);
    const t = new T.CanvasTexture(c); t.anisotropy = 8; t.flipY = false; return t;
  };
  const map = make('#22304a', '#e9c05a', true), mask = make('rgb(0,140,0)', 'rgb(0,72,255)', false); map.colorSpace = T.SRGBColorSpace;
  MAT['label_' + name] = phys({ map, metalnessMap: mask, roughnessMap: mask, metalness: 1, roughness: 1, envMapIntensity: 1.5 });
}
const type = (g, s, x, y, px, gap = 0) => { g.font = `${px}px Marcellus`; if ('letterSpacing' in g) g.letterSpacing = gap + 'px'; g.fillText(s, x + gap / 2, y); };
function brand(g, w, y, size, m) { g.drawImage(m, w / 2 - size * .46, y, size * .92, size); type(g, 'Khatfat Al', w / 2, y + size * 1.17, size * .13); type(g, 'BURAK', w / 2, y + size * 1.47, size * .33, size * .03); g.fillRect(w / 2 - size * .5, y + size * 1.56, size, Math.max(2, size * .008)); }
const star = (g, x, y, r) => { for (let k = 0; k < 2; k++) { g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + k * Math.PI / 4; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.stroke(); } };

export const sign = { };   // the emblem as a flat gold inlay
export function makeLabels(emblem) {
  label('rice', 768, 1100, emblem, (g, w, h, m, colour) => { brand(g, w, 210, 270, m); type(g, 'BASMATI RICE', w / 2, 715, 52, 4); if (colour) g.save(); let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 1500; i++) { const x = (r() + r() + r()) / 3 * w, top = 800 + Math.pow(Math.abs(x - w / 2) / (w / 2), 2) * 230, y = top + r() * (h - top); if (colour) g.strokeStyle = `hsl(${40 + r() * 6} ${45 + r() * 20}% ${74 + r() * 20}%)`; else { r(); r(); r(); g.strokeStyle = 'rgb(0,150,0)'; } g.lineWidth = 7; g.lineCap = 'round'; const a = r() * 3.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); g.stroke(); } if (colour) g.restore(); });
  label('masala', 768, 800, emblem, (g, w, h, m) => { brand(g, w, 60, 250, m); type(g, 'BIRYANI MASALA', w / 2, 535, 50, 3); g.lineWidth = 3; for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) { star(g, i * 128, 660 + j * 128, 58); star(g, i * 128, 660 + j * 128, 34); } });
  label('oil', 640, 860, emblem, (g, w, h, m) => { brand(g, w, 70, 270, m); type(g, 'PURE', w / 2, 600, 40, 4); type(g, 'SUNFLOWER OIL', w / 2, 655, 46, 3); g.lineWidth = 3; star(g, w / 2, 755, 52); star(g, w / 2, 755, 30); });
  label('ghee', 900, 480, emblem, (g, w, h, m) => { brand(g, w, 34, 210, m); type(g, 'DESI GHEE', w / 2, 430, 50, 4); });
  label('spice', 560, 760, emblem, (g, w, h, m) => { brand(g, w, 60, 260, m); type(g, 'WHOLE', w / 2, 570, 44, 4); type(g, 'SPICES', w / 2, 628, 44, 4); g.lineWidth = 3; star(g, w / 2, 700, 34); });
  label('cup', 800, 500, emblem, (g, w, h, m) => { brand(g, w, 60, 250, m); });
  label('mini', 512, 512, emblem, (g, w, h, m) => { g.drawImage(m, w / 2 - 175, 66, 350, 380); });
  const t = paint(472, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.drawImage(inked(emblem, '#fff'), 0, 0); });
  t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
  sign.mat = plain('gold', { alphaMap: t, transparent: true, alphaTest: .4 });
}

/* A word on the wall, lit by the same window */
const inks = new Map(), lettering = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshLambertMaterial({ transparent: true }));
lettering.receiveShadow = true; scene.add(lettering);
export function letter(lines) {   // draws once, then keeps it
  const key = lines.join('|'); if (inks.has(key)) return inks.get(key);
  const c = document.createElement('canvas'), g = c.getContext('2d'), px = 260; g.font = `${px}px Marcellus`;
  const w = Math.max(...lines.map(l => g.measureText(l).width)) + 40, h = lines.length * px * .98 + 80; c.width = w; c.height = h;
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `${px}px Marcellus`;
  lines.forEach((l, i) => g.fillText(l, w / 2, px * .98 * (i + .82) + 20));
  const t = new T.CanvasTexture(c); t.anisotropy = 8; const made = { t, ratio: w / h }; inks.set(key, made); return made;
}
const shown = { key: '', o: 0 };
export function wallWord(lines, { y, size, opacity, ink }, cut, dt) {
  const key = lines.join('|'), m = lettering;
  if (key !== shown.key) { shown.o = cut ? 0 : shown.o - dt * 4; if (shown.o <= 0) { shown.o = 0; shown.key = key; const w = letter(lines); m.material.alphaMap = w.t; m.userData.ratio = w.ratio; m.material.needsUpdate = true; } }
  else shown.o = cut ? opacity : shown.o + clamp(opacity - shown.o, -dt * 4, dt * 4);
  const r = m.userData.ratio || 1, w = Math.min(size[0], size[1] * r);
  m.scale.set(w, w / r, 1); m.position.set(0, y, wall.position.z - 5.96); m.material.opacity = shown.o; m.material.color.set(ink); m.visible = shown.o > .01;
}
