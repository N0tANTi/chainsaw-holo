import { CSM_CARDS, FINISH_MODES } from './cards-data.js';
import { createCardFrameTextures } from './frame-renderer.js';
import { HoloCardEngine } from './holo-engine.js';

const $ = (s) => document.querySelector(s);

class Spring {
  constructor(x, response = 0.36, bounce = 0.16) {
    this.x = x;
    this.to = x;
    this.v = 0;
    this.set(response, bounce);
  }
  set(response, bounce = 0) {
    this.k = (2 * Math.PI / response) ** 2;
    this.c = 4 * Math.PI * (1 - bounce) / response;
  }
  step(dt) {
    this.v += (this.k * (this.to - this.x) - this.c * this.v) * dt;
    this.x += this.v * dt;
  }
}

class StudioBackdrop {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = Array.from({ length: 46 }, () => this._spawn(true));
    this.palette = CSM_CARDS[0].palette;
  }

  _spawn(initial = false) {
    return {
      x: Math.random(),
      y: initial ? Math.random() : 1.05 + Math.random() * 0.15,
      r: 1.0 + Math.random() * 3.0,
      vy: 0.010 + Math.random() * 0.024,
      vx: (Math.random() - 0.5) * 0.007,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.14 + Math.random() * 0.48,
      warm: Math.random() < 0.65,
    };
  }

  setPalette(palette) {
    this.palette = palette;
  }

  resize(w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
    this.dpr = dpr;
  }

  render(dt, t, rotY, rotX, floatY) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const cx = W * 0.5 + rotY * W * 0.06;
    const cy = H * 0.44 - rotX * H * 0.05;
    const bgGrad = ctx.createRadialGradient(cx, cy, W * 0.02, W * 0.5, H * 0.46, Math.max(W, H) * 0.68);
    bgGrad.addColorStop(0, this.palette.accentDeep);
    bgGrad.addColorStop(0.38, this.palette.studioBg);
    bgGrad.addColorStop(1, this.palette.studioEdge);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Breathing studio halo behind card
    const breathe = 0.86 + 0.14 * Math.sin(t * 1.35);
    const auraR = Math.min(W, H) * 0.40 * breathe;
    const aura = ctx.createRadialGradient(W * 0.5, H * 0.43, auraR * 0.05, W * 0.5, H * 0.43, auraR);
    aura.addColorStop(0, `${this.palette.accent}34`);
    aura.addColorStop(0.55, `${this.palette.accentDeep}16`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);

    // Soft elliptical floor shadow + bounce reflection
    const floorY = H * 0.79;
    const shadowScale = 1.0 - floatY * 1.8;
    const rx = Math.min(W, H) * 0.21 * shadowScale;
    const ry = rx * 0.14;
    ctx.save();
    ctx.translate(W * 0.5 + rotY * W * 0.04, floorY);
    ctx.scale(1, ry / rx);
    const shGrad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    shGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.30)');
    shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();

    const bounceGrad = ctx.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx * 0.85);
    bounceGrad.addColorStop(0, `${this.palette.accent}24`);
    bounceGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bounceGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Floating dust / ember bokeh
    const accentHex = this.palette.accent;
    const ar = parseInt(accentHex.slice(1, 3), 16);
    const ag = parseInt(accentHex.slice(3, 5), 16);
    const ab = parseInt(accentHex.slice(5, 7), 16);

    for (const p of this.particles) {
      p.y -= p.vy * dt;
      p.x += (p.vx + Math.sin(t * 0.75 + p.phase) * 0.005) * dt;
      if (p.y < -0.05) Object.assign(p, this._spawn(false));
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;

      const twinkle = 0.42 + 0.58 * Math.sin(t * 2.0 + p.phase);
      const px = (p.x + rotY * 0.03 * (p.r / 4)) * W;
      const py = (p.y - rotX * 0.03 * (p.r / 4)) * H;
      const rad = p.r * this.dpr * 1.4;

      const g = ctx.createRadialGradient(px, py, 0, px, py, rad * 2.2);
      const rgb = p.warm ? '255, 232, 212' : `${ar}, ${ag}, ${ab}`;
      g.addColorStop(0, `rgba(${rgb}, ${(p.alpha * twinkle).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(${rgb}, ${(p.alpha * twinkle * 0.35).toFixed(3)})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, rad * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

const stage = $('#stage');
const bgCanvas = $('#bg-canvas');
const cardCanvas = $('#card-canvas');

const backdrop = new StudioBackdrop(bgCanvas);
const engine = new HoloCardEngine(cardCanvas);
const frameCache = new Map();

const state = {
  activeIdx: 0,
  autoOrbit: true,
  finish: 0,
  explodeTarget: 0,
  holo: 0.92,
  glitter: 0.88,
  relief: 0.95,
  emboss: 1.05,
  pointerIn: false,
  dragging: false,
  nx: 0,
  ny: 0,
  dragBaseX: 0,
  dragBaseY: 0,
  dragOffsetX: 0,
  dragOffsetY: 0,
};

const rotX = new Spring(0, 0.36, 0.16);
const rotY = new Spring(0, 0.36, 0.16);
const rotZ = new Spring(0, 0.42, 0.14);
const explodeSpring = new Spring(0, 0.45, 0.22);

function updateStageSize() {
  const rect = stage.getBoundingClientRect();
  backdrop.resize(rect.width, rect.height);
  engine.resize(rect.width, rect.height);
}

function syncSlidersAndModeUI() {
  document.querySelectorAll('[data-finish]').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.finish) === state.finish);
  });
  const pairs = [
    ['#sl-holo', '#val-holo', state.holo],
    ['#sl-glitter', '#val-glitter', state.glitter],
    ['#sl-relief', '#val-relief', state.relief],
    ['#sl-emboss', '#val-emboss', state.emboss],
  ];
  for (const [sId, vId, val] of pairs) {
    $(sId).value = String(val);
    $(vId).textContent = `${Math.round(val * 100)}%`;
  }
}

async function selectCard(idx, { spinKick = true } = {}) {
  const clamped = ((idx % CSM_CARDS.length) + CSM_CARDS.length) % CSM_CARDS.length;
  state.activeIdx = clamped;
  const card = CSM_CARDS[clamped];

  // Apply this card's curated finish & material sweet-spot
  state.finish = card.defaults.finish;
  state.holo = card.defaults.holo;
  state.glitter = card.defaults.glitter;
  state.relief = card.defaults.relief;
  state.emboss = card.defaults.emboss;
  syncSlidersAndModeUI();

  backdrop.setPalette(card.palette);
  $('#card-name').textContent = card.name;
  $('#card-jp').textContent = card.jpName;
  $('#card-code').textContent = `${card.code} // ${card.sub}`;
  $('#card-rarity').textContent = card.rarityLabel;
  document.documentElement.style.setProperty('--accent', card.palette.accent);
  document.documentElement.style.setProperty('--gold', card.palette.gold);

  // Update dock active state
  document.querySelectorAll('.dock-card').forEach((el, i) => {
    el.classList.toggle('active', i === clamped);
  });

  if (!frameCache.has(card.id)) {
    frameCache.set(card.id, createCardFrameTextures(card));
  }
  await engine.loadCard(card, frameCache.get(card.id));
  $('#loading')?.remove();

  // Tactile spring flourish when swapping cards
  if (spinKick) {
    rotY.v += (Math.random() < 0.5 ? 1 : -1) * 4.8;
    rotX.v -= 1.4;
  }
}

function buildFinishButtons() {
  const wrap = $('#finish-group');
  wrap.innerHTML = '';
  for (const m of FINISH_MODES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pill-btn';
    btn.dataset.finish = String(m.id);
    btn.textContent = m.label;
    btn.addEventListener('click', () => {
      state.finish = m.id;
      syncSlidersAndModeUI();
    });
    wrap.append(btn);
  }
}

function buildGalleryDock() {
  const dock = $('#dock');
  dock.innerHTML = '';
  CSM_CARDS.forEach((card, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `dock-card ${idx === 0 ? 'active' : ''}`;
    btn.style.setProperty('--card-accent', card.palette.accent);
    btn.title = `${card.code} // ${card.name} (${card.sub})`;
    btn.innerHTML = `
      <img src="${card.thumb}" alt="${card.code} ${card.name}" loading="eager">
      <span class="dock-rar">${card.rarity}</span>
      <span class="dock-code">${card.code}</span>
    `;
    btn.addEventListener('click', () => selectCard(idx));
    dock.append(btn);
  });
}

function bindControls() {
  const orbitBtn = $('#btn-orbit');
  orbitBtn.addEventListener('click', () => {
    state.autoOrbit = !state.autoOrbit;
    orbitBtn.classList.toggle('active', state.autoOrbit);
    orbitBtn.setAttribute('aria-pressed', String(state.autoOrbit));
  });

  const explodeBtn = $('#btn-explode');
  explodeBtn.addEventListener('click', () => {
    state.explodeTarget = state.explodeTarget > 0.5 ? 0 : 1;
    explodeSpring.to = state.explodeTarget;
    explodeBtn.classList.toggle('active', state.explodeTarget > 0.5);
    explodeBtn.setAttribute('aria-pressed', String(state.explodeTarget > 0.5));
  });

  const bindSlider = (id, key, valId) => {
    const input = $(id);
    const out = $(valId);
    input.addEventListener('input', () => {
      state[key] = parseFloat(input.value);
      out.textContent = `${Math.round(state[key] * 100)}%`;
    });
  };
  bindSlider('#sl-holo', 'holo', '#val-holo');
  bindSlider('#sl-glitter', 'glitter', '#val-glitter');
  bindSlider('#sl-relief', 'relief', '#val-relief');
  bindSlider('#sl-emboss', 'emboss', '#val-emboss');

  const panel = $('#panel');
  const toggleBtn = $('#btn-panel');
  toggleBtn.addEventListener('click', () => {
    const collapsed = panel.classList.toggle('collapsed');
    toggleBtn.textContent = collapsed ? '展开调参' : '收起面板';
  });

  $('#btn-prev').addEventListener('click', () => selectCard(state.activeIdx - 1));
  $('#btn-next').addEventListener('click', () => selectCard(state.activeIdx + 1));

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') selectCard(state.activeIdx - 1);
    else if (e.key === 'ArrowRight') selectCard(state.activeIdx + 1);
  });

  const updateNorm = (e) => {
    const rect = stage.getBoundingClientRect();
    state.nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
    state.ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
  };

  stage.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') {
      state.pointerIn = true;
      updateNorm(e);
    }
  });
  stage.addEventListener('pointermove', (e) => {
    updateNorm(e);
    if (state.dragging) {
      state.dragOffsetX = Math.max(-1.4, Math.min(1.4, (e.clientX - state.dragBaseX) / 180));
      state.dragOffsetY = Math.max(-1.1, Math.min(1.1, (e.clientY - state.dragBaseY) / 180));
    }
  });
  stage.addEventListener('pointerleave', () => {
    state.pointerIn = false;
    state.dragging = false;
    state.dragOffsetX = 0;
    state.dragOffsetY = 0;
  });
  stage.addEventListener('pointerdown', (e) => {
    if (e.target !== cardCanvas && e.target !== stage) return;
    stage.setPointerCapture(e.pointerId);
    state.dragging = true;
    state.pointerIn = true;
    state.dragBaseX = e.clientX;
    state.dragBaseY = e.clientY;
    state.dragOffsetX = 0;
    state.dragOffsetY = 0;
    updateNorm(e);
  });
  const endDrag = () => {
    state.dragging = false;
    state.dragOffsetX = 0;
    state.dragOffsetY = 0;
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
}

let last = performance.now();
let elapsed = 0;

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;

  const deg = Math.PI / 180;
  const maxY = state.explodeTarget > 0.5 ? 36 * deg : 22 * deg;
  const maxX = state.explodeTarget > 0.5 ? 20 * deg : 15 * deg;

  if (state.dragging) {
    rotY.to = state.dragOffsetX * (state.explodeTarget > 0.5 ? 46 : 30) * deg;
    rotX.to = -state.dragOffsetY * 22 * deg;
    rotZ.to = -state.dragOffsetX * 3.2 * deg;
  } else if (state.pointerIn && !state.autoOrbit) {
    rotY.to = state.nx * maxY;
    rotX.to = -state.ny * maxX;
    rotZ.to = -state.nx * 2.0 * deg;
  } else if (state.pointerIn && state.autoOrbit) {
    const orbitY = Math.sin(elapsed * 1.15) * 6.0 * deg;
    const orbitX = Math.sin(elapsed * 2.2) * 3.2 * deg;
    rotY.to = state.nx * maxY * 0.82 + orbitY;
    rotX.to = -state.ny * maxX * 0.82 + orbitX;
    rotZ.to = -state.nx * 1.8 * deg;
  } else if (state.autoOrbit) {
    const ampBoost = state.explodeTarget > 0.5 ? 1.6 : 1.0;
    rotY.to = Math.sin(elapsed * 1.32) * 17.5 * deg * ampBoost;
    rotX.to = Math.cos(elapsed * 0.90) * 10.5 * deg;
    rotZ.to = Math.sin(elapsed * 0.90) * 2.0 * deg;
  } else {
    rotY.to = state.explodeTarget > 0.5 ? 24 * deg : 0;
    rotX.to = state.explodeTarget > 0.5 ? -8 * deg : 0;
    rotZ.to = 0;
  }

  const steps = Math.ceil(dt * 180);
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    rotX.step(h);
    rotY.step(h);
    rotZ.step(h);
    explodeSpring.step(h);
  }

  const floatY = Math.sin(elapsed * 1.5) * 0.020;

  backdrop.render(dt, elapsed, rotY.x, rotX.x, floatY);
  engine.render({
    rotX: rotX.x,
    rotY: rotY.x,
    rotZ: rotZ.x,
    floatY,
    offsetY: 0.08,
    time: elapsed,
    holo: state.holo,
    glitter: state.glitter,
    relief: state.relief,
    emboss: state.emboss,
    finish: state.finish,
    explode: explodeSpring.x,
  });

  requestAnimationFrame(tick);
}

buildFinishButtons();
buildGalleryDock();
bindControls();
updateStageSize();
window.addEventListener('resize', updateStageSize);
selectCard(0, { spinKick: false });
requestAnimationFrame(tick);
