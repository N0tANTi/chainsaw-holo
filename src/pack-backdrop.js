/**
 * Cinematic Chainsaw Man Vault / Studio Backdrop Canvas for the Booster Pack Stage.
 * Renders:
 * - Color-synced dark luxury volumetric spotlight + breathing aura
 * - Subtle Manga/Print halftone dot matrix & architectural corner reticle lines
 * - Depth-layered floating embers & soft bokeh dust reacting with parallax to pointer
 * - Kinetic radial speed-lines & charge glow intensifying as you tear the foil pack
 * - Explosive breakaway prism flash & shockwave pulse on open!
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

    // Smoothly interpolated RGB theme colors so switching pack colorways glides cinematically
    this.curAccent = [232, 72, 16];
    this.tgtAccent = [232, 72, 16];
    this.curGlow = [64, 18, 8];
    this.tgtGlow = [64, 18, 8];
    this.curGold = [245, 206, 128];
    this.tgtGold = [245, 206, 128];

    this.flash = 0;

    this.motes = Array.from({ length: 56 }, () => this._spawn(true));
    this.rays = Array.from({ length: 32 }, (_, i) => ({
      angle: (i / 32) * Math.PI * 2 + (Math.random() - 0.5) * 0.14,
      width: 0.008 + Math.random() * 0.018,
      speed: 0.4 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
    }));

    this._buildHalftonePattern();
  }

  _buildHalftonePattern() {
    const p = document.createElement('canvas');
    p.width = 22;
    p.height = 22;
    const c = p.getContext('2d');
    c.fillStyle = 'rgba(255, 240, 232, 0.045)';
    c.beginPath();
    c.arc(11, 11, 1.25, 0, Math.PI * 2);
    c.fill();
    this.halftone = this.ctx.createPattern(p, 'repeat');
  }

  _spawn(initial = false) {
    const depth = 0.35 + Math.random() * 0.95;
    return {
      x: Math.random(),
      y: initial ? Math.random() : 1.06 + Math.random() * 0.14,
      depth,
      r: (0.9 + Math.random() * 2.8) * depth,
      vy: (0.011 + Math.random() * 0.03) * depth,
      vx: (Math.random() - 0.5) * 0.009,
      phase: Math.random() * Math.PI * 2,
      alpha: (0.16 + Math.random() * 0.52) * Math.min(1, depth),
      kind: Math.random() < 0.22 ? 'spark' : Math.random() < 0.55 ? 'warm' : 'accent',
    };
  }

  setSkin(skin) {
    this.tgtAccent = hexToRgb(skin.hex);
    this.tgtGlow = hexToRgb(skin.glow);
    this.tgtGold = hexToRgb(skin.accent || '#f5ce80');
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
    const lerp = Math.min(1, dt * 4.5);

    for (let i = 0; i < 3; i++) {
      this.curAccent[i] += (this.tgtAccent[i] - this.curAccent[i]) * lerp;
      this.curGlow[i] += (this.tgtGlow[i] - this.curGlow[i]) * lerp;
      this.curGold[i] += (this.tgtGold[i] - this.curGold[i]) * lerp;
    }
    this.flash = Math.max(0, this.flash - dt * 2.6);

    const [ar, ag, ab] = this.curAccent.map(Math.round);
    const [gr, gg, gb] = this.curGlow.map(Math.round);
    const [lr, lg, lb] = this.curGold.map(Math.round);

    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // 1. Deep noir vault radial base
    const cx = W * 0.5 + nx * W * 0.04;
    const cy = H * 0.46 + ny * H * 0.03;
    const baseGrad = ctx.createRadialGradient(cx, cy, W * 0.02, W * 0.5, H * 0.48, Math.max(W, H) * 0.72);
    baseGrad.addColorStop(0, `rgb(${gr}, ${gg}, ${gb})`);
    baseGrad.addColorStop(0.42, `rgb(${Math.round(gr * 0.42 + 7)}, ${Math.round(gg * 0.38 + 5)}, ${Math.round(gb * 0.42 + 7)})`);
    baseGrad.addColorStop(1, '#050305');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Feathered overhead volumetric studio spotlight (soft cinematic falloff, zero hard edges)
    const coneBoost = 0.16 + tearProgress * 0.20 + this.flash * 0.28;
    ctx.save();
    ctx.translate(W * 0.5 + nx * W * 0.03, H * 0.04);
    ctx.scale(spread ? 1.35 : 0.92, 1.55);
    const beamR = Math.min(W, H) * 0.56;
    const beamGrad = ctx.createRadialGradient(0, 0, beamR * 0.02, 0, beamR * 0.22, beamR);
    beamGrad.addColorStop(0, `rgba(${lr}, ${lg}, ${lb}, ${(coneBoost * 0.85).toFixed(3)})`);
    beamGrad.addColorStop(0.28, `rgba(${ar}, ${ag}, ${ab}, ${(coneBoost * 0.58).toFixed(3)})`);
    beamGrad.addColorStop(0.65, `rgba(${gr}, ${gg}, ${gb}, ${(coneBoost * 0.24).toFixed(3)})`);
    beamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.arc(0, beamR * 0.22, beamR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Subtle Manga/Print Halftone Texture & Architectural Vault Reticles
    if (this.halftone) {
      ctx.save();
      ctx.fillStyle = this.halftone;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // Fine architectural horizon line & collector vault crosshairs (low opacity, ultra-clean)
    ctx.save();
    const pad = Math.round(28 * this.dpr);
    ctx.strokeStyle = `rgba(${lr}, ${lg}, ${lb}, 0.085)`;
    ctx.lineWidth = Math.max(1, this.dpr);
    // Faint floor horizon reflection line
    const horizonY = Math.round(H * 0.78);
    const hGrad = ctx.createLinearGradient(0, horizonY, W, horizonY);
    hGrad.addColorStop(0, 'rgba(255,255,255,0)');
    hGrad.addColorStop(0.5, `rgba(${lr}, ${lg}, ${lb}, ${spread ? 0.14 : 0.08})`);
    hGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = hGrad;
    ctx.beginPath();
    ctx.moveTo(pad, horizonY);
    ctx.lineTo(W - pad, horizonY);
    ctx.stroke();

    // Subtle concentric studio targeting ring behind center pack
    if (!spread) {
      const ringR = Math.min(W, H) * (0.29 + Math.sin(t * 1.1) * 0.006 - tearProgress * 0.03);
      ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, ${(0.11 + tearProgress * 0.22).toFixed(3)})`;
      ctx.setLineDash([4 * this.dpr, 8 * this.dpr]);
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.49, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    // 4. Breathing core aura behind center stage (charges brighter while tearing!)
    const breathe = 0.9 + 0.1 * Math.sin(t * 1.6);
    const auraR = Math.min(W, H) * (spread ? 0.52 : 0.38) * breathe * (1 + tearProgress * 0.28);
    const aura = ctx.createRadialGradient(W * 0.5, H * 0.49, auraR * 0.04, W * 0.5, H * 0.49, auraR);
    const auraA = 0.22 + tearProgress * 0.34 + this.flash * 0.35;
    aura.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, ${Math.min(0.8, auraA).toFixed(3)})`);
    aura.addColorStop(0.5, `rgba(${lr}, ${lg}, ${lb}, ${(auraA * 0.32).toFixed(3)})`);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);

    // 5. Kinetic Manga Speed-Lines charging in as you tear open the foil!
    const energy = Math.max(tearProgress, this.flash * 0.9);
    if (energy > 0.02 && !reduce) {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.46);
      const outer = Math.hypot(W, H) * 0.62;
      const inner = Math.min(W, H) * (0.28 - energy * 0.07);
      for (const ray of this.rays) {
        const pulse = 0.45 + 0.55 * Math.sin(t * 7.0 * ray.speed + ray.phase);
        const a = ray.angle + Math.sin(t * 0.8 + ray.phase) * 0.02;
        ctx.fillStyle = `rgba(${lr}, ${lg}, ${lb}, ${(energy * pulse * 0.14).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a - ray.width) * outer, Math.sin(a - ray.width) * outer);
        ctx.lineTo(Math.cos(a + ray.width) * outer, Math.sin(a + ray.width) * outer);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Depth-layered drifting embers, bokeh dust & tiny star glints
    if (!reduce) {
      const speedBoost = 1 + tearProgress * 2.8;
      for (const m of this.motes) {
        m.y -= m.vy * speedBoost * dt;
        m.x += (m.vx + Math.sin(t * 0.85 + m.phase) * 0.006) * dt;
        if (m.y < -0.06) Object.assign(m, this._spawn(false));
        if (m.x < -0.06) m.x = 1.06;
        if (m.x > 1.06) m.x = -0.06;

        const tw = 0.45 + 0.55 * Math.sin(t * 2.4 + m.phase);
        const px = (m.x - nx * 0.028 * m.depth) * W;
        const py = (m.y - ny * 0.024 * m.depth) * H;
        const rad = m.r * this.dpr;
        const alpha = m.alpha * tw * (0.85 + tearProgress * 0.5);

        if (m.kind === 'spark') {
          ctx.save();
          ctx.translate(px, py);
          ctx.fillStyle = `rgba(255, 245, 224, ${Math.min(1, alpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(0, -rad * 2.2);
          ctx.lineTo(rad * 0.45, -rad * 0.45);
          ctx.lineTo(rad * 2.2, 0);
          ctx.lineTo(rad * 0.45, rad * 0.45);
          ctx.lineTo(0, rad * 2.2);
          ctx.lineTo(-rad * 0.45, rad * 0.45);
          ctx.lineTo(-rad * 2.2, 0);
          ctx.lineTo(-rad * 0.45, -rad * 0.45);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          const rgb = m.kind === 'warm' ? `${lr}, ${lg}, ${lb}` : `${ar}, ${ag}, ${ab}`;
          const g = ctx.createRadialGradient(px, py, 0, px, py, rad * 2.5);
          g.addColorStop(0, `rgba(${rgb}, ${Math.min(1, alpha).toFixed(3)})`);
          g.addColorStop(0.45, `rgba(${rgb}, ${(alpha * 0.35).toFixed(3)})`);
          g.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, rad * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 7. Explosive breakaway prism flash overlay
    if (this.flash > 0.01 && !reduce) {
      const fGrad = ctx.createRadialGradient(W * 0.5, H * 0.42, 0, W * 0.5, H * 0.42, Math.max(W, H) * 0.55);
      fGrad.addColorStop(0, `rgba(255, 248, 232, ${(this.flash * 0.42).toFixed(3)})`);
      fGrad.addColorStop(0.4, `rgba(${ar}, ${ag}, ${ab}, ${(this.flash * 0.22).toFixed(3)})`);
      fGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fGrad;
      ctx.fillRect(0, 0, W, H);
    }
  }
}
