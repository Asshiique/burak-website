/* =================================================================
   KHATFAT AL BURAK LLC — script.js v5
   AWWWARDS-LEVEL CINEMATIC SCROLL STORYTELLING

   Stack:
   · GSAP 3 + ScrollTrigger — all scroll animations
   · Lenis — buttery smooth scroll
   · Canvas (bgCanvas) — Apple-grade frame sequence animation
   · Canvas (particleCanvas) — gold floating particles
   · Canvas (mapCanvas) — animated world distribution map
   · Motion hierarchy: bg 20% → logo 40% → product 60% → particles 100%
================================================================= */
'use strict';

/* ═══════════════════════════════════════════════════════════════
   1. LENIS SMOOTH SCROLL
   ═══════════════════════════════════════════════════════════════ */
let lenis;

function initLenis() {
  if (typeof Lenis === 'undefined') {
    console.warn('Lenis not loaded, using native scroll');
    return;
  }
  lenis = new Lenis({
    duration: 1.35,
    easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    smoothWheel: true,
    wheelMultiplier: 0.9,
    touchMultiplier: 2,
    infinite: false,
  });

  lenis.on('scroll', () => {
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
  });

  gsap.ticker.add(time => { lenis.raf(time * 1000); });
  gsap.ticker.lagSmoothing(0);
}

/* ═══════════════════════════════════════════════════════════════
   2. APPLE-GRADE FRAME ANIMATION ENGINE
   GPU-decoded ImageBitmaps · DevicePixelRatio · silk lerp (0.25)
   ═══════════════════════════════════════════════════════════════ */
const fCanvas = document.getElementById('bgCanvas');
const fCtx    = fCanvas.getContext('2d', { alpha: false });
const TOTAL_FRAMES  = 50;
const SCROLL_CYCLES = 3;
const AUTO_FPS      = 24;
const AUTO_INTERVAL = 1000 / AUTO_FPS;
const DPR = Math.min(window.devicePixelRatio || 1, 2);

function resizeFCanvas() {
  const w = window.innerWidth, h = window.innerHeight;
  fCanvas.width = w * DPR; fCanvas.height = h * DPR;
  fCanvas.style.width = w + 'px'; fCanvas.style.height = h + 'px';
  fCtx.scale(DPR, DPR);
  fCtx.imageSmoothingEnabled = true;
  fCtx.imageSmoothingQuality = 'high';
}
resizeFCanvas();
window.addEventListener('resize', () => { resizeFCanvas(); lastFrame = -1; });

const frameImages  = [];
const frameBitmaps = new Array(TOTAL_FRAMES).fill(null);
let framesLoaded = 0;

function pad(n) { return String(n).padStart(3, '0'); }
for (let i = 1; i <= TOTAL_FRAMES; i++) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = `assets/frames/ezgif-frame-${pad(i)}.png`;
  const idx = i - 1;
  img.onload = async () => {
    framesLoaded++;
    try { frameBitmaps[idx] = await createImageBitmap(img, { resizeQuality: 'high' }); } catch (_) {}
  };
  img.onerror = () => framesLoaded++;
  frameImages.push(img);
}

function drawCoverFrame(idx) {
  const src = frameBitmaps[idx] || frameImages[idx];
  if (!src) return;
  const sw = src instanceof ImageBitmap ? src.width  : src.naturalWidth;
  const sh = src instanceof ImageBitmap ? src.height : src.naturalHeight;
  if (!sw || !sh) return;
  const vw = window.innerWidth, vh = window.innerHeight;
  const scale = Math.max(vw / sw, vh / sh);
  fCtx.drawImage(src, (vw - sw * scale) / 2, (vh - sh * scale) / 2, sw * scale, sh * scale);
  maskLogo(vw, vh);
}

function maskLogo(vw, vh) {
  const pw = vw * 0.17, ph = vh * 0.21;
  fCtx.fillStyle = 'rgba(5,13,30,1)';
  fCtx.fillRect(vw - pw, vh - ph, pw + 2, ph + 2);
  const fw = pw * .9, lG = fCtx.createLinearGradient(vw - pw - fw, 0, vw - pw, 0);
  lG.addColorStop(0, 'rgba(5,13,30,0)'); lG.addColorStop(1, 'rgba(5,13,30,1)');
  fCtx.fillStyle = lG; fCtx.fillRect(vw - pw - fw, vh - ph, fw, ph);
  const fh = ph * .9, tG = fCtx.createLinearGradient(0, vh - ph - fh, 0, vh - ph);
  tG.addColorStop(0, 'rgba(5,13,30,0)'); tG.addColorStop(1, 'rgba(5,13,30,1)');
  fCtx.fillStyle = tG; fCtx.fillRect(vw - pw - fw, vh - ph - fh, pw + fw, fh);
}

let scrollRatio = 0, isScrolling = false, scrollTimeout;
let currentF = 0, lastFrame = -1, lastAutoTime = 0;

window.addEventListener('scroll', () => {
  isScrolling = true;
  clearTimeout(scrollTimeout);
  scrollTimeout = setTimeout(() => { isScrolling = false; }, 700);
  const maxS = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
  scrollRatio = Math.min(window.scrollY / maxS, 1);
}, { passive: true });

function frameLoop(ts) {
  requestAnimationFrame(frameLoop);
  if (isScrolling) {
    const target = (scrollRatio * TOTAL_FRAMES * SCROLL_CYCLES) % TOTAL_FRAMES;
    currentF += (target - currentF) * 0.25;
    const diff = target - currentF;
    if (Math.abs(diff) > TOTAL_FRAMES / 2) currentF += diff > 0 ? TOTAL_FRAMES : -TOTAL_FRAMES;
  } else {
    if (ts - lastAutoTime >= AUTO_INTERVAL) { lastAutoTime = ts; currentF = (currentF + 1) % TOTAL_FRAMES; }
  }
  const idx = ((Math.round(currentF) % TOTAL_FRAMES) + TOTAL_FRAMES) % TOTAL_FRAMES;
  if (idx === lastFrame) return;
  lastFrame = idx;
  fCtx.clearRect(0, 0, fCanvas.width, fCanvas.height);
  drawCoverFrame(idx);
}

const waitFrames = setInterval(() => {
  if (framesLoaded >= 6) { clearInterval(waitFrames); requestAnimationFrame(frameLoop); }
}, 60);

/* ═══════════════════════════════════════════════════════════════
   3. GOLD PARTICLE SYSTEM (hero layer)
   ═══════════════════════════════════════════════════════════════ */
const pCanvas = document.getElementById('particleCanvas');
const pCtx    = pCanvas.getContext('2d');
pCanvas.width = window.innerWidth; pCanvas.height = window.innerHeight;
window.addEventListener('resize', () => {
  pCanvas.width = window.innerWidth; pCanvas.height = window.innerHeight;
});

class GoldParticle {
  constructor() { this.init(true); }
  init(s) {
    this.x  = Math.random() * pCanvas.width;
    this.y  = s ? Math.random() * pCanvas.height : pCanvas.height + 10;
    this.r  = Math.random() * 1.8 + 0.4;
    this.vx = (Math.random() - .5) * .45;
    this.vy = -(Math.random() * .9 + .25);
    this.a  = 0; this.maxA = Math.random() * .38 + .1;
    this.fade = Math.random() * .01 + .003;
    this.phase = 'in'; this.tw = Math.random() * Math.PI * 2;
  }
  update() {
    this.x += this.vx; this.y += this.vy; this.tw += .035;
    this.phase === 'in'
      ? (this.a += this.fade, this.a >= this.maxA && (this.phase = 'out'))
      : (this.a -= this.fade * .5);
    if (this.a <= 0 || this.y < -10) this.init();
  }
  draw() {
    const al = Math.max(0, this.a * (.8 + .2 * Math.sin(this.tw)));
    pCtx.save(); pCtx.globalAlpha = al;
    const g = pCtx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.r);
    g.addColorStop(0, '#f5e8b5'); g.addColorStop(1, 'rgba(201,168,76,0)');
    pCtx.beginPath(); pCtx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    pCtx.fillStyle = g; pCtx.fill(); pCtx.restore();
  }
}
const particles = Array.from({ length: 90 }, () => new GoldParticle());
(function pLoop() {
  pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
  particles.forEach(p => { p.update(); p.draw(); });
  requestAnimationFrame(pLoop);
})();

/* ═══════════════════════════════════════════════════════════════
   4. CUSTOM CURSOR
   ═══════════════════════════════════════════════════════════════ */
const cDot  = document.getElementById('cursorDot');
const cRing = document.getElementById('cursorRing');
let mx = 0, my = 0, rx = 0, ry = 0;
document.addEventListener('mousemove', e => {
  mx = e.clientX; my = e.clientY;
  cDot.style.left = mx + 'px'; cDot.style.top = my + 'px';
});
(function ring() {
  rx += (mx - rx) * 0.1; ry += (my - ry) * 0.1;
  cRing.style.left = rx + 'px'; cRing.style.top = ry + 'px';
  requestAnimationFrame(ring);
})();
document.querySelectorAll('a, button, .exhibit, .cat-panel, .brand-panel, .serve-panel').forEach(el => {
  el.addEventListener('mouseenter', () => {
    cDot.style.transform = 'translate(-50%,-50%) scale(2.5)';
    cRing.style.transform = 'translate(-50%,-50%) scale(1.8)';
    cRing.style.borderColor = 'rgba(212,175,55,.8)';
  });
  el.addEventListener('mouseleave', () => {
    cDot.style.transform = 'translate(-50%,-50%) scale(1)';
    cRing.style.transform = 'translate(-50%,-50%) scale(1)';
    cRing.style.borderColor = 'rgba(212,175,55,.55)';
  });
});

/* ═══════════════════════════════════════════════════════════════
   5. LOADER
   ═══════════════════════════════════════════════════════════════ */
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('loader').classList.add('fade-out');
    initAllAnimations();
    setTimeout(() => { if (lenis) lenis.resize(); }, 100);
  }, 2500);
});

/* ═══════════════════════════════════════════════════════════════
   6. NAVBAR
   ═══════════════════════════════════════════════════════════════ */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
}, { passive: true });

const hamburger = document.getElementById('hamburger');
const navLinks  = document.getElementById('navLinks');
let menuOpen = false;
hamburger.addEventListener('click', () => {
  menuOpen = !menuOpen;
  navLinks.style.cssText = menuOpen
    ? 'display:flex;flex-direction:column;gap:20px;position:fixed;top:68px;left:0;right:0;background:rgba(2,8,16,.97);padding:30px 6%;border-bottom:1px solid rgba(212,175,55,.12);z-index:999;backdrop-filter:blur(24px);'
    : 'display:none';
  hamburger.children[0].style.transform = menuOpen ? 'rotate(45deg) translate(5px,5px)' : '';
  hamburger.children[1].style.opacity   = menuOpen ? '0' : '1';
  hamburger.children[2].style.transform = menuOpen ? 'rotate(-45deg) translate(5px,-5px)' : '';
});
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const t = document.querySelector(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(t, { offset: 0, duration: 1.8 });
    else t.scrollIntoView({ behavior: 'smooth' });
    if (menuOpen) hamburger.click();
  });
});

/* ═══════════════════════════════════════════════════════════════
   7. SAFFRON RIBBON (scroll progress)
   ═══════════════════════════════════════════════════════════════ */
const ribbonFill = document.getElementById('ribbonFill');
const ribbonTip  = document.getElementById('ribbonTip');
window.addEventListener('scroll', () => {
  const pct = (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100;
  const p   = Math.min(pct, 100);
  ribbonFill.style.height = p + '%';
  ribbonTip.style.top = p + '%';
}, { passive: true });

/* ═══════════════════════════════════════════════════════════════
   8. GSAP + ScrollTrigger ANIMATIONS
   ═══════════════════════════════════════════════════════════════ */
function initAllAnimations() {
  if (typeof gsap === 'undefined') { console.warn('GSAP not loaded'); return; }
  gsap.registerPlugin(ScrollTrigger);
  initLenis(); // Start Lenis AFTER GSAP is registered

  /* ── HERO: "Silence creates luxury" ── */
  gsap.timeline()
    .to('#hero-badge',    { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, 0.2)
    .to('#hero-title',    { opacity: 1, y: 0, duration: 2.8, ease: 'expo.out' }, 1.8)
    .to('#hero-sub',      { opacity: 1, y: 0, duration: 1.4, ease: 'expo.out' }, 3.0)
    .to('#hero-cta-wrap', { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out' }, 3.6)
    .to('#hero-scroll',   { opacity: 1, duration: 1 }, 4.2)
    .to('#hero-mark',     { opacity: 1, duration: 1 }, 4.4)
    .call(() => {
      /* Feature 1: start gold shimmer after title reveals */
      const t = document.getElementById('hero-title');
      if (t) t.classList.add('shimmer-on');
    }, null, 5.0);

  /* ── MANIFESTO lines ── */
  gsap.utils.toArray('.gw-line').forEach((line, i) => {
    gsap.to(line, {
      opacity: 1, y: 0, duration: 1.2, ease: 'expo.out',
      scrollTrigger: { trigger: line, start: 'top 85%', once: true },
      delay: i * 0.08,
    });
  });

  /* ── PRODUCT EXHIBITS: museum emergence from darkness ── */
  gsap.utils.toArray('.exhibit').forEach((el, i) => {
    gsap.to(el, {
      opacity: 1, y: 0, filter: 'blur(0px) brightness(1)',
      duration: 1.8, ease: 'expo.out',
      scrollTrigger: { trigger: '#s-products', start: 'top 70%', once: true },
      delay: i * 0.18,
    });
  });
  gsap.to('#exhibitsFoot', {
    opacity: 1, y: 0, duration: 1.2, ease: 'expo.out',
    scrollTrigger: { trigger: '#exhibitsGrid', start: 'bottom 80%', once: true },
  });

  /* ── Feature 2: POLAROID GALLERY ── */
  initPolaroidGallery();

  /* ── CATEGORIES: horizontal pinned scroll ── */
  initHorizontalCategories();

  /* ── Feature 3: PRODUCT MAGNETS ── */
  initProductMagnets();

  /* ── WORLD MAP ── */
  initWorldMap();

  /* ── Feature 4: GOLD GRAIN PHYSICS ── */
  initGoldPhysics();

  /* ── BRANDS: cinematic reveals ── */
  gsap.utils.toArray('.brand-giant').forEach(el => {
    gsap.to(el, {
      opacity: 1, y: 0, duration: 1.8, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 80%', once: true },
    });
  });

  /* ── SERVE panels: slide-up stacking ── */
  initServePanels();

  /* ── CONTACT ── */
  gsap.timeline({
    scrollTrigger: { trigger: '#s-contact', start: 'top 75%', once: true }
  })
  .to('#contactLogo',  { opacity: 1, scale: 1, duration: 1.6, ease: 'back.out(1.6)' })
  .to('#contactLine',  { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out' }, 0.4)
  .to('#contactCta',   { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, 0.8)
  .to('#contactMeta',  { opacity: 1, duration: 0.8 }, 1.2);

  /* ── Map text reveals ── */
  ScrollTrigger.create({
    trigger: '#s-worldmap', start: 'top 60%', once: true,
    onEnter: () => {
      gsap.to('#mapBadge',  { opacity: 1, y: 0, duration: 1, ease: 'expo.out' });
      gsap.to('#mapTitle',  { opacity: 1, y: 0, duration: 1.4, ease: 'expo.out', delay: 0.2 });
      gsap.to('#mapSub',    { opacity: 1, y: 0, duration: 1, ease: 'expo.out', delay: 0.5 });
    }
  });

  /* ── Feature 5: AUDIO EASTER EGGS ── */
  initAudioEasterEggs();

  /* ── CRAZY FEATURES ── */
  initMagneticButtons();   // Buttons magnetically attract cursor
  initTextScramble();      // Headlines scramble before revealing
  initFireworks();         // Double-click anywhere = gold burst
  initKonamiVault();       // ↑↑↓↓←→←→BA = secret room

  /* ── Mascot guide scroll detection ── */
  window.addEventListener('scroll', detectSection, { passive: true });

  /* Refresh after everything is set (critical for Lenis + GSAP) */
  setTimeout(() => { ScrollTrigger.refresh(); if (lenis) lenis.resize(); }, 600);
}

/* ═══════════════════════════════════════════════════════════════
   9. HORIZONTAL CATEGORIES — FIXED
   • No CSS sticky conflict: cat-outer uses overflow:hidden only
   • No scrollWidth dependency (= 0 at init): uses 4 × vw deterministically
   • Standard GSAP pin on #s-categories + x-tween on catWrapper
   ═══════════════════════════════════════════════════════════════ */
function initHorizontalCategories() {
  const catOuter   = document.getElementById('catOuter');
  const catWrapper = document.getElementById('catWrapper');
  if (!catOuter || !catWrapper) return;

  const panels = gsap.utils.toArray('.cat-panel');
  const NUM    = panels.length;

  /* Override CSS initial state so GSAP can animate from here */
  panels.forEach(panel => {
    gsap.set(panel.querySelector('.cat-content'), { opacity: 0, x: -50 });
    gsap.set(panel.querySelector('.cat-rule'),    { scaleX: 0 });
  });

  function revealPanel(i) {
    const panel   = panels[i];
    if (!panel) return;
    const content = panel.querySelector('.cat-content');
    const rule    = panel.querySelector('.cat-rule');
    if (content && parseFloat(gsap.getProperty(content, 'opacity')) < 0.5) {
      gsap.to(content, { opacity: 1, x: 0, duration: 0.8, ease: 'expo.out' });
      if (rule) gsap.to(rule, { scaleX: 1, duration: 0.9, ease: 'expo.out', delay: 0.2 });
    }
  }

  /* Pin cat-outer and slide catWrapper inside it */
  const totalX = window.innerWidth * (NUM - 1);

  gsap.to(catWrapper, {
    x: -totalX,
    ease: 'none',
    scrollTrigger: {
      trigger: catOuter,        /* pin the 100vh container itself */
      start:   'top top',
      end:     () => '+=' + (window.innerWidth * (NUM - 1)),
      scrub:   1.0,
      pin:     true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onEnter()       { revealPanel(0); },
      onUpdate(self)  { revealPanel(Math.round(self.progress * (NUM - 1))); },
    }
  });
}

/* ═══════════════════════════════════════════════════════════════
   10. SERVE PANELS — FIXED
   CSS sticky + z-index handles ALL the stacking automatically.
   JS was BREAKING it by setting yPercent: 100 on the panels.
   Here we only animate content WITHIN each panel.
   ═══════════════════════════════════════════════════════════════ */
function initServePanels() {
  /* CSS sticky + z-index already stacks panels perfectly.
     Only animate the text CONTENT inside each panel. */
  gsap.utils.toArray('.serve-panel').forEach((panel) => {
    const word = panel.querySelector('.serve-word');
    const line = panel.querySelector('.serve-line');
    const num  = panel.querySelector('.serve-num');

    if (word) gsap.from(word, {
      y: 70, opacity: 0, duration: 1.6, ease: 'expo.out',
      scrollTrigger: { trigger: panel, start: 'top 75%', once: true }
    });
    if (line) gsap.from(line, {
      y: 35, opacity: 0, duration: 1.2, ease: 'expo.out',
      scrollTrigger: { trigger: panel, start: 'top 75%', once: true },
      delay: 0.35,
    });
    if (num) gsap.from(num, {
      opacity: 0, duration: 0.8, ease: 'expo.out',
      scrollTrigger: { trigger: panel, start: 'top 75%', once: true },
    });
  });
}

/* ═══════════════════════════════════════════════════════════════
   11. CANVAS WORLD MAP
   Particle network + animated gold routes from Dubai to GCC
   ═══════════════════════════════════════════════════════════════ */
function initWorldMap() {
  const mc  = document.getElementById('mapCanvas');
  if (!mc) return;
  const ctx = mc.getContext('2d');
  const mDPR = Math.min(window.devicePixelRatio || 1, 2);

  function resizeMap() {
    mc.width  = mc.offsetWidth  * mDPR;
    mc.height = mc.offsetHeight * mDPR;
    ctx.scale(mDPR, mDPR);
  }
  resizeMap();
  window.addEventListener('resize', resizeMap);

  /* Key locations (lat, lon) */
  const LOCS = [
    { n: 'Dubai',        lat: 25.2,  lon: 55.3,  type: 'hub',    sz: 10 },
    { n: 'Abu Dhabi',    lat: 24.5,  lon: 54.4,  type: 'uae',    sz: 6  },
    { n: 'Sharjah',      lat: 25.4,  lon: 55.4,  type: 'uae',    sz: 4  },
    { n: 'Riyadh',       lat: 24.7,  lon: 46.7,  type: 'dest',   sz: 7  },
    { n: 'Jeddah',       lat: 21.5,  lon: 39.2,  type: 'dest',   sz: 5  },
    { n: 'Kuwait City',  lat: 29.4,  lon: 48.0,  type: 'dest',   sz: 6  },
    { n: 'Doha',         lat: 25.3,  lon: 51.5,  type: 'dest',   sz: 6  },
    { n: 'Muscat',       lat: 23.6,  lon: 58.6,  type: 'dest',   sz: 6  },
    { n: 'Manama',       lat: 26.2,  lon: 50.6,  type: 'dest',   sz: 5  },
    { n: 'Copenhagen',   lat: 55.7,  lon: 12.6,  type: 'source', sz: 5  },
    { n: 'Rotterdam',    lat: 51.9,  lon:  4.5,  type: 'source', sz: 5  },
    { n: 'London',       lat: 51.5,  lon: -0.1,  type: 'source', sz: 4  },
    { n: 'Mumbai',       lat: 19.1,  lon: 72.9,  type: 'source', sz: 4  },
  ];

  /* Mercator: focus on the region lon[-20..85] lat[10..62] */
  function toXY(lat, lon) {
    const W = mc.offsetWidth, H = mc.offsetHeight;
    const MINLON = -20, MAXLON = 85, MINLAT = 10, MAXLAT = 62;
    const x = (lon - MINLON) / (MAXLON - MINLON) * W;
    const y = (1 - (lat - MINLAT) / (MAXLAT - MINLAT)) * H;
    return { x, y };
  }

  /* Floating background particles */
  const MAP_PARTICLES = Array.from({ length: 120 }, () => ({
    x: Math.random() * 1000,
    y: Math.random() * 600,
    vx: (Math.random() - .5) * .2,
    vy: (Math.random() - .5) * .12,
    r:  Math.random() * 1.2 + .3,
    a:  Math.random() * .25 + .05,
  }));

  /* Route progress (driven by scroll) */
  let mapProgress = 0;
  ScrollTrigger.create({
    trigger: '#s-worldmap', start: 'top 80%', end: 'bottom 20%',
    onUpdate: self => { mapProgress = self.progress; }
  });

  /* Draw partial quadratic bezier curve */
  function drawRoute(p0, p2, progress, color, width) {
    if (progress <= 0) return;
    const t = Math.min(progress, 1);
    const mid = { x: (p0.x + p2.x) / 2, y: Math.min(p0.y, p2.y) - 45 };
    // Truncated bezier control point
    const cp = { x: p0.x + (mid.x - p0.x) * t, y: p0.y + (mid.y - p0.y) * t };
    const ep = {
      x: (1-t)*(1-t)*p0.x + 2*(1-t)*t*mid.x + t*t*p2.x,
      y: (1-t)*(1-t)*p0.y + 2*(1-t)*t*mid.y + t*t*p2.y,
    };
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.quadraticCurveTo(cp.x, cp.y, ep.x, ep.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawGlow(x, y, r, color, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
    g.addColorStop(0, color.replace(')', `, ${a})`).replace('rgb', 'rgba'));
    g.addColorStop(1, 'rgba(212,175,55,0)');
    ctx.beginPath();
    ctx.arc(x, y, r * 3, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  }

  const DUBAI = toXY(25.2, 55.3);
  let mapTime = 0;

  function renderMap(ts) {
    requestAnimationFrame(renderMap);
    const W = mc.offsetWidth, H = mc.offsetHeight;
    ctx.clearRect(0, 0, W, H);
    mapTime = ts * .001;

    /* Background particles */
    MAP_PARTICLES.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(212,175,55,${p.a})`; ctx.fill();
    });

    /* Connect nearby particles */
    for (let i = 0; i < MAP_PARTICLES.length; i++) {
      for (let j = i + 1; j < MAP_PARTICLES.length; j++) {
        const d = Math.hypot(MAP_PARTICLES[i].x - MAP_PARTICLES[j].x, MAP_PARTICLES[i].y - MAP_PARTICLES[j].y);
        if (d < 90) {
          ctx.beginPath();
          ctx.moveTo(MAP_PARTICLES[i].x, MAP_PARTICLES[i].y);
          ctx.lineTo(MAP_PARTICLES[j].x, MAP_PARTICLES[j].y);
          ctx.strokeStyle = `rgba(212,175,55,${(1 - d / 90) * .08})`;
          ctx.lineWidth = .5; ctx.stroke();
        }
      }
    }

    if (mapProgress <= 0) return;

    /* Draw routes from Dubai */
    LOCS.filter(l => l.type === 'dest' || l.type === 'source').forEach((loc, i) => {
      const delay = i * 0.12;
      const p = Math.max(0, (mapProgress * 1.8) - delay);
      const pos = toXY(loc.lat, loc.lon);
      const dub = toXY(25.2, 55.3);
      const alpha = Math.min(p, 1);
      const col   = loc.type === 'source'
        ? `rgba(200,168,76,${alpha * .45})`
        : `rgba(212,175,55,${alpha * .7})`;
      drawRoute(dub, pos, p, col, loc.type === 'source' ? 0.8 : 1.2);
    });

    /* Draw city dots */
    LOCS.forEach(loc => {
      const delay = loc.type === 'hub' ? 0 : 0.2;
      const alpha = Math.max(0, Math.min((mapProgress - delay) * 3, 1));
      if (alpha <= 0) return;
      const pos = toXY(loc.lat, loc.lon);
      const pulse = 0.7 + 0.3 * Math.sin(mapTime * 2.5 + loc.lon * 0.1);
      const r  = loc.sz * (loc.type === 'hub' ? 1.4 : 1) * (loc.type === 'hub' ? pulse : 1);

      /* Glow */
      drawGlow(pos.x, pos.y, r, 'rgb(212,175,55)', alpha * (loc.type === 'hub' ? 0.7 : 0.35));

      /* Dot */
      ctx.beginPath(); ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.fillStyle = loc.type === 'hub' ? `rgba(212,175,55,${alpha})`
                    : loc.type === 'uae'  ? `rgba(190,155,60,${alpha * .9})`
                    : loc.type === 'dest' ? `rgba(212,175,55,${alpha * .7})`
                    : `rgba(180,155,80,${alpha * .5})`;
      ctx.fill();

      /* Label */
      if (alpha > 0.5 && (loc.type === 'hub' || loc.type === 'dest')) {
        ctx.font = loc.type === 'hub' ? '600 12px Inter' : '300 10px Inter';
        ctx.fillStyle = `rgba(240,216,138,${alpha})`;
        ctx.fillText(loc.n, pos.x + r + 5, pos.y + 4);
      }
    });

    /* Dubai ring pulse (animated) */
    if (mapProgress > 0.1) {
      const rp = (mapTime % 2) / 2;
      ctx.beginPath();
      ctx.arc(DUBAI.x, DUBAI.y, 14 + rp * 26, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(212,175,55,${(1 - rp) * 0.45})`;
      ctx.lineWidth = 1.5; ctx.stroke();
    }
  }

  requestAnimationFrame(renderMap);
}

/* ═══════════════════════════════════════════════════════════════
   12. MASCOT GUIDE
   ═══════════════════════════════════════════════════════════════ */
const BUBBLES = {
  home:       'Welcome! Let me guide you through Khatfat Al Burak.',
  's-gateway':'We are the premium gateway — here\'s our story.',
  's-products':'500+ products across four premium categories.',
  's-categories':'Scroll horizontally to explore each category.',
  's-worldmap':'We source globally and distribute across UAE & GCC.',
  's-brands': 'Our global brand portfolio — Emborg, Farm Frites, Tulip.',
  's-serve':  'From 5-star kitchens to supermarket shelves.',
  's-contact':'Ready to partner with us? Let\'s talk!',
};
const guideBubble = document.getElementById('guideBubble');
const bubbleText  = document.getElementById('bubbleText');
const guideMascot = document.getElementById('guideMascot');
let activeSection = null, hideTimer;

/* Mascot is now a static PNG — show bubble after loader finishes */
setTimeout(() => showBubble('home', true), 2800);

function showBubble(id, force) {
  if (activeSection === id && !force) return;
  activeSection = id;
  const msg = BUBBLES[id]; if (!msg) return;
  guideBubble.classList.remove('show');
  clearTimeout(hideTimer);
  setTimeout(() => {
    bubbleText.textContent = msg;
    guideBubble.classList.add('show');
    hideTimer = setTimeout(() => guideBubble.classList.remove('show'), 5000);
  }, 200);
}

function detectSection() {
  const mid = window.scrollY + window.innerHeight * .45;
  const sections = ['s-contact', 's-serve', 's-brands', 's-worldmap', 's-categories', 's-products', 's-gateway'];
  let active = 'home';
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el && el.offsetTop <= mid + 100) active = id;
  });
  showBubble(active);
}

guideMascot && guideMascot.addEventListener('click', () => {
  guideBubble.classList.contains('show')
    ? guideBubble.classList.remove('show')
    : showBubble(activeSection, true);
});

/* ═══════════════════════════════════════════════════════════════
   FEATURE 2 — POLAROID GALLERY
   Scroll-triggered slide-in from alternating sides + hover tilt
   ═══════════════════════════════════════════════════════════════ */
function initPolaroidGallery() {
  const polaroids = gsap.utils.toArray('.polaroid');
  if (!polaroids.length) return;

  /* Set initial hidden state */
  polaroids.forEach((pol, i) => {
    const tilt  = parseFloat(pol.dataset.tilt || 0);
    const fromL = i % 2 === 0;
    gsap.set(pol, { rotation: tilt, x: fromL ? -180 : 180, opacity: 0, scale: 0.85 });
  });

  /* Header fade in */
  gsap.from('.pol-header', {
    opacity: 0, y: 40, duration: 1.2, ease: 'expo.out',
    scrollTrigger: { trigger: '#s-polaroids', start: 'top 80%', once: true },
  });

  /* Cards cascade in */
  ScrollTrigger.create({
    trigger: '#s-polaroids',
    start: 'top 65%',
    once: true,
    onEnter() {
      polaroids.forEach((pol, i) => {
        const tilt  = parseFloat(pol.dataset.tilt || 0);
        const delay = parseFloat(pol.dataset.delay || 0);
        gsap.to(pol, {
          x: 0, opacity: 1, scale: 1, rotation: tilt,
          duration: 1.4, delay, ease: 'back.out(1.6)',
        });
      });
    }
  });

  /* Hover: straighten + scale up; leave: restore tilt */
  polaroids.forEach(pol => {
    const tilt = parseFloat(pol.dataset.tilt || 0);
    pol.addEventListener('mouseenter', () =>
      gsap.to(pol, { scale: 1.12, rotation: 0, zIndex: 20, duration: 0.35, ease: 'expo.out' })
    );
    pol.addEventListener('mouseleave', () =>
      gsap.to(pol, { scale: 1, rotation: tilt, zIndex: 1, duration: 0.45, ease: 'expo.inOut' })
    );
  });
}

/* ═══════════════════════════════════════════════════════════════
   FEATURE 3 — PRODUCT MAGNETS (drag & drop)
   Mouse + touch, constrained to board bounds, GSAP micro-bounce
   ═══════════════════════════════════════════════════════════════ */
function initProductMagnets() {
  const board = document.getElementById('magnetsBoard');
  if (!board) return;

  /* Build photo-card content for each magnet */
  document.querySelectorAll('.magnet').forEach(mag => {
    const img   = mag.dataset.img   || '';
    const label = mag.dataset.label || '';
    mag.innerHTML = `
      <img class="mag-img" src="${img}" alt="${label}" loading="lazy" draggable="false"/>
      <div class="mag-label">${label}</div>
    `;
  });

  /* Header reveal */
  gsap.from('.mag-header > *', {
    opacity: 0, y: 30, duration: 1, stagger: 0.15, ease: 'expo.out',
    scrollTrigger: { trigger: '#s-magnets', start: 'top 75%', once: true },
  });

  /* Magnets pop in */
  ScrollTrigger.create({
    trigger: '#s-magnets', start: 'top 70%', once: true,
    onEnter() {
      gsap.from('.magnet', {
        opacity: 0, scale: 0, duration: 0.7, stagger: 0.08, ease: 'back.out(2.5)',
        delay: 0.4,
      });
    }
  });

  /* Drag logic */
  document.querySelectorAll('.magnet').forEach(mag => {
    let dragging = false, startCX, startCY, startL, startT;

    function onDown(e) {
      dragging = true;
      const cl = e.touches ? e.touches[0].clientX : e.clientX;
      const ct = e.touches ? e.touches[0].clientY : e.clientY;
      startCX = cl; startCY = ct;
      const br = mag.getBoundingClientRect();
      const bo = board.getBoundingClientRect();
      startL = br.left - bo.left;
      startT = br.top  - bo.top;
      mag.style.zIndex = 100;
      gsap.to(mag, { scale: 1.08, rotation: 4, duration: 0.2, ease: 'expo.out' });
      e.preventDefault();
    }
    function onMove(e) {
      if (!dragging) return;
      const cl = e.touches ? e.touches[0].clientX : e.clientX;
      const ct = e.touches ? e.touches[0].clientY : e.clientY;
      const bo = board.getBoundingClientRect();
      const newL = Math.max(0, Math.min(startL + cl - startCX, bo.width  - mag.offsetWidth));
      const newT = Math.max(0, Math.min(startT + ct - startCY, bo.height - mag.offsetHeight));
      mag.style.left = newL + 'px';
      mag.style.top  = newT + 'px';
      e.preventDefault();
    }
    function onUp() {
      if (!dragging) return;
      dragging = false;
      mag.style.zIndex = 10;
      gsap.to(mag, { scale: 1, rotation: 0, duration: 0.4, ease: 'back.out(2)' });
    }

    mag.addEventListener('mousedown',  onDown, { passive: false });
    mag.addEventListener('touchstart', onDown, { passive: false });
    window.addEventListener('mousemove',  onMove, { passive: false });
    window.addEventListener('touchmove',  onMove, { passive: false });
    window.addEventListener('mouseup',  onUp);
    window.addEventListener('touchend', onUp);
  });
}

/* ═══════════════════════════════════════════════════════════════
   FEATURE 4 — GOLD GRAIN PHYSICS ENGINE
   Custom gravity + bounce, triggered once when world map enters
   ═══════════════════════════════════════════════════════════════ */
function initGoldPhysics() {
  const canvas = document.getElementById('physicsCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  let grains = [], rafId, active = false;

  function spawnGrains() {
    grains = [];
    for (let i = 0; i < 40; i++) {
      grains.push({
        x: Math.random() * window.innerWidth,
        y: -Math.random() * 300 - 10,
        vx: (Math.random() - 0.5) * 4,
        vy: Math.random() * 2 + 0.5,
        r: Math.random() * 4 + 2,
        alpha: 1,
        bounce: 0.40 + Math.random() * 0.25,
        friction: 0.96,
        hue: 40 + Math.random() * 18,
        sat: 65 + Math.random() * 25,
        lit: 52 + Math.random() * 22,
      });
    }
  }

  function loop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const floor = canvas.height - 4;
    let moving = false;

    grains.forEach(g => {
      g.vy += 0.55;          // gravity
      g.x  += g.vx;
      g.y  += g.vy;

      /* Floor */
      if (g.y + g.r >= floor) {
        g.y   = floor - g.r;
        g.vy *= -g.bounce;
        g.vx *= g.friction;
        if (Math.abs(g.vy) < 0.4) g.vy = 0;
      }
      /* Walls */
      if (g.x - g.r < 0)             { g.x = g.r;                  g.vx *= -0.6; }
      if (g.x + g.r > canvas.width)  { g.x = canvas.width - g.r;   g.vx *= -0.6; }

      if (Math.abs(g.vy) > 0.2 || Math.abs(g.vx) > 0.2) moving = true;

      /* Render shiny sphere */
      const grd = ctx.createRadialGradient(
        g.x - g.r * 0.35, g.y - g.r * 0.35, g.r * 0.05,
        g.x, g.y, g.r
      );
      grd.addColorStop(0, `hsla(${g.hue},${g.sat + 20}%,${g.lit + 25}%,${g.alpha})`);
      grd.addColorStop(1, `hsla(${g.hue},${g.sat}%,${g.lit}%,${g.alpha * 0.7})`);
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
      ctx.fillStyle = grd;
      ctx.fill();
    });

    if (!moving) {
      /* All settled — fade out after 1.5s */
      setTimeout(() => {
        let a = 1;
        const fade = setInterval(() => {
          a -= 0.04;
          grains.forEach(g => g.alpha = Math.max(0, a));
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          grains.forEach(g => {
            const grd = ctx.createRadialGradient(g.x - g.r * 0.35, g.y - g.r * 0.35, 0, g.x, g.y, g.r);
            grd.addColorStop(0, `hsla(${g.hue},${g.sat + 20}%,${g.lit + 25}%,${g.alpha})`);
            grd.addColorStop(1, `hsla(${g.hue},${g.sat}%,${g.lit}%,${g.alpha * 0.7})`);
            ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
            ctx.fillStyle = grd; ctx.fill();
          });
          if (a <= 0) {
            clearInterval(fade);
            canvas.style.display = 'none';
            active = false;
          }
        }, 40);
      }, 1500);
      return; // Stop rAF
    }

    rafId = requestAnimationFrame(loop);
  }

  ScrollTrigger.create({
    trigger: '#s-worldmap', start: 'top 60%', once: true,
    onEnter() {
      if (active) return;
      active = true;
      canvas.style.display = 'block';
      spawnGrains();
      rafId = requestAnimationFrame(loop);
    }
  });
}

/* ═══════════════════════════════════════════════════════════════
   FEATURE 5 — AUDIO EASTER EGGS (Web Audio API synthesis)
   All sounds generated programmatically — zero audio files
   ═══════════════════════════════════════════════════════════════ */
function initAudioEasterEggs() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;

  let ac = null;
  /* Lazily create AudioContext on first user gesture */
  function getAC() {
    if (!ac) ac = new AC();
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  /* Play a sine/triangle tone with smooth envelope */
  function chime(freq, dur = 0.45, vol = 0.07, type = 'sine') {
    const a = getAC();
    const osc  = a.createOscillator();
    const gain = a.createGain();
    osc.connect(gain);
    gain.connect(a.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, a.currentTime);
    gain.gain.setValueAtTime(0, a.currentTime);
    gain.gain.linearRampToValueAtTime(vol, a.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    osc.start(a.currentTime);
    osc.stop(a.currentTime + dur + 0.05);
  }

  /* Filtered noise whoosh */
  function whoosh() {
    const a = getAC();
    const buf  = a.createBuffer(1, a.sampleRate * 0.3, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src    = a.createBufferSource();
    src.buffer   = buf;
    const filter = a.createBiquadFilter();
    filter.type  = 'bandpass';
    filter.frequency.setValueAtTime(500, a.currentTime);
    filter.frequency.linearRampToValueAtTime(2400, a.currentTime + 0.12);
    filter.Q.value = 1.5;
    const gain = a.createGain();
    gain.gain.setValueAtTime(0.05, a.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.3);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(a.destination);
    src.start();
  }

  /* Three ascending discovery notes: C5–E5–G5 */
  function discovery() {
    [523.25, 659.25, 783.99].forEach((f, i) =>
      setTimeout(() => chime(f, 0.55, 0.06), i * 160)
    );
  }

  /* Warm three-note contact bell */
  function contactBell() {
    chime(440, 0.7, 0.06);
    setTimeout(() => chime(554.37, 0.6, 0.05), 100);
    setTimeout(() => chime(659.25, 0.8, 0.06, 'triangle'), 200);
  }

  /* ── Attach to elements ── */

  /* Logo click → single golden chime */
  const logo = document.querySelector('.nav-logo');
  if (logo) logo.addEventListener('click', () => chime(880, 0.4, 0.07));

  /* Brand giant names hover → whoosh */
  document.querySelectorAll('.brand-giant').forEach(el =>
    el.addEventListener('mouseenter', whoosh)
  );

  /* World map enters → discovery notes (after 600ms so it's not instant) */
  ScrollTrigger.create({
    trigger: '#s-worldmap', start: 'top 55%', once: true,
    onEnter: () => setTimeout(discovery, 600),
  });

  /* Contact CTA click → warm bell */
  const cta = document.getElementById('contactCta');
  if (cta) cta.addEventListener('click', contactBell);

  /* Polaroid click → soft click tap */
  document.querySelectorAll('.polaroid').forEach(pol =>
    pol.addEventListener('click', () => chime(1200, 0.15, 0.04, 'triangle'))
  );

  /* Mascot click → higher chime surprise */
  const mascot = document.getElementById('guideMascot');
  if (mascot) mascot.addEventListener('click', () => {
    chime(1047, 0.2, 0.05);
    setTimeout(() => chime(1319, 0.25, 0.04), 80);
  });
}

/* ═══════════════════════════════════════════════════════════════
   CRAZY FEATURE A — MAGNETIC BUTTONS
   Buttons & nav pills physically attract the cursor within 80px
   ═══════════════════════════════════════════════════════════════ */
function initMagneticButtons() {
  const els = document.querySelectorAll(
    '.btn-hero, #contactCta, .cat-badge, .vault-cta, .pol-badge, .mag-badge'
  );

  els.forEach(el => {
    el.addEventListener('mousemove', e => {
      const r  = el.getBoundingClientRect();
      const cx = r.left + r.width  / 2;
      const cy = r.top  + r.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const radius = 90;
      if (dist < radius) {
        const pull = (1 - dist / radius) * 0.45;
        gsap.to(el, { x: dx * pull * 1.6, y: dy * pull * 1.2, duration: 0.25, ease: 'power2.out', overwrite: true });
      }
    });
    el.addEventListener('mouseleave', () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.45)', overwrite: true });
    });
  });
}

/* ═══════════════════════════════════════════════════════════════
   CRAZY FEATURE B — TEXT SCRAMBLE REVEAL
   Headlines cycle through random chars before snapping to real text
   ═══════════════════════════════════════════════════════════════ */
const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ@#$%&!?0123456789';

class TextScrambler {
  constructor(el) {
    this.el          = el;
    this.originalHTML = el.innerHTML;
    this.plainText    = el.textContent.replace(/\s+/g, ' ').trim();
  }

  start() {
    const chars = this.plainText.split('');
    const len   = chars.length;
    const el    = this.el;
    const orig  = this.originalHTML;

    const queue = chars.map((ch, i) => ({
      final : ch,
      start : Math.floor(Math.random() * 6),
      end   : Math.floor(Math.random() * 8) + 8 + Math.floor(i * 0.6),
    }));

    let frame = 0;

    const tick = () => {
      let out = '', done = 0;
      for (const q of queue) {
        if (q.final === ' ') { out += ' '; done++; continue; }
        if (frame >= q.end) {
          out += q.final; done++;
        } else if (frame >= q.start) {
          out += `<span class="sc">${SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)]}</span>`;
        } else {
          out += `<span style="opacity:.2">${SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)]}</span>`;
        }
      }
      el.innerHTML = out;
      if (done < len) { frame++; requestAnimationFrame(tick); }
      else el.innerHTML = orig; // restore original HTML perfectly
    };

    requestAnimationFrame(tick);
  }
}

function initTextScramble() {
  /* Targets: big display text that isn't actively animated by GSAP opacity */
  const targets = [
    '.brand-giant',
    '.serve-word',
    '.pol-title',
    '.mag-title',
  ];

  targets.forEach(sel => {
    document.querySelectorAll(sel).forEach(el => {
      let triggered = false;
      ScrollTrigger.create({
        trigger: el,
        start: 'top 82%',
        once: true,
        onEnter() {
          if (triggered) return;
          triggered = true;
          /* Small delay so GSAP opacity reveal fires first */
          setTimeout(() => new TextScrambler(el).start(), 80);
        }
      });
    });
  });
}

/* ═══════════════════════════════════════════════════════════════
   CRAZY FEATURE C — DOUBLE-CLICK GOLD FIREWORKS
   Any double-click anywhere spawns a burst of gold sparks
   ═══════════════════════════════════════════════════════════════ */
function initFireworks() {
  document.addEventListener('dblclick', e => {
    const x = e.clientX;
    const y = e.clientY;
    const COUNT = 22;

    /* Central flash */
    const flash = document.createElement('div');
    Object.assign(flash.style, {
      position: 'fixed', left: x + 'px', top: y + 'px',
      width: '10px', height: '10px', borderRadius: '50%',
      background: '#fffbe8', pointerEvents: 'none',
      zIndex: '99998', transform: 'translate(-50%,-50%)',
    });
    document.body.appendChild(flash);
    gsap.to(flash, { scale: 5, opacity: 0, duration: 0.35, ease: 'power2.out', onComplete: () => flash.remove() });

    /* Sparks */
    for (let i = 0; i < COUNT; i++) {
      const angle  = (i / COUNT) * Math.PI * 2 + Math.random() * 0.4;
      const dist   = 50 + Math.random() * 90;
      const size   = 3 + Math.random() * 5;
      const hue    = 38 + Math.random() * 20;
      const dur    = 0.45 + Math.random() * 0.4;
      const tx     = Math.cos(angle) * dist;
      const ty     = Math.sin(angle) * dist + Math.random() * 30;

      const spark = document.createElement('div');
      Object.assign(spark.style, {
        position: 'fixed', left: x + 'px', top: y + 'px',
        width: size + 'px', height: size + 'px',
        borderRadius: '50%',
        background: `hsl(${hue},90%,65%)`,
        boxShadow: `0 0 ${size * 2}px hsl(${hue},90%,70%)`,
        pointerEvents: 'none', zIndex: '99998',
        transform: 'translate(-50%,-50%)',
      });
      document.body.appendChild(spark);
      gsap.to(spark, {
        x: tx, y: ty, opacity: 0, scale: 0,
        duration: dur, ease: 'power2.out',
        onComplete: () => spark.remove(),
      });
    }
  });
}

/* ═══════════════════════════════════════════════════════════════
   CRAZY FEATURE D — KONAMI CODE SECRET VAULT
   ↑ ↑ ↓ ↓ ← → ← → B A  → opens partner vault overlay
   ═══════════════════════════════════════════════════════════════ */
function initKonamiVault() {
  const CODE = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown',
                'ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  let pos = 0;

  document.addEventListener('keydown', e => {
    if (e.key === CODE[pos]) {
      pos++;
      if (pos === CODE.length) { pos = 0; openVault(); }
    } else {
      pos = (e.key === CODE[0]) ? 1 : 0;
    }
  });

  function openVault() {
    if (document.getElementById('vault-overlay')) return; // prevent double-open

    const v = document.createElement('div');
    v.id = 'vault-overlay';
    v.innerHTML = `
      <div class="vault-inner">
        <button class="vault-close" id="vaultClose">✕</button>
        <div class="vault-badge">CLASSIFIED · PARTNERS ONLY</div>
        <img src="assets/mascot-nobg.png" class="vault-mascot" alt="Mascot"/>
        <h2 class="vault-title">The Vault</h2>
        <p class="vault-sub">You found the secret entrance.<br>This one's for our partners.</p>
        <hr class="vault-divider"/>
        <div class="vault-info">
          <div class="vault-row">
            <span class="vault-label">Direct Trade Line</span>
            <span class="vault-val">+971 50 XXX XXXX</span>
          </div>
          <div class="vault-row">
            <span class="vault-label">Trade Email</span>
            <span class="vault-val">trade@khatfatalburak.com</span>
          </div>
          <div class="vault-row">
            <span class="vault-label">Min. Order Qty</span>
            <span class="vault-val">Custom — Let's talk</span>
          </div>
          <div class="vault-row">
            <span class="vault-label">Coverage</span>
            <span class="vault-val">UAE · GCC · International</span>
          </div>
        </div>
        <a href="mailto:trade@khatfatalburak.com" class="vault-cta">Request Partner Access</a>
        <p class="vault-code">Access code: ↑↑↓↓←→←→ B A</p>
      </div>`;
    document.body.appendChild(v);

    gsap.fromTo(v, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out' });
    gsap.fromTo(v.querySelector('.vault-inner'),
      { y: 55, scale: 0.92, opacity: 0 },
      { y: 0,  scale: 1,    opacity: 1, duration: 0.65, ease: 'back.out(1.5)', delay: 0.05 }
    );

    const close = () => gsap.to(v, { opacity: 0, duration: 0.25, onComplete: () => v.remove() });
    document.getElementById('vaultClose').addEventListener('click', close);
    v.addEventListener('click', e => { if (e.target === v) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); }, { once: true });
  }
}
