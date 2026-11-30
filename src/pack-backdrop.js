/**
 * Bright, Luminous Editorial Art-Gallery Studio Backdrop (Zero Black!)
 * Renders a sunlit Japanese exhibition / designer paper-silk studio tailored to each
 * Chainsaw Man pack colorway:
 * - Soft warm alabaster/blush/lavender/azure/limestone gallery gradients
 * - Drifting translucent iridescent prism-caustic silk waves
 * - Subtle diagonal sunlit window light shafts & delicate cotton-paper grain
 * - Soft architectural concentric drafting rings + horizon sheen
 * - Floating warm dust motes & kinetic golden charge speed-lines during tear!
 */

function hexToRgb(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

export class PackBackdrop {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.w = 1280;
    this.h = 800;

    // Smoothly interpolated bright editorial studio colors
    this.curTop = [250, 241, 232];
    this.tgtTop = [250, 241, 232];
    this.curMid = [240, 217, 198];
    this.tgtMid = [240, 217, 198];
    this.curEdge = [219, 184, 160];
    this.tgtEdge = [219, 184, 160];
    this.curAccent = [232, 72, 16];
    this.tgtAccent = [232, 72, 16];
    this.curCaustic = [255, 180, 128];
    this.tgtCaustic = [255, 180, 128];

    this.flash = 0;

    this.motes = Array.from({ length: 44 }, () => this._spawn(true));
    this.rays = Array.from({ length: 36 }, (_, i) => ({
      angle: (i / 36) * Math.PI * 2 + (Math.random() - 0.5) * 0.12,
      width: 0.007 + Math.random() * 0.016,
      speed: 0.5 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
    }));

    this._buildPaperPattern();
  }

  _buildPaperPattern() {
    const p = document.createElement('canvas');
    p.width = 96;
    p.height = 96;
    const c = p.getContext('2d');
    const img = c.createImageData(96, 96);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() > 0.5 ? 255 : 140;
      img.data[i] = v;
      img.data[i + 1] = v - 4;
      img.data[i + 2] = v - 8;
      img.data[i + 3] = Math.floor(Math.random() * 10);
    }
    c.putImageData(img, 0, 0);
    this.paperGrain = this.ctx.createPattern(p, 'repeat');
  }

  _spawn(initial = false) {
    const depth = 0.35 + Math.random() * 0.9;
    return {
      x: Math.random(),
      y: initial ? Math.random() : 1.06 + Math.random() * 0.14,
      depth,
      r: (1.2 + Math.random() * 3.4) * depth,
      vy: (0.008 + Math.random() * 0.022) * depth,
      vx: (Math.random() - 0.5) * 0.008,
      phase: Math.random() * Math.PI * 2,
      alpha: (0.22 + Math.random() * 0.45) * Math.min(1, depth),
      star: Math.random() < 0.28,
    };
  }

  setSkin(skin) {
    this.tgtTop = hexToRgb(skin.bgTop || '#faf1e8');
    this.tgtMid = hexToRgb(skin.bgMid || '#f0d9c6');
    this.tgtEdge = hexToRgb(skin.bgEdge || '#dbb8a0');
    this.tgtAccent = hexToRgb(skin.hex || '#e24812');
    this.tgtCaustic = hexToRgb(skin.accent || '#ffd052');
  }

  triggerBurstFlash(strength = 1.0) {
    this.flash = Math.max(this.flash, strength);
  }

  resize(w, h, handheld = false) {
    this.dpr = Math.min(handheld ? 1.5 : 2, window.devicePixelRatio || 1);
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  }

  render(dt, t, { nx = 0, ny = 0, tearProgress = 0, spread = false, reduce = false } = {}) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const lerp = Math.min(1, dt * 4.2);

    for (let i = 0; i < 3; i++) {
      this.curTop[i] += (this.tgtTop[i] - this.curTop[i]) * lerp;
      this.curMid[i] += (this.tgtMid[i] - this.curMid[i]) * lerp;
      this.curEdge[i] += (this.tgtEdge[i] - this.curEdge[i]) * lerp;
      this.curAccent[i] += (this.tgtAccent[i] - this.curAccent[i]) * lerp;
      this.curCaustic[i] += (this.tgtCaustic[i] - this.curCaustic[i]) * lerp;
    }
    this.flash = Math.max(0, this.flash - dt * 2.5);

    const [tr, tg, tb] = this.curTop.map(Math.round);
    const [mr, mg, mb] = this.curMid.map(Math.round);
    const [er, eg, eb] = this.curEdge.map(Math.round);
    const [ar, ag, ab] = this.curAccent.map(Math.round);
    const [cr, cg, cb] = this.curCaustic.map(Math.round);

    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // 1. Luminous sunlit editorial studio backdrop
    const cx = W * 0.5 + nx * W * 0.045;
    const cy = H * 0.36 + ny * H * 0.03;
    const baseGrad = ctx.createRadialGradient(cx, cy, W * 0.02, W * 0.5, H * 0.48, Math.max(W, H) * 0.78);
    baseGrad.addColorStop(0, `rgb(${tr}, ${tg}, ${tb})`);
    baseGrad.addColorStop(0.52, `rgb(${mr}, ${mg}, ${mb})`);
    baseGrad.addColorStop(1, `rgb(${er}, ${eg}, ${eb})`);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Drifting Iridescent Prism-Caustic Silk Ribbons (like sunlight refracting through crystal)
    if (!reduce) {
      ctx.save();
      const blobs = [
        { x: 0.24 + Math.sin(t * 0.32) * 0.07 - nx * 0.04, y: 0.28 + Math.cos(t * 0.26) * 0.06, r: 0.36, col: `${ar}, ${ag}, ${ab}`, a: 0.14 },
        { x: 0.76 + Math.cos(t * 0.29) * 0.07 - nx * 0.04, y: 0.34 + Math.sin(t * 0.24) * 0.07, r: 0.34, col: `${cr}, ${cg}, ${cb}`, a: 0.18 },
        { x: 0.50 + Math.sin(t * 0.22 + 1.5) * 0.09, y: 0.72 + Math.cos(t * 0.21) * 0.05, r: 0.42, col: '255, 255, 255', a: 0.28 },
      ];
      for (const b of blobs) {
        const bx = b.x * W;
        const by = b.y * H;
        const br = Math.min(W, H) * b.r;
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        g.addColorStop(0, `rgba(${b.col}, ${b.a})`);
        g.addColorStop(0.55, `rgba(${b.col}, ${(b.a * 0.35).toFixed(3)})`);
        g.addColorStop(1, `rgba(${b.col}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      // Soft sunlit diagonal window light shafts
      ctx.translate(W * 0.5, H * 0.5);
      ctx.rotate(-0.42);
      const shaftOffset = Math.sin(t * 0.35) * W * 0.03 - nx * W * 0.05;
      for (const [ox, sw, op] of [[-0.22, 0.16, 0.22], [0.06, 0.09, 0.16], [0.24, 0.13, 0.12]]) {
        const sx = ox * W + shaftOffset;
        const sg = ctx.createLinearGradient(sx - sw * W * 0.5, 0, sx + sw * W * 0.5, 0);
        sg.addColorStop(0, 'rgba(255, 253, 248, 0)');
        sg.addColorStop(0.5, `rgba(255, 253, 248, ${op})`);
        sg.addColorStop(1, 'rgba(255, 253, 248, 0)');
        ctx.fillStyle = sg;
        ctx.fillRect(sx - sw * W * 0.5, -H, sw * W, H * 2);
      }
      ctx.restore();
    }

    // 3. Fine cotton-paper micro grain & delicate architectural drafting rings
    if (this.paperGrain) {
      ctx.save();
      ctx.fillStyle = this.paperGrain;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    ctx.save();
    const horizonY = Math.round(H * 0.77);
    const hGrad = ctx.createLinearGradient(0, horizonY, W, horizonY);
    hGrad.addColorStop(0, 'rgba(60, 40, 35, 0)');
    hGrad.addColorStop(0.5, `rgba(${ar}, ${ag}, ${ab}, ${spread ? 0.14 : 0.09})`);
    hGrad.addColorStop(1, 'rgba(60, 40, 35, 0)');
    ctx.strokeStyle = hGrad;
    ctx.lineWidth = Math.max(1, this.dpr);
    ctx.beginPath();
    ctx.moveTo(W * 0.08, horizonY);
    ctx.lineTo(W * 0.92, horizonY);
    ctx.stroke();

    if (!spread) {
      const ringR = Math.min(W, H) * (0.31 + Math.sin(t * 1.1) * 0.005 - tearProgress * 0.03);
      ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, ${(0.12 + tearProgress * 0.24).toFixed(3)})`;
      ctx.setLineDash([4 * this.dpr, 8 * this.dpr]);
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.49, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    // 4. Kinetic Manga Speed-Lines charging outward while tearing!
    const energy = Math.max(tearProgress, this.flash * 0.95);
    if (energy > 0.02 && !reduce) {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.47);
      const outer = Math.hypot(W, H) * 0.65;
      const inner = Math.min(W, H) * (0.27 - energy * 0.08);
      for (const ray of this.rays) {
        const pulse = 0.45 + 0.55 * Math.sin(t * 8.0 * ray.speed + ray.phase);
        const a = ray.angle + Math.sin(t * 0.9 + ray.phase) * 0.02;
        ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${(energy * pulse * 0.16).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a - ray.width) * outer, Math.sin(a - ray.width) * outer);
        ctx.lineTo(Math.cos(a + ray.width) * outer, Math.sin(a + ray.width) * outer);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 5. Floating luminous dust motes & subtle 4-pt sunlit glints
    if (!reduce) {
      const speedBoost = 1 + tearProgress * 2.5;
      for (const m of this.motes) {
        m.y -= m.vy * speedBoost * dt;
        m.x += (m.vx + Math.sin(t * 0.8 + m.phase) * 0.005) * dt;
        if (m.y < -0.06) Object.assign(m, this._spawn(false));
        if (m.x < -0.06) m.x = 1.06;
        if (m.x > 1.06) m.x = -0.06;

        const tw = 0.45 + 0.55 * Math.sin(t * 2.2 + m.phase);
        const px = (m.x - nx * 0.028 * m.depth) * W;
        const py = (m.y - ny * 0.022 * m.depth) * H;
        const rad = m.r * this.dpr;
        const alpha = m.alpha * tw;

        if (m.star) {
          ctx.save();
          ctx.translate(px, py);
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.92, alpha * 1.4).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(0, -rad * 2.1);
          ctx.lineTo(rad * 0.42, -rad * 0.42);
          ctx.lineTo(rad * 2.1, 0);
          ctx.lineTo(rad * 0.42, rad * 0.42);
          ctx.lineTo(0, rad * 2.1);
          ctx.lineTo(-rad * 0.42, rad * 0.42);
          ctx.lineTo(-rad * 2.1, 0);
          ctx.lineTo(-rad * 0.42, -rad * 0.42);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          const g = ctx.createRadialGradient(px, py, 0, px, py, rad * 2.4);
          g.addColorStop(0, `rgba(255, 252, 246, ${Math.min(0.85, alpha).toFixed(3)})`);
          g.addColorStop(0.5, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.35).toFixed(3)})`);
          g.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, rad * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 6. Radiant white-gold burst flash on pack rip
    if (this.flash > 0.01 && !reduce) {
      const fGrad = ctx.createRadialGradient(W * 0.5, H * 0.44, 0, W * 0.5, H * 0.44, Math.max(W, H) * 0.6);
      fGrad.addColorStop(0, `rgba(255, 252, 245, ${(this.flash * 0.65).toFixed(3)})`);
      fGrad.addColorStop(0.42, `rgba(${cr}, ${cg}, ${cb}, ${(this.flash * 0.28).toFixed(3)})`);
      fGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = fGrad;
      ctx.fillRect(0, 0, W, H);
    }
  }
}
