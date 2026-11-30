/**
 * Reusable WebGL2 Studio Stage Controller (V3 — Bright Editorial Backdrop & Minimal UI)
 * Powers both single-card 3D inspection and the 8-card Collector Gallery.
 */
import { CSM_CARDS, FINISH_MODES } from './cards-data.js';
import { getFrameTextures } from './card-composite.js';
import { HoloCardEngine } from './holo-engine.js';

function hexToRgb(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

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
    this.particles = Array.from({ length: 36 }, () => this._spawn(true));
    this.palette = CSM_CARDS[0].palette;
    this.curTop = hexToRgb(this.palette.studioTop);
    this.curMid = hexToRgb(this.palette.studioMid);
    this.curEdge = hexToRgb(this.palette.studioEdge);
    this.curAcc = hexToRgb(this.palette.accent);
  }

  _spawn(initial = false) {
    return {
      x: Math.random(),
      y: initial ? Math.random() : 1.05 + Math.random() * 0.15,
      r: 1.2 + Math.random() * 3.0,
      vy: 0.009 + Math.random() * 0.02,
      vx: (Math.random() - 0.5) * 0.007,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.20 + Math.random() * 0.45,
      star: Math.random() < 0.3,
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

  render(dt, t, rotY, rotX, floatY, showDock) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const lerp = Math.min(1, dt * 5.0);

    const tTop = hexToRgb(this.palette.studioTop);
    const tMid = hexToRgb(this.palette.studioMid);
    const tEdge = hexToRgb(this.palette.studioEdge);
    const tAcc = hexToRgb(this.palette.accent);
    for (let i = 0; i < 3; i++) {
      this.curTop[i] += (tTop[i] - this.curTop[i]) * lerp;
      this.curMid[i] += (tMid[i] - this.curMid[i]) * lerp;
      this.curEdge[i] += (tEdge[i] - this.curEdge[i]) * lerp;
      this.curAcc[i] += (tAcc[i] - this.curAcc[i]) * lerp;
    }

    const [tr, tg, tb] = this.curTop.map(Math.round);
    const [mr, mg, mb] = this.curMid.map(Math.round);
    const [er, eg, eb] = this.curEdge.map(Math.round);
    const [ar, ag, ab] = this.curAcc.map(Math.round);

    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // 1. Bright sunlit editorial studio gradient (zero black!)
    const cx = W * 0.5 + rotY * W * 0.06;
    const cy = H * (showDock ? 0.36 : 0.40) - rotX * H * 0.05;
    const bgGrad = ctx.createRadialGradient(cx, cy, W * 0.02, W * 0.5, H * 0.48, Math.max(W, H) * 0.78);
    bgGrad.addColorStop(0, `rgb(${tr}, ${tg}, ${tb})`);
    bgGrad.addColorStop(0.52, `rgb(${mr}, ${mg}, ${mb})`);
    bgGrad.addColorStop(1, `rgb(${er}, ${eg}, ${eb})`);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Soft prism silk glow behind card
    const breathe = 0.88 + 0.12 * Math.sin(t * 1.35);
    const auraR = Math.min(W, H) * 0.44 * breathe;
    const aura = ctx.createRadialGradient(W * 0.5, H * (showDock ? 0.44 : 0.48), auraR * 0.04, W * 0.5, H * (showDock ? 0.44 : 0.48), auraR);
    aura.addColorStop(0, 'rgba(255, 255, 255, 0.46)');
    aura.addColorStop(0.45, `rgba(${ar}, ${ag}, ${ab}, 0.14)`);
    aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);

    // 3. Soft realistic contact shadow on gallery tabletop
    const floorY = H * (showDock ? 0.79 : 0.84);
    const shadowScale = 1.0 - floatY * 1.8;
    const rx = Math.min(W, H) * 0.21 * shadowScale;
    const ry = rx * 0.14;
    ctx.save();
    ctx.translate(W * 0.5 + rotY * W * 0.04, floorY);
    ctx.scale(1, ry / rx);
    const shGrad = ctx.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx);
    shGrad.addColorStop(0, 'rgba(35, 24, 26, 0.34)');
    shGrad.addColorStop(0.55, 'rgba(35, 24, 26, 0.14)');
    shGrad.addColorStop(1, 'rgba(35, 24, 26, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. Delicate floating sunlit motes & 4-pt sparkles
    for (const p of this.particles) {
      p.y -= p.vy * dt;
      p.x += (p.vx + Math.sin(t * 0.75 + p.phase) * 0.005) * dt;
      if (p.y < -0.05) Object.assign(p, this._spawn(false));
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;

      const tw = 0.42 + 0.58 * Math.sin(t * 2.0 + p.phase);
      const px = (p.x + rotY * 0.03 * (p.r / 4)) * W;
      const py = (p.y - rotX * 0.03 * (p.r / 4)) * H;
      const rad = p.r * this.dpr * 1.3;

      if (p.star) {
        ctx.save();
        ctx.translate(px, py);
        ctx.fillStyle = `rgba(255, 255, 255, ${(p.alpha * tw * 1.3).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, -rad * 2);
        ctx.lineTo(rad * 0.4, -rad * 0.4);
        ctx.lineTo(rad * 2, 0);
        ctx.lineTo(rad * 0.4, rad * 0.4);
        ctx.lineTo(0, rad * 2);
        ctx.lineTo(-rad * 0.4, rad * 0.4);
        ctx.lineTo(-rad * 2, 0);
        ctx.lineTo(-rad * 0.4, -rad * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        const g = ctx.createRadialGradient(px, py, 0, px, py, rad * 2.2);
        g.addColorStop(0, `rgba(255, 255, 255, ${(p.alpha * tw).toFixed(3)})`);
        g.addColorStop(0.5, `rgba(${ar}, ${ag}, ${ab}, ${(p.alpha * tw * 0.25).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, rad * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

export function createGalleryStage(root, { onCloseInspect, getCollectedSet }) {
  const $ = (s) => root.querySelector(s);
  const stage = $('#gl-stage');
  const bgCanvas = $('#bg-canvas');
  const cardCanvas = $('#card-canvas');
  const dockWrap = $('#dock-wrap');
  const backBtn = $('#btn-back-pack');
  const panel = $('#panel');
  const panelToggle = $('#btn-panel');

  const backdrop = new StudioBackdrop(bgCanvas);
  const engine = new HoloCardEngine(cardCanvas);

  const state = {
    visible: false,
    inspectMode: false,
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

  function resize() {
    if (!state.visible) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    backdrop.resize(rect.width, rect.height);
    engine.resize(rect.width, rect.height);
  }

  function syncUI() {
    root.querySelectorAll('[data-finish]').forEach((btn) => {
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

  function refreshCollectionBadges() {
    const owned = getCollectedSet ? getCollectedSet() : new Set();
    root.querySelectorAll('.dock-card').forEach((el, i) => {
      el.classList.toggle('owned', owned.has(CSM_CARDS[i].id));
    });
  }

  async function selectCard(idx, { spinKick = true } = {}) {
    const clamped = ((idx % CSM_CARDS.length) + CSM_CARDS.length) % CSM_CARDS.length;
    state.activeIdx = clamped;
    const card = CSM_CARDS[clamped];

    state.finish = card.defaults.finish;
    state.holo = card.defaults.holo;
    state.glitter = card.defaults.glitter;
    state.relief = card.defaults.relief;
    state.emboss = card.defaults.emboss;
    syncUI();

    backdrop.setPalette(card.palette);
    $('#card-name').textContent = card.name;
    $('#card-meta').textContent = `${card.code} · ${card.rarity}`;
    document.documentElement.style.setProperty('--accent', card.palette.accent);
    document.documentElement.style.setProperty('--gold', card.palette.gold);

    root.querySelectorAll('.dock-card').forEach((el, i) => {
      el.classList.toggle('active', i === clamped);
    });

    await engine.loadCard(card, getFrameTextures(card));

    if (spinKick) {
      rotY.v += (Math.random() < 0.5 ? 1 : -1) * 5.2;
      rotX.v -= 1.4;
    }
  }

  const finishWrap = $('#finish-group');
  finishWrap.innerHTML = '';
  for (const m of FINISH_MODES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pill-btn';
    btn.dataset.finish = String(m.id);
    btn.textContent = m.label;
    btn.addEventListener('click', () => {
      state.finish = m.id;
      syncUI();
    });
    finishWrap.append(btn);
  }

  const dock = $('#dock');
  dock.innerHTML = '';
  CSM_CARDS.forEach((card, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `dock-card ${idx === 0 ? 'active' : ''}`;
    btn.style.setProperty('--card-accent', card.palette.accent);
    btn.title = `${card.code} ${card.name}`;
    btn.innerHTML = `
      <img src="${card.thumb}" alt="${card.code} ${card.name}" loading="eager">
      <span class="dock-own">✓</span>
      <span class="dock-rar">${card.rarity}</span>
    `;
    btn.addEventListener('click', () => selectCard(idx));
    dock.append(btn);
  });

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

  panelToggle.addEventListener('click', () => {
    const collapsed = panel.classList.toggle('collapsed');
    panelToggle.classList.toggle('active', !collapsed);
  });

  backBtn.addEventListener('click', () => onCloseInspect?.());
  $('#btn-prev').addEventListener('click', () => selectCard(state.activeIdx - 1));
  $('#btn-next').addEventListener('click', () => selectCard(state.activeIdx + 1));

  window.addEventListener('keydown', (e) => {
    if (!state.visible) return;
    if (e.key === 'Escape' && state.inspectMode) onCloseInspect?.();
    else if (!state.inspectMode && e.key === 'ArrowLeft') selectCard(state.activeIdx - 1);
    else if (!state.inspectMode && e.key === 'ArrowRight') selectCard(state.activeIdx + 1);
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
  window.addEventListener('resize', resize);

  let rafId = 0;
  let last = performance.now();
  let elapsed = 0;

  function loop(now) {
    if (!state.visible) {
      rafId = 0;
      return;
    }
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
      rotX.to = Math.cos(elapsed * 0.9) * 10.5 * deg;
      rotZ.to = Math.sin(elapsed * 0.9) * 2.0 * deg;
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

    const floatY = Math.sin(elapsed * 1.5) * 0.02;
    const showDock = !state.inspectMode;

    backdrop.render(dt, elapsed, rotY.x, rotX.x, floatY, showDock);
    engine.render({
      rotX: rotX.x,
      rotY: rotY.x,
      rotZ: rotZ.x,
      floatY,
      offsetY: showDock ? 0.08 : 0.01,
      time: elapsed,
      holo: state.holo,
      glitter: state.glitter,
      relief: state.relief,
      emboss: state.emboss,
      finish: state.finish,
      explode: explodeSpring.x,
    });

    rafId = requestAnimationFrame(loop);
  }

  return {
    async open({ cardId = null, inspectMode = false } = {}) {
      state.inspectMode = inspectMode;
      state.visible = true;
      state.explodeTarget = 0;
      explodeSpring.x = explodeSpring.to = explodeSpring.v = 0;
      explodeBtn.classList.remove('active');
      explodeBtn.setAttribute('aria-pressed', 'false');

      root.hidden = false;
      root.classList.add('open');
      dockWrap.hidden = inspectMode;
      backBtn.hidden = !inspectMode;

      refreshCollectionBadges();
      resize();

      const targetIdx = cardId
        ? Math.max(0, CSM_CARDS.findIndex((c) => c.id === cardId))
        : state.activeIdx;
      await selectCard(targetIdx, { spinKick: true });

      last = performance.now();
      if (!rafId) rafId = requestAnimationFrame(loop);
    },
    close() {
      state.visible = false;
      root.classList.remove('open');
      root.hidden = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    refreshCollectionBadges,
  };
}
