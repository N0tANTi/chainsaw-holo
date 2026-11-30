/**
 * Chainsaw Man Pochita Foil Booster Pack Stage (V3 — Bright Editorial Studio + Chainsaw Slash Burst)
 * Upgrades:
 * - Luminous non-black editorial studio backdrops per colorway (warm ivory/blush/lavender/azure/stone)
 * - Authentic anime chibi Pochita rig (white-ringed tracking eyes, chainsaw blade, pull-cord tail)
 * - Crackling mini electric arcs & hot sparks spraying live from the tearing foil tip
 * - Razor-sharp luminous anime Cross-Slash (斩击光刃) + dual chromatic shockwave + recoil punch on breakaway
 * - High-banked 3D whip orbit with speed sparks & dramatic Hero UR/SP finale landing beat
 * - Ultra-minimal UI: zero inspect-pill text, zero bottom hint bar, clean uncluttered art!
 */
import { CSM_CARDS } from './cards-data.js';
import { getCompositeCardUrl, prewarmCards } from './card-composite.js';
import { createPochitaMarkup } from './pochita.js';
import { PackBackdrop } from './pack-backdrop.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);
const shuffle = (a) => {
  for (let i = a.length; i > 1; ) {
    const j = (Math.random() * i--) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

class Spring {
  constructor(x, response = 0.5, bounce = 0) {
    this.x = this.to = x;
    this.v = 0;
    this.set(response, bounce);
  }
  set(response, bounce = 0) {
    this.k = (2 * Math.PI / response) ** 2;
    this.c = 4 * Math.PI * (1 - bounce) / response;
    return this;
  }
  step(h) {
    this.v += (this.k * (this.to - this.x) - this.c * this.v) * h;
    this.x += this.v * h;
  }
}
const pose = (o, response, bounce) => {
  for (const k in o) o[k] = new Spring(o[k], response, bounce);
  return o;
};

// 6 Luminous Editorial Colorways (rich foil pack + airy sunlit non-black studio backdrop!)
const PACK_SKINS = [
  {
    name: 'POCHITA',
    hex: '#e24a14',
    deep: '#631606',
    accent: '#ffd45c',
    bgTop: '#fbf2e8',
    bgMid: '#f2dac6',
    bgEdge: '#dfb89d',
    bands: ['#ff2e26', '#ff6b14', '#ffc238', '#fff0a8', '#ff4f28', '#ff922b', '#ffffff'],
  },
  {
    name: 'CONTROL',
    hex: '#ad1228',
    deep: '#420510',
    accent: '#f7d58d',
    bgTop: '#faf0f2',
    bgMid: '#ecd2d8',
    bgEdge: '#d7aeb8',
    bands: ['#d91432', '#ff3d52', '#f7cf7d', '#fff4cc', '#a80c28', '#ff7075', '#ffe1a1'],
  },
  {
    name: 'BOMB',
    hex: '#5d24b0',
    deep: '#240a48',
    accent: '#ff82b2',
    bgTop: '#f3effb',
    bgMid: '#ddd4f2',
    bgEdge: '#c2b3e5',
    bands: ['#ff4f8e', '#b55cff', '#48d6ff', '#ffd6a1', '#7b38ff', '#ff85c0', '#d4f6ff'],
  },
  {
    name: 'FOX',
    hex: '#164ea3',
    deep: '#071d45',
    accent: '#8cdbff',
    bgTop: '#edf4fb',
    bgMid: '#d2e4f4',
    bgEdge: '#b1cde6',
    bands: ['#2b92ff', '#7ce0ff', '#ffba61', '#eef9ff', '#2466e6', '#5ec8ff', '#ffe6b3'],
  },
  {
    name: 'WAR',
    hex: '#242938',
    deep: '#0f121b',
    accent: '#ff9c2b',
    bgTop: '#f5f2eb',
    bgMid: '#e4ded2',
    bgEdge: '#ccc3b2',
    bands: ['#ff881a', '#ffca4f', '#e1e7f0', '#ff4a38', '#f5ab36', '#ffffff', '#ff6e26'],
  },
  {
    name: 'BLOOD',
    hex: '#c71842',
    deep: '#4a061b',
    accent: '#ffe294',
    bgTop: '#fbf1ee',
    bgMid: '#f0d7d0',
    bgEdge: '#dfb5ac',
    bands: ['#ff1e4d', '#ff5e7e', '#ffda78', '#fff5d6', '#cc103b', '#ff8792', '#ffebb0'],
  },
];

const FINISH_CLASS = ['finish-mosaic', 'finish-silk', 'finish-laser', 'finish-brushed'];
const RARITY_RANK = { SP: 4, UR: 3, SSR: 2, SR: 1 };

function dealPackCards() {
  const topHits = shuffle(CSM_CARDS.filter((c) => c.rarity === 'UR' || c.rarity === 'SP'));
  const others = shuffle(CSM_CARDS.filter((c) => c.rarity !== 'UR' && c.rarity !== 'SP'));
  const chosen = [topHits[0]];
  const restPool = shuffle([...topHits.slice(1), ...others]);
  while (chosen.length < 5 && restPool.length) chosen.push(restPool.pop());
  return shuffle(chosen);
}

export function createPackStage(root, { audio, onInspectCard, onCardsPulled, getCollectedSet }) {
  const $ = (s) => root.querySelector(s);
  const stageEl = root;
  const bgCanvas = $('#pack-bg');
  const scene = $('#scene');
  const pack = $('#pack');
  const flap = $('#flap');
  const hit = $('#hit');
  const cordLayer = $('#cord-layer');
  const cordShadow = $('#cord-shadow');
  const cordLine = $('#cord-line');
  const cordHi = $('#cord-hi');
  const cordRing = $('#cord-ring');
  const tailHit = $('#tail-hit');
  const ground = $('#ground');
  const again = $('#again');
  const live = $('#live');
  const rays = $('#rays');
  const flow = $('#flow');
  const fx = $('#fx');
  const fxc = fx.getContext('2d');

  const backdrop = new PackBackdrop(bgCanvas);
  const body = [...pack.querySelectorAll(':scope > .skin')];
  const bodyLip = pack.querySelector('.lips .lip');
  const edition = pack.querySelector('.series');

  pack.querySelector('.orb').insertAdjacentHTML('afterbegin', createPochitaMarkup());
  const eyes = [...pack.querySelectorAll('.eye')];
  const pupils = [...pack.querySelectorAll('.pupil')];

  const blink = (list, times = 1) => {
    for (const e of list) {
      e.animate([{ scale: '1 1' }, { scale: '1 .08' }, { scale: '1 1' }], {
        duration: 165,
        iterations: times,
        easing: 'cubic-bezier(.77,0,.175,1)',
      });
    }
  };

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const handheld = matchMedia('(pointer: coarse)').matches;

  prewarmCards(CSM_CARDS);

  const svgBg = (s) =>
    `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'>${s}</svg>")`;

  function buildFoilLight(st) {
    const f = (n) => n.toFixed(2);
    let lit = '';
    let dark = 'M0 93.2V91.6';
    for (let x = 0; x < 100; ) {
      const w = rand(0.5, 2.6);
      lit += `<rect x='${f(x)}' y='6.8' width='${f(w)}' height='${f(rand(3.2, 8.8))}' fill='url(%23g)' fill-opacity='${f(rand(0.10, 0.45))}'/>`;
      x += w + rand(0, 1.35);
    }
    for (let x = 0; x < 100; ) {
      const w = rand(2.5, 7);
      const peak = x + w * rand(0.35, 0.65);
      x = Math.min(100, x + w);
      dark += `Q${f(peak)} ${f(rand(86.4, 90))} ${f(x)} ${f(rand(91.1, 91.7))}`;
    }
    st.setProperty(
      '--shine',
      svgBg(
        `<linearGradient id='g' x2='0' y2='1'><stop stop-color='%23fff' stop-opacity='.76'/><stop offset='1' stop-color='%23fff' stop-opacity='0'/></linearGradient><filter id='b'><feGaussianBlur stdDeviation='.28 .5'/></filter><g filter='url(%23b)'>${lit}</g>`
      )
    );
    st.setProperty(
      '--shade',
      svgBg(`<filter id='b'><feGaussianBlur stdDeviation='.35 .24'/></filter><path d='${dark}V93.2Z' fill-opacity='.18' filter='url(%23b)'/>`)
    );
  }

  const TEAR = 10.5;
  const N = 96;
  const K = handheld ? 8 : 12;
  const Y_MIN = 8;
  const Y_MAX = 19.5;
  const P = pose({ x: 0, y: 0, rx: 0, ry: 0, rz: 0 }, 0.7, 0.28);
  const eye = pose({ x: 0, y: 0 }, 0.18, 0.3);
  const tear = { p: new Spring(0, 0.1), th: new Spring(0, 0.28, 0.35), ph: new Spring(0, 0.3, 0.2), dir: 1, last: 0, vx: 0 };
  const squeeze = new Spring(0, 0.3, 0.45);
  const glow = new Spring(0, 0.5);
  const punch = new Spring(0, 0.20, 0.38);
  const CORD_ANCHOR = { x: 196, y: 184 };
  const CORD_REST = { x: 232, y: 149 };
  const cord = {
    x: new Spring(0, 0.22, 0.16),
    y: new Spring(0, 0.22, 0.16),
    pulling: false,
    id: null,
    x0: 0,
    y0: 0,
    moved: false,
    wasDrag: false,
    tension: 0,
    lastClick: 0,
    auto: null,
  };
  let sawRip = null;

  let anchor = { y: 0, rz: 0, rx: 0, ry: 0, sq: 0 };
  const pointer = { x: innerWidth / 2, y: innerHeight / 2, in: false, touch: false, tap: false };
  let active = true;
  let state = 'enter';
  let settle = null;
  let jag = [];
  let fall = null;
  let fly = null;
  let drag = null;
  let wasDrag = false;
  let viaKey = false;
  let cards = [];
  let bits = [];
  let sparks = [];
  let rings = [];
  let slashes = [];   // Anime chainsaw diagonal cross-slash blades on breakaway!
  let bolts = [];     // Crackling electric micro-arcs while tearing!
  let spreadAt = 0;
  let shakeMag = 0;
  let calm = false;
  let t = 0;
  let last = performance.now();
  let openedAt = 0;
  let blinkAt = 2.5;
  let nudgeAt = 4.6;
  let PW = 290;
  let PH = 420;
  let skin = PACK_SKINS[0];
  let fxUsed = false;

  const BIT = [
    new Path2D(),
    new Path2D(),
    new Path2D('M0-7.5 1.6-1.6 7.5 0 1.6 1.6 0 7.5-1.6 1.6-7.5 0-1.6-1.6Z'),
  ];
  BIT[0].arc(0, 0, 4.0, 0, 7);
  BIT[1].roundRect(-2.6, -6.5, 5.2, 13, 1.8);

  const measure = () => {
    PW = pack.offsetWidth || 290;
    PH = pack.offsetHeight || 420;
    const d = Math.min(handheld ? 1.5 : 2, devicePixelRatio || 1);
    fx.width = Math.max(1, Math.round(innerWidth * d));
    fx.height = Math.max(1, Math.round(innerHeight * d));
    backdrop.resize(innerWidth, innerHeight, handheld);
  };

  // Rounded bulging foil sides
  const poly = (a) => `polygon(${a.map(([x, y]) => `${(+x).toFixed(2)}% ${(+y).toFixed(2)}%`).join(',')})`;
  const mirror = (a) => a.map(([x, y]) => [100 - x, y]);
  const rims = [];
  for (const s of [-1, 1]) {
    for (const deg of [80, 60, 40, 20, 0, -20, -40, -60, -80]) {
      const a = (deg * Math.PI) / 180;
      const back = (1 - Math.sin(a)) / 2;
      const o = 4;
      const b = 5 * Math.cos(a);
      const el = document.createElement('i');
      const edge = Array.from({ length: 13 }, (_, i) => [
        ((o + b * Math.sin((Math.PI * i) / 12) ** 0.8) / (o + b)) * 100,
        (i / 12) * 100,
      ]);
      const shape = [[0, 0], ...edge, [0, 100]];
      const tone = s > 0 ? `#000 ${(16 + back * 44).toFixed(0)}%` : `#fff ${(48 * (1 - back)).toFixed(0)}%`;
      el.className = 'rim';
      el.style.cssText =
        `${s > 0 ? 'left' : 'right'}:calc(50% + var(--pw)*.476 - ${o}px);width:${(o + b).toFixed(2)}px;` +
        `top:${(11.5 + back * 13).toFixed(2)}%;bottom:${(11.5 + back * 13).toFixed(2)}%;` +
        `transform:translateZ(calc(var(--d)*${(Math.sin(a) / 2).toFixed(3)}));` +
        `clip-path:${poly(s > 0 ? shape : mirror(shape))};background:color-mix(in srgb,var(--pack),${tone})`;
      pack.insertBefore(el, flap);
      rims.push({ el, s, top: 11.5 + back * 13 });
    }
  }

  // 12-slice curling metallic tear strip (ultra-clean minimal arrow cue)
  const plies = Array.from({ length: K }, () => {
    const el = document.createElement('div');
    el.className = 'ply';
    el.hidden = true;
    el.innerHTML =
      '<div class="skin front"><span class="tear-strip-bar"><i class="notch l"></i><span class="tag">⟶</span><i class="notch r"></i></span><i class="lip"></i><i class="tone"></i></div><div class="skin foil"><i class="tone"></i></div>';
    flap.append(el);
    const [front, foil] = el.children;
    return {
      el,
      front,
      foil,
      lip: front.querySelector('.lip'),
      shade: front.querySelector('.tone'),
      under: foil.querySelector('.tone'),
      done: false,
    };
  });

  // Tear line geometry
  const place = (q, bend) => {
    q[5] = bend;
    q[1] = clamp(q[2] + bend, Y_MIN, Y_MAX) + q[3];
  };
  function makePath() {
    tear.roll = rand(0.65, 1.4);
    const slope = rand(-7.5, 7.5);
    const bow = rand(-3, 3);
    const freq = rand(1.5, 3.5);
    const ph = rand(0, 6.28);
    const wob = rand(0.3, 1.1);
    const y0 = rand(10.5, 14);
    let walk = 0;
    jag = Array.from({ length: N + 1 }, (_, i) => {
      const x = (i / N) * 100;
      const s = x / 50 - 1;
      walk = clamp(walk + rand(-0.25, 0.25) + (Math.random() < 0.05 ? rand(-1.5, 1.5) : 0), -2.2, 2.2);
      const q = [
        i && i < N ? x + rand(-0.3, 0.3) : x,
        0,
        y0 + slope * s + bow * (1 - s * s) + wob * Math.sin(s * freq * Math.PI + ph) + walk,
        rand(-0.42, 0.42) + (Math.random() < 0.14 ? rand(-1.2, 1.2) : 0),
        Math.random() < 0.12 ? rand(1.2, 2.1) : rand(0.35, 1.1),
        0,
      ];
      place(q, 0);
      return q;
    });
  }
  function steer(k) {
    const d = tear.dir;
    const i0 = clamp(Math.round((d > 0 ? tear.p.x : 1 - tear.p.x) * N), 0, N);
    for (let i = i0 + d; i >= 0 && i <= N; i += d) {
      place(jag[i], jag[i0][5] + (k * Math.abs(i - i0) * 100) / N);
    }
  }
  const yAt = (x) => {
    const f = (clamp(x, 0, 100) / 100) * N;
    const i = Math.min(N - 1, f | 0);
    return jag[i][1] + (jag[i + 1][1] - jag[i][1]) * (f - i);
  };
  const band = (a, sign) => [...a, ...a.slice().reverse().map((q) => [q[0], q[1] + sign * q[4]])];

  function clips(p) {
    const d = tear.dir;
    const xt = d > 0 ? p * 100 : 100 - p * 100;
    const yt = yAt(xt);
    const tip = [xt, yt, 0, 0, 0];
    const torn = jag.filter(([x]) => (d > 0 ? x < xt : x > xt));
    const rest =
      d > 0
        ? [[xt, 0], [100, 0], [100, 100], [0, 100], ...torn, [xt, yt]]
        : [[0, 0], [xt, 0], [xt, yt], ...torn, [100, 100], [0, 100]];
    body[0].style.clipPath = poly(rest);
    body[1].style.clipPath = poly(mirror(rest));
    bodyLip.style.clipPath = poly(band(d > 0 ? [...torn, tip] : [tip, ...torn], 1));
    for (const r of rims) {
      const side = r.s > 0 ? 100 : 0;
      if (d > 0 ? side <= xt : side >= xt) {
        r.el.style.top = Math.max(r.top, yAt(side) + 1.4).toFixed(2) + '%';
      }
    }
    flap.style.transformOrigin = `${xt}% ${yt}%`;
    const w = 100 / K;
    const lap = 0.25;
    plies.forEach((s, k) => {
      const lo = d > 0 ? k * w : Math.max(k * w, xt);
      const hi = d > 0 ? Math.min((k + 1) * w, xt) : (k + 1) * w;
      if (hi <= lo) {
        s.el.hidden = true;
        return;
      }
      s.el.hidden = false;
      if (s.done) return;
      const L = d < 0 && lo === xt ? lo : Math.max(0, lo - lap);
      const R = d > 0 && hi === xt ? hi : Math.min(100, hi + lap);
      const span = [[L, yAt(L), 0, 0, 0.8], ...jag.filter((q) => q[0] > L && q[0] < R), [R, yAt(R), 0, 0, 0.8]];
      const piece = [[L, 0], [R, 0], ...span.slice().reverse()];
      s.front.style.clipPath = poly(piece);
      s.foil.style.clipPath = poly(mirror(piece));
      s.lip.style.clipPath = poly(band(span, -1));
      s.done = d > 0 ? hi < xt || xt >= 100 : lo > xt || xt <= 0;
    });

    const k0 = clamp(Math.floor((d > 0 ? xt - 1e-6 : xt) / w), 0, K - 1);
    const bend = (2.6 + 2.6 * p) * tear.roll;
    const jit = Math.min(1, Math.abs(tear.p.v) * 0.4) * 1.6;
    let m = '';
    let sum = 0;
    for (let n = 0, k = k0; k >= 0 && k < K; n++, k -= d) {
      const x = (((n ? (d > 0 ? k + 1 : k) * w : xt) / 100) * PW).toFixed(2);
      const a = d * (bend * (0.4 + 0.3 * n) + Math.sin(t * 16 + n * 0.9) * jit);
      const s = plies[k];
      sum += a;
      m += `translateX(${x}px) rotateY(${a.toFixed(2)}deg) rotateZ(${((d * 0.9 * n) / 4).toFixed(2)}deg) translateX(-${x}px) `;
      s.el.style.transform = m;
      s.shade.style.opacity = Math.min(0.5, Math.abs(sum) / 200).toFixed(2);
      s.under.style.opacity = Math.max(0, 0.34 - Math.abs(sum) / 420).toFixed(2);
    }
  }

  // Pack-matched SVG energy ribbon stream
  const NR = 35;
  const CY = 107.5;
  const STEP = handheld ? 3.5 : 2.5;
  const SPAN = 1500;
  const TIP = 36;
  const tint = (hex, k) =>
    '#' +
    [1, 3, 5]
      .map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0'))
      .join('');
  const ribbonPath = (a, b) => `M${a.join('L')}L${b.slice().reverse().join('L')}Z`;
  let lines = [];
  let ribbons = [];
  let motes = [];
  let bandEls = [];
  let edgeEls = [];
  let stops = [];
  let reach = 0;
  let drained = false;
  let Y0 = 62.5;
  let R0 = 45;

  function fitFlow() {
    const u = PW / 100;
    const room = 2.5 + (innerHeight / 2 - PH * (0.5 - TEAR / 100)) / u;
    const w = Math.min(innerWidth / 2 / u, room * 1.2 + 60) + 20;
    reach = reduce ? 45 + room * 0.6 : (45 + room) * Math.hypot(47 / 45, 1) + TIP + 20;
    for (const b of ribbons) b.L = reach - b.r;
    const box = { x: 50 - w, y: 32.5 - room, width: 2 * w, height: room + 60 };
    for (const el of rays.querySelectorAll('#fade,#fade rect,#bloom')) {
      for (const k in box) el.setAttribute(k, box[k].toFixed(1));
    }
  }

  function sproutFlow() {
    const palette = skin.bands;
    const k0 = (rand(0, palette.length) | 0);
    const u = PW / 100;
    Y0 = 62.5 + (((Y_MAX - TEAR) / 100) * PH) / u;
    R0 = CY - Y0;
    lines = Array.from({ length: NR + 1 }, (_, j) => {
      const ox = 3 + (94 * j) / NR;
      const x = 50 + ((ox - 50) * R0) / 45;
      const a = Math.atan2(x - 50, R0) + rand(-0.012, 0.012);
      return { ox, x, ux: Math.sin(a), uy: -Math.cos(a), ph: j * 0.35 + rand(-0.1, 0.1), r: Math.hypot(x - 50, R0) };
    });
    ribbons = Array.from({ length: NR }, (_, j) => {
      const r = (lines[j].r + lines[j + 1].r) / 2;
      return {
        mx: (lines[j].ox + lines[j + 1].ox) / 2,
        gx: (lines[j].x + lines[j + 1].x) / 2,
        r,
        L: 0,
        c: palette[(j + k0) % palette.length],
        on: false,
        len: 0,
        g: new Spring(0, 0.4, reduce ? 0 : 0.3),
      };
    });
    rays.innerHTML = `<defs><radialGradient id="mote"><stop offset=".2" stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      ${ribbons
        .map((b, j) => {
          const ux = (lines[j].ux + lines[j + 1].ux) / 2;
          const uy = (lines[j].uy + lines[j + 1].uy) / 2;
          const hot = 28 + Y0 - 62.5;
          return `<linearGradient id="b${j}" gradientUnits="userSpaceOnUse" x1="${b.gx.toFixed(2)}" y1="${Y0}" x2="${(b.gx + ux * hot).toFixed(2)}" y2="${(Y0 + uy * hot).toFixed(2)}"><stop stop-color="${tint(b.c, 0.78)}"/><stop offset="1" stop-color="${b.c}"/></linearGradient>`;
        })
        .join('')}
      <radialGradient id="fade-g" gradientUnits="userSpaceOnUse" cx="50" cy="${Y0 + R0}" r="${SPAN}"><stop stop-color="#fff" stop-opacity="0"/><stop stop-color="#fff"/><stop stop-color="#fff"/><stop stop-color="#fff" stop-opacity="0"/></radialGradient>
      <mask id="fade" maskUnits="userSpaceOnUse"><rect fill="url(#fade-g)"/></mask>
      <filter id="bloom" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="2.6"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      <g${handheld ? '' : ' filter="url(#bloom)"'}><g${handheld ? '' : ' mask="url(#fade)"'}>${ribbons.map((_, j) => `<path class="band" fill="url(#b${j})"/>`).join('')}
      ${handheld ? '' : `<g fill="none" stroke="#fff" stroke-opacity=".65" stroke-width=".36">${'<path class="edge"/>'.repeat(NR + 1)}</g>`}${'<circle class="mote" fill="url(#mote)"/>'.repeat(14)}</g></g>`;
    bandEls = [...rays.querySelectorAll('.band')];
    edgeEls = [...rays.querySelectorAll('.edge')];
    stops = [...rays.querySelectorAll('#fade-g stop')];
    motes = [...rays.querySelectorAll('.mote')].map((el) => ({
      el,
      j: -1,
      u: Math.random(),
      v: rand(0.2, 0.8),
      sp: rand(0.32, 0.56),
      r: rand(1.6, 3.2),
    }));
    fitFlow();
  }

  function pourFlow(dt) {
    const ft = reduce ? 0 : t;
    const xt = tear.dir > 0 ? tear.p.x * 100 : 100 - tear.p.x * 100;
    const sway = Math.sin(ft * 0.9) * 1.5;
    const go = !reduce && (state === 'open' || state === 'spread');
    const s = t - openedAt;
    const u = PW / 100;
    const a = (anchor.rz * Math.PI) / 180;
    const roof = 60 + ((-innerHeight / 2 - anchor.y) / Math.cos(a) + PH * (0.5 - TEAR / 100)) / u;
    const soft = TIP;
    const full = ((Y0 + R0 - roof) * ribbons[0].r) / R0 + soft + 20;
    const far = go ? reach + (full - reach) * (1 - (1 - Math.min(1, s / 0.5)) ** 2) : reach;
    const tail = R0 - 5 + (go ? (full + 21 - R0) * clamp((s - 0.35) / 0.55, 0, 1) ** 2 : 0);
    const carry = go ? (45 * s * s) / (s + 0.25) : 0;

    for (const b of ribbons) {
      if (state === 'idle' && tear.p.x > 0 && (tear.dir > 0 ? b.mx < xt : b.mx > xt)) b.on = true;
      b.g.to = b.on ? 1 : 0;
      b.len = b.L * Math.max(0, b.g.x) + far - reach;
    }
    if (!handheld) {
      [tail - 16, tail, far - soft, far].forEach((o, i) =>
        stops[i].setAttribute('offset', clamp(Math.min(o, far) / SPAN, 0, 1).toFixed(4))
      );
    }
    const at = (j, d) => {
      const e = lines[j];
      const k = Math.min(1, d / 90);
      const w = (0.4 + 2 * k) * Math.sin((((d - carry) / 22 - ft * 1.4) * 2 * Math.PI) + e.ph) + sway * k;
      return [e.x + e.ux * d - e.uy * w, Y0 + e.uy * d + e.ux * w];
    };
    const lead = handheld ? 0 : 20;
    const side = innerWidth / 2 / u + 14;
    const fix = (v) => Math.round(v * 20) / 20;
    const edges = lines.map((e, j) => {
      const stop = Math.min((Y0 - roof) / -e.uy, (side - Math.abs(e.x - 50)) / Math.abs(e.ux)) + 24;
      const len = Math.min(Math.max(ribbons[j - 1]?.len || 0, ribbons[j]?.len || 0), stop);
      const i0 = Math.max(0, Math.floor((tail - lead - e.r) / STEP));
      const pts = [];
      if (len > i0 * STEP) {
        for (let i = i0; ; i++) {
          const d = Math.min(i * STEP, len);
          const [x, y] = at(j, d);
          pts.push(`${fix(x)} ${fix(y)}`);
          if (d >= len) break;
        }
      }
      return { i0, pts };
    });
    const upto = (e, len) => e.pts.slice(0, Math.max(0, Math.ceil(len / STEP) - e.i0 + 1));
    ribbons.forEach((b, j) => {
      const A = upto(edges[j], b.len);
      const B = upto(edges[j + 1], b.len);
      bandEls[j].setAttribute('d', A.length > 1 && B.length > 1 ? ribbonPath(A, B) : '');
    });
    edgeEls.forEach((el, j) => el.setAttribute('d', edges[j].pts.length > 1 ? `M${edges[j].pts.join('L')}` : ''));
    drained = go && s > 0.9;

    const out = ribbons.flatMap((b, j) => (b.on ? [j] : []));
    for (const m of motes) {
      if (!reduce) m.u += dt * m.sp;
      if (m.u > 1 || !ribbons[m.j]?.on) {
        if (m.u > 1) m.u -= 1;
        if (!out.length) {
          m.el.setAttribute('opacity', 0);
          continue;
        }
        m.j = out[(rand(0, out.length) | 0)];
      }
      const len = ribbons[m.j].len;
      const d0 = Math.max(0, tail - lines[m.j].r);
      const d = d0 + m.u * (len - d0);
      const [x1, y1] = at(m.j, d);
      const [x2, y2] = at(m.j + 1, d);
      m.el.setAttribute('cx', (x1 + (x2 - x1) * m.v).toFixed(2));
      m.el.setAttribute('cy', (y1 + (y2 - y1) * m.v).toFixed(2));
      m.el.setAttribute('r', (m.r * (0.6 + m.u * 0.7)).toFixed(2));
      m.el.setAttribute('opacity', (Math.sin(Math.PI * m.u) * Math.min(1, len / 20)).toFixed(2));
    }
  }

  // Confetti + Live Tear Sparks + Electric Arcs + Chainsaw Cross-Slash Blades
  function loadConfetti() {
    const palette = [...skin.bands, '#ffffff'];
    for (let i = 0; i < (handheld ? 110 : 200); i++) {
      bits.push({ kind: i % 3, fill: palette[i % palette.length] });
    }
  }
  function burstConfetti() {
    bits.forEach((b, i) => {
      if (b.age !== undefined) return;
      const lx = rand(6, 94);
      const vt = 260 + 420 * Math.random() ** 1.5;
      Object.assign(b, {
        inside: true,
        lx,
        ly: yAt(lx) + rand(1, 16),
        lz: rand(4.6, 7),
        up: rand(950, 2700),
        a: ((lx - 50) / 50 + rand(-0.5, 0.5)) * clamp(innerWidth / 1000, 0.5, 1),
        sp: rand(520, 2750),
        r: rand(0, 360),
        spin: rand(-720, 720),
        c: 2600 / vt / vt,
        slip: rand(900, 2600),
        glide: Math.sign(lx - 50) * rand(-200, 900),
        sc: rand(0.85, 1.85),
        ph: rand(0, 6.28),
        age: i < 55 ? 0 : -rand(0, 0.2),
      });
      b.x = b.y = b.z = 0;
    });
  }

  function onStage(lx, ly, lz) {
    const R = Math.PI / 180;
    const cx = Math.cos(P.rx.x * R);
    const sx = Math.sin(P.rx.x * R);
    const cy = Math.cos(P.ry.x * R);
    const sy = Math.sin(P.ry.x * R);
    const cz = Math.cos(P.rz.x * R);
    const sz = Math.sin(P.rz.x * R);
    const x0 = ((lx - 50) / 100) * PW;
    const y0 = ((ly - 50) / 100) * PH;
    const x1 = x0 * cz - y0 * sz;
    const y1 = x0 * sz + y0 * cz;
    const x2 = x1 * cy + lz * sy;
    const z2 = -x1 * sy + lz * cy;
    return [x2 + P.x.x, y1 * cx - z2 * sx + P.y.x + (fall ? fall.y : 0), y1 * sx + z2 * cx];
  }

  function toScreen(lx, ly, lz) {
    const [sx, sy, sz] = onStage(lx, ly, lz);
    const p = 1400 / (1400 - sz);
    return [innerWidth / 2 + sx * p, innerHeight * 0.4 + (innerHeight * 0.1 + sy) * p];
  }

  function emitTearSparks(xt, yt, count = 4) {
    if (reduce) return;
    const [screenX, screenY] = toScreen(xt, yt, 9);
    for (let i = 0; i < count; i++) {
      const ang = rand(-Math.PI * 0.94, -Math.PI * 0.06) + tear.dir * 0.25;
      const spd = rand(210, 620);
      sparks.push({
        x: screenX + rand(-4, 4),
        y: screenY + rand(-4, 4),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 70,
        life: 0,
        maxLife: rand(0.24, 0.54),
        len: rand(10, 24),
        col: i % 2 === 0 ? '#ffffff' : skin.hex,
        star: Math.random() < 0.28,
      });
    }
    // Crackling mini lightning arc jumping from the tearing tip!
    if (Math.random() < 0.55) {
      const pts = [[screenX, screenY]];
      let bx = screenX;
      let by = screenY;
      const dirA = rand(-Math.PI * 0.85, -Math.PI * 0.15);
      for (let s = 1; s <= 4; s++) {
        bx += Math.cos(dirA) * rand(12, 22) + rand(-10, 10);
        by += Math.sin(dirA) * rand(12, 22) + rand(-10, 10);
        pts.push([bx, by]);
      }
      bolts.push({ pts, life: 0, maxLife: 0.12, col: skin.accent });
    }
  }

  function emitBladeSparks(intensity = 0.7, count = 4) {
    if (reduce) return;
    // Pochita's forehead chainsaw blade tip in pack % coordinates
    const [bx, by] = toScreen(46, 36, 12);
    for (let i = 0; i < count; i++) {
      const ang = rand(-Math.PI * 0.92, -Math.PI * 0.14);
      const spd = rand(180, 560) * (0.65 + intensity * 0.65);
      sparks.push({
        x: bx + rand(-6, 6),
        y: by + rand(-6, 6),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        life: 0,
        maxLife: rand(0.22, 0.52),
        len: rand(10, 26),
        col: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffcf54' : '#ff5a1f',
        star: Math.random() < 0.34,
      });
    }
    if (intensity > 0.55 && Math.random() < 0.65) {
      const pts = [[bx, by]];
      let px = bx;
      let py = by;
      const dirA = rand(-Math.PI * 0.85, -Math.PI * 0.15);
      for (let s = 1; s <= 4; s++) {
        px += Math.cos(dirA) * rand(12, 24) + rand(-10, 10);
        py += Math.sin(dirA) * rand(12, 24) + rand(-10, 10);
        pts.push([px, py]);
      }
      bolts.push({ pts, life: 0, maxLife: 0.13, col: '#ff9c38' });
    }
  }

  function updateCordVisual() {
    if (!cordLine || !cordRing) return;
    const resting = !cord.pulling && !cord.auto && Math.abs(cord.x.x) < 0.6 && Math.abs(cord.y.x) < 0.6;
    const idleWag = resting && state === 'idle' && !reduce ? Math.sin(t * 2.7) * 2.4 : 0;
    const hx = CORD_REST.x + cord.x.x + idleWag * 0.45;
    const hy = CORD_REST.y + cord.y.x + idleWag * 0.85;
    const pullDist = Math.hypot(cord.x.x, cord.y.x);
    const stretch = clamp(pullDist / 92, 0, 1);

    // Smoothly straighten curved puppy tail into a taut starter cord as tension rises
    const midX = (CORD_ANCHOR.x + hx) * 0.5;
    const midY = (CORD_ANCHOR.y + hy) * 0.5;
    const restCtrlX = 220;
    const restCtrlY = 176;
    const sag = (1 - stretch) * 1;
    const cx = restCtrlX * sag + midX * (1 - sag);
    const cy = restCtrlY * sag + (midY + 6 * (1 - stretch)) * (1 - sag);
    const dPath = `M${CORD_ANCHOR.x} ${CORD_ANCHOR.y} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${hx.toFixed(1)} ${hy.toFixed(1)}`;
    const dShadow = `M${CORD_ANCHOR.x + 1} ${CORD_ANCHOR.y + 3} Q${(cx + 2).toFixed(1)} ${(cy + 4).toFixed(1)} ${(hx + 2).toFixed(1)} ${(hy + 4).toFixed(1)}`;
    cordLine.setAttribute('d', dPath);
    cordHi.setAttribute('d', dPath);
    cordShadow.setAttribute('d', dShadow);

    // Orient triangular pull-ring naturally along cord direction
    const rawAng = (Math.atan2(hy - CORD_ANCHOR.y, hx - CORD_ANCHOR.x) * 180) / Math.PI + 90;
    let deltaAng = rawAng;
    while (deltaAng > 180) deltaAng -= 360;
    while (deltaAng < -180) deltaAng += 360;
    const ringAng = deltaAng * clamp(stretch * 1.45, 0, 1) + idleWag * 2.2;
    const ringScale = 1 + stretch * 0.14;
    cordRing.setAttribute('transform', `translate(${hx.toFixed(1)},${hy.toFixed(1)}) rotate(${ringAng.toFixed(1)}) scale(${ringScale.toFixed(3)})`);
    pack.style.setProperty('--rev', clamp(cord.tension, 0, 1).toFixed(3));
  }

  function triggerChainsawRip() {
    if (sawRip || state !== 'idle') return;
    cord.pulling = false;
    cord.id = null;
    cord.auto = null;
    cord.tension = 1;
    cord.x.to = 0;
    cord.y.to = 0;
    hit.disabled = true;
    if (tailHit) tailHit.disabled = true;
    pack.classList.remove('tail-pulling', 'tug');
    pack.classList.add('saw-revving', 'held', 'hurt');

    audio.sfx?.chainsawRev();
    if (!reduce) {
      backdrop.triggerBurstFlash(0.68);
      punch.v += 2.2;
      shakeMag = 7.5;
      const [bx, by] = toScreen(46, 36, 12);
      spawnBurstRing(bx, by, '#ff6a1f', 175, 16);
      emitBladeSparks(1.25, 16);
    }

    tear.dir = 1;
    startTear();
    if (reduce) {
      finishTear(0.3);
      return;
    }
    sawRip = { elapsed: 0, p: 0, spin: 0, cutStart: 0.13, cutDur: 0.41 };
  }

  // Razor-sharp anime Chainsaw Cross-Slash finisher across the torn opening!
  function spawnCrossSlash(cx, cy, color, accent = skin.accent) {
    if (reduce) return;
    slashes.push({ x: cx, y: cy, angle: -0.34, len: Math.min(innerWidth * 0.68, 760), width: 22, life: 0, maxLife: 0.42, col: color });
    slashes.push({ x: cx, y: cy, angle: 0.24, len: Math.min(innerWidth * 0.52, 580), width: 15, life: -0.04, maxLife: 0.36, col: accent });
  }

  function spawnBurstRing(screenX, screenY, color, maxR = 260, sparkCount = 18) {
    if (reduce) return;
    rings.push({ x: screenX, y: screenY, r: 16, maxR, life: 0, maxLife: 0.58, col: color });
    rings.push({ x: screenX, y: screenY, r: 6, maxR: maxR * 0.7, life: 0, maxLife: 0.42, col: '#ffffff' });
    for (let i = 0; i < sparkCount; i++) {
      const ang = (i / sparkCount) * Math.PI * 2 + rand(-0.18, 0.18);
      const spd = rand(260, 780);
      sparks.push({
        x: screenX,
        y: screenY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: rand(0.32, 0.72),
        len: rand(14, 34),
        col: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? color : '#ffcf54',
        star: i % 3 === 0,
      });
    }
  }

  // High-Energy 3D Whip Orbit + Hero Finale Reveal
  const ORBIT = 1.18;
  const ease = (a, b, x) => {
    const k = clamp((x - a) / (b - a), 0, 1);
    return k * k * (3 - 2 * k);
  };

  function fan(c) {
    const n = cards.length;
    const m = c.slot - (n - 1) / 2;
    const cw = c.el.offsetWidth || PW * 0.86;
    const vw = innerWidth;
    if (innerHeight > vw * 1.15) {
      const w = Math.min((vw - 34) / 2, (innerHeight - 170) / 2.72 / 1.4, cw);
      const [X, Y, rz] = [[-1, -1, -4], [1, -1, 4], [0, 0, 0], [-1, 1, 3], [1, 1, -3]][c.slot];
      return { x: X * (w / 2 + 6), y: -10 + Y * w * 1.4 * 0.86, z: X || Y ? 0 : 40, rz, s: w / cw };
    }
    const s = clamp((vw - 56) / (cw * (1 + (n - 1) * 1.09)), 0.62, 1.04);
    const w = cw * s;
    const side = Math.min(w * 1.09, (vw - 44 - w) / (n - 1));
    const tight = side < w;
    const ends = (n - 1) / 2;
    const lean = (ends * 7 * Math.PI) / 180;
    const near = 1400 / (1400 - ends * 40);
    const gap = tight
      ? Math.max(6, Math.min(side, (vw / 2 - 10 - (w / 2 * Math.cos(lean) + w * 0.7 * Math.sin(lean)) * near) / (ends * near)))
      : side;
    return {
      x: m * gap,
      y: -innerHeight * 0.02 + m * m * (tight ? 9 : 5) * s,
      z: tight ? m * 40 : 0,
      rz: m * (tight ? 7 : 2),
      s,
    };
  }

  function unwind() {
    spreadAt = t;
    scene.classList.add('flat');
    audio.sfx?.swirl(ORBIT + 0.18);

    // Find the rarest hero card in this pack so it gets the dramatic final landing beat!
    let heroCard = cards[0];
    for (const c of cards) {
      if ((RARITY_RANK[c.d.rarity] || 0) > (RARITY_RANK[heroCard.d.rarity] || 0)) heroCard = c;
    }

    for (const c of cards) {
      const p = c.p;
      const f = (c.f = fan(c));
      const isHero = c === heroCard;
      const dur = isHero ? ORBIT + 0.22 : ORBIT;
      Object.assign(c, {
        phase: 'orbit',
        isHero,
        dur,
        from: t + c.i * 0.036,
        x0: p.x.x,
        y0: p.y.x,
        vy: p.y.v,
        rz0: p.rz.x,
        even: (-c.slot * 2 * Math.PI) / cards.length,
        end: Math.PI / 2 - (c.slot - (cards.length - 1) / 2) * 0.55,
      });
      c.landAt = c.from + dur;
      p.s.to = f.s;
      for (const k in p) if (k !== 's') p[k].k = p[k].c = p[k].v = 0;
    }
  }

  function orbit(c) {
    const p = c.p;
    const f = c.f;
    const u = clamp((t - c.from) / c.dur, 0, 1);
    const turn = 1 - (1 - u) ** 2.3;
    const out = ease(0.54, 1, u);
    const ring = Math.sin((Math.min(1, u / 0.38) * Math.PI) / 2) * (1 - out);
    const a = c.end + (1 - turn) * (c.even - c.end + Math.PI * 2.85);
    const sin = Math.sin(a);
    const cos = Math.cos(a);
    const W = Math.min(innerWidth * 0.38, 490);
    const mid = c.y0 + (c.vy / 9) * (1 - Math.exp(-9 * Math.max(0, t - c.from)));
    const cy = mid + (-innerHeight * 0.02 - mid) * ease(0, 0.38, u);

    p.x.x = c.x0 * (1 - out) + f.x * out + cos * W * ring;
    p.y.x = cy * (1 - out) + f.y * out + sin * W * 0.24 * ring;
    p.z.x = f.z * out + sin * 360 * ring + (c.isHero ? Math.sin(u * Math.PI) * 90 : 0);
    p.rz.x = c.rz0 * (1 - out) + f.rz * out - cos * 14 * ring;
    p.ry.x = -cos * 40 * ring;
    p.rx.x = 12 * ring;

    // Emit crisp energy trail sparks off high-speed orbiting cards!
    if (!reduce && u > 0.08 && u < 0.85 && Math.random() < (c.isHero ? 0.55 : 0.22)) {
      const near = 1400 / (1400 - p.z.x);
      sparks.push({
        x: innerWidth / 2 + p.x.x * near + rand(-18, 18),
        y: innerHeight * 0.4 + (innerHeight * 0.1 + p.y.x) * near + rand(-24, 24),
        vx: -sin * 120 + rand(-40, 40),
        vy: rand(-60, 60),
        life: 0,
        maxLife: rand(0.18, 0.36),
        len: rand(10, 22),
        col: c.isHero ? c.d.palette.accent : '#ffffff',
        star: c.isHero && Math.random() < 0.45,
      });
    }

    if (u === 1) {
      c.phase = 'spread';
      c.el.classList.add('out');
      for (const k in p) p[k].set(0.46, 0.24);
      audio.sfx?.land(c.d.rarity, c.slot);

      if (c.isHero || c.d.rarity === 'UR' || c.d.rarity === 'SP') {
        const near = 1400 / (1400 - f.z);
        const sx = innerWidth / 2 + f.x * near;
        const sy = innerHeight * 0.4 + (innerHeight * 0.1 + f.y) * near;
        spawnBurstRing(sx, sy, c.d.palette.accent, c.isHero ? 260 : 185, c.isHero ? 26 : 14);
        if (c.isHero) {
          punch.v += 1.1;
          backdrop.triggerBurstFlash(0.42);
        }
      }
    }
  }

  function aimed() {
    let best = null;
    for (const c of cards) {
      if (c.phase !== 'spread') continue;
      const f = c.f;
      const near = 1400 / (1400 - f.z);
      const a = (f.rz * Math.PI) / 180;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const w = (c.el.offsetWidth || PW * 0.86) * f.s * near;
      const h = w * 1.4;
      const dx = pointer.x - (innerWidth / 2 + f.x * near);
      const dy = pointer.y - (innerHeight * 0.4 + (innerHeight * 0.1 + f.y) * near);
      const hx = (dx * cos + dy * sin) / w + 0.5;
      const hy = (dy * cos - dx * sin) / h + 0.5;
      if (hx >= 0 && hx <= 1 && hy >= 0 && hy <= 1 && (!best || f.z >= best.f.z)) {
        best = c;
        c.hx = hx;
        c.hy = hy;
      }
    }
    return best;
  }

  function spawnCards() {
    const ownedBefore = new Set(getCollectedSet ? getCollectedSet() : []);
    const pulled = dealPackCards();
    onCardsPulled?.(pulled);

    cards = pulled.map((d, i) => {
      const isNew = !ownedBefore.has(d.id);
      const el = document.createElement('button');
      el.type = 'button';
      const finishCls = FINISH_CLASS[d.defaults.finish] || 'finish-mosaic';
      const tierCls = d.rarity === 'SP' ? 'tier-sp' : d.rarity === 'UR' ? 'tier-ur' : d.rarity === 'SSR' ? 'tier-ssr' : 'tier-sr';
      el.className = `card ${tierCls} ${finishCls}`;
      el.style.setProperty('--edge', d.palette.accentDeep);
      el.style.setProperty('--card-accent', d.palette.accent);
      el.setAttribute('aria-label', `${d.code} ${d.name} ${d.rarity}`);
      // Zero text pills over the artwork — pure museum card presentation!
      el.innerHTML = `
        <i class="slab"></i><i class="slab"></i><i class="slab"></i>
        <div class="face">
          <img class="card-img" alt="" decoding="async">
          <i class="holo"></i>
          <i class="glare"></i>
          <i class="glaze"></i>
          ${isNew ? '<span class="new-badge">NEW</span>' : ''}
        </div>
      `;
      const imgEl = el.querySelector('.card-img');
      imgEl.src = d.thumb;
      getCompositeCardUrl(d).then((url) => {
        imgEl.src = url;
      });

      el.style.zIndex = pulled.length - i;
      scene.append(el);

      const c = {
        el,
        d,
        i,
        slot: pulled.length - 1 - i,
        face: el.querySelector('.face'),
        phase: 'in',
        hover: false,
        hx: 0.5,
        hy: 0.5,
        p: pose(
          {
            x: P.x.x,
            y: P.y.x + PH * ((Math.max(...jag.map((q) => q[1])) + 0.8 + 38.2) / 100 - 0.5),
            z: 3.5 - i * 1.75,
            rx: 0,
            ry: 0,
            rz: P.rz.x,
            s: 0.92,
          },
          0.55,
          0.22
        ),
      };

      el.addEventListener('focus', () => (c.kb = el.matches(':focus-visible')));
      el.addEventListener('blur', () => (c.kb = false));
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (c.phase !== 'spread') return;
        audio.sfx?.inspect();
        onInspectCard?.(d);
      });

      return c;
    });

    for (const c of cards.slice().reverse()) scene.append(c.el);
    if (reduce) {
      for (const c of cards) {
        c.phase = 'spread';
        c.f = fan(c);
        c.el.classList.add('out');
        for (const k in c.f) c.p[k].x = c.p[k].to = c.f[k];
      }
    }
  }

  function startTear() {
    if (!pack.classList.contains('hurt')) audio.sfx?.eep();
    flap.classList.add('on');
    pack.classList.remove('tug');
    pack.classList.add('held', 'hurt');
  }
  function finishTear(response) {
    tear.p.set(response);
    tear.p.to = 1;
    tear.th.to = rand(14, 30);
    tear.ph.to = -rand(20, 44);
  }

  function openPack(opts = {}) {
    if (drag && hit.hasPointerCapture(drag.id)) hit.releasePointerCapture(drag.id);
    if (cord.pulling && tailHit?.hasPointerCapture(cord.id)) tailHit.releasePointerCapture(cord.id);
    state = 'open';
    openedAt = t;
    drag = null;
    sawRip = null;
    cord.pulling = false;
    cord.auto = null;
    cord.x.to = cord.y.to = 0;
    cord.tension = 0;
    tear.p.x = tear.p.to = 1;
    clips(1);
    hit.disabled = true;
    if (tailHit) tailHit.disabled = true;
    pack.classList.remove('tail-pulling', 'saw-revving');
    P.rx.set(0.3);
    P.ry.set(0.3);
    P.rx.to = P.ry.to = 0;

    if (reduce) {
      pack.style.visibility = flow.style.visibility = 'hidden';
      if (cordLayer) cordLayer.style.visibility = 'hidden';
      flap.className = 'flap';
    } else {
      const chainsaw = Boolean(opts.chainsaw);
      fly = {
        x: 0,
        y: 0,
        vx: tear.dir * (chainsaw ? 440 : 280),
        vy: chainsaw ? -2450 : -2050,
        th: tear.th.x,
        vth: chainsaw ? 820 : 580,
        ph: tear.ph.x,
        vph: chainsaw ? -520 : -350,
      };
      P.y.v += chainsaw ? 460 : 360;
      P.rz.v -= tear.dir * (chainsaw ? 62 : 46);
      punch.v += chainsaw ? 3.2 : 2.6;
      shakeMag = chainsaw ? 12 : 9;
      backdrop.triggerBurstFlash(1.0);
      const [mx, my] = toScreen(50, TEAR, 8);
      spawnCrossSlash(mx, my, chainsaw ? '#ff461a' : skin.hex, chainsaw ? '#ffcf54' : skin.accent);
      spawnBurstRing(mx, my, chainsaw ? '#ff641c' : skin.hex, chainsaw ? 420 : 360, chainsaw ? 42 : 32);
      burstConfetti();
    }
    spawnCards();
    live.textContent = `${skin.name} opened.`;
    audio.sfx?.rip(0);
    audio.sfx?.pop(!reduce);
    if (reduce) for (const c of cards) audio.sfx?.land(c.d.rarity, c.slot);
  }

  function enterNewPack() {
    clearTimeout(settle);
    for (const c of cards) c.el.remove();
    cards = [];
    again.hidden = true;
    state = 'enter';

    const pool = PACK_SKINS.filter((s) => s !== skin);
    skin = pool[(rand(0, pool.length) | 0)];
    edition.textContent = skin.name;
    const st = pack.style;
    st.setProperty('--pack', skin.hex);
    st.setProperty('--pack-deep', skin.deep);
    st.setProperty('--pack-accent', skin.accent);
    stageEl.style.setProperty('--stage-accent', skin.hex);
    backdrop.setSkin(skin);
    buildFoilLight(st);
    makePath();

    for (const s of body) s.style.clipPath = '';
    bodyLip.style.clipPath = '';
    for (const s of plies) {
      s.el.hidden = true;
      s.done = false;
      s.el.style.transform = '';
    }
    for (const r of rims) r.el.style.top = r.top + '%';
    flap.className = 'flap';
    flap.style.transform = '';
    rays.style.cssText = '';
    pack.style.visibility = flow.style.visibility = '';
    if (cordLayer) cordLayer.style.visibility = '';
    pack.classList.remove('held', 'hurt', 'tug', 'tail-pulling', 'saw-revving');
    pack.style.setProperty('--rev', '0');
    scene.classList.remove('flat');

    sproutFlow();
    if (!reduce) {
      loadConfetti();
      audio.sfx?.arrive();
    }
    hit.disabled = false;
    if (tailHit) tailHit.disabled = false;
    fall = fly = drag = sawRip = null;
    cord.pulling = false;
    cord.id = null;
    cord.moved = false;
    cord.wasDrag = false;
    cord.tension = 0;
    cord.lastClick = 0;
    cord.auto = null;
    spreadAt = 0;
    tear.last = 0;
    tear.dir = 1;
    for (const s of [tear.p, tear.th, tear.ph, squeeze, glow, punch, cord.x, cord.y, ...Object.values(P)]) s.x = s.to = s.v = 0;
    updateCordVisual();
    for (const s of Object.values(P)) s.set(0.7, 0.28);
    if (!reduce) {
      P.x.x = innerWidth * 0.62;
      P.y.x = -50;
      P.ry.x = -200;
      P.rz.x = 16;
    }
    settle = setTimeout(() => {
      state = 'idle';
    }, reduce ? 0 : 920);
  }

  // Pointer tearing & click handlers
  hit.addEventListener('pointerdown', (e) => {
    viaKey = false;
    if (e.button || drag) return;
    if (state === 'enter') {
      clearTimeout(settle);
      state = 'idle';
      squeeze.v -= 6;
      for (const s of Object.values(P)) s.set(0.28, 0.25);
    }
    if (state !== 'idle') return;
    hit.setPointerCapture(e.pointerId);
    audio.sfx?.grab();
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: tear.p.to, moved: false, lx: e.clientX, lt: e.timeStamp };
  });

  hit.addEventListener('pointermove', (e) => {
    if (e.pointerId !== drag?.id || state !== 'idle') return;
    if (e.pointerType === 'mouse' && !e.buttons) return letGo(e);
    const dx = e.clientX - drag.x0;
    let dy = e.clientY - drag.y0;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      tear.p.set(0.1);
      pack.classList.add('tug');
    }
    if (tear.p.to === 0) {
      drag.dy = dy;
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 0.5) return;
      tear.dir = dx < 0 ? -1 : 1;
      drag.y0 = e.clientY;
      dy = 0;
    }
    startTear();
    tear.p.to = clamp(drag.p0 + (drag.p0 ? Math.abs(dx) : dx * tear.dir) / (PW * 0.85), tear.p.to, 1);
    tear.th.to = 6 + tear.p.to * 14 + clamp(-dy * 0.16, -6, 22);
    tear.ph.to = -(8 + tear.p.to * 22) - clamp(-dy * 0.2, 0, 24);
    tear.vx = ((e.clientX - drag.lx) / Math.max(8, e.timeStamp - drag.lt)) * 1000;
    drag.lx = e.clientX;
    drag.lt = e.timeStamp;
    drag.k = (drag.k || 0) + ((clamp(dy / Math.max(60, Math.abs(dx)), -0.7, 0.7) * PW) / PH - (drag.k || 0)) * 0.3;
    steer(drag.k);
  });

  const letGo = (e) => {
    if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
    wasDrag = drag.moved;
    drag = null;
    if (!wasDrag || state !== 'idle') return;
    if (tear.p.to > 0.55) return finishTear(0.18);
    audio.sfx?.[pack.classList.contains('hurt') ? 'phew' : 'boing']();
    pack.classList.remove('held', 'hurt', 'tug');
    tear.th.to = 3 + tear.p.to * 10;
    tear.ph.to = -tear.p.to * 14;
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) hit.addEventListener(type, letGo);

  hit.addEventListener('click', (e) => {
    if (wasDrag && e.detail) return (wasDrag = false);
    if (state !== 'idle' || sawRip) return;
    viaKey = e.detail === 0;
    if (!tear.p.to) tear.dir = Math.random() < 0.5 ? -1 : 1;
    startTear();
    finishTear(tear.p.to ? 0.18 : 0.55);
  });

  // Interactive Pochita Starter Pull-Cord Tail -> Chainsaw Ignition & Top Saw-Rip!
  if (tailHit) {
    tailHit.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      viaKey = false;
      if (e.button || cord.pulling || drag || sawRip) return;
      if (state === 'enter') {
        clearTimeout(settle);
        state = 'idle';
        squeeze.v -= 5;
        for (const s of Object.values(P)) s.set(0.28, 0.25);
      }
      if (state !== 'idle') return;
      audio.sfx?.grab();
      audio.sfx?.eep();
      cord.pulling = true;
      cord.id = e.pointerId;
      cord.x0 = e.clientX;
      cord.y0 = e.clientY;
      cord.moved = false;
      cord.tension = 0;
      cord.lastClick = 0;
      cord.auto = null;
      pack.classList.add('tail-pulling', 'held', 'hurt');
    });

    const onCordMove = (e) => {
      if (!cord.pulling || e.pointerId !== cord.id || state !== 'idle' || sawRip) return;
      if (e.pointerType === 'mouse' && !e.buttons) return releaseCord(e);
      const dxPx = e.clientX - cord.x0;
      const dyPx = e.clientY - cord.y0;
      if (!cord.moved && Math.hypot(dxPx, dyPx) < 5) return;
      cord.moved = true;

      // Convert CSS pixels to Pochita's 260x260 SVG coordinate space with rubbery pull resistance
      const orbPx = Math.max(120, PW * 0.86);
      const scale = 260 / orbPx;
      let sx = dxPx * scale;
      let sy = dyPx * scale;
      if (sx < -16) sx = -16 + (sx + 16) * 0.2;
      const dist = Math.hypot(sx, sy);
      const maxPull = 152;
      const softDist = dist > 0 ? maxPull * (1 - 1 / (1 + dist / 135)) : 0;
      const ratio = dist > 0 ? softDist / dist : 0;
      cord.x.to = sx * ratio;
      cord.y.to = sy * ratio;

      const u = clamp(softDist / 106, 0, 1);
      cord.tension = u;

      // Crisp mechanical ratchet clicks + forehead chainsaw spark bursts as cord extends!
      if (u - cord.lastClick >= 0.13) {
        cord.lastClick = u;
        audio.sfx?.cordClick(u);
        P.rz.v += 42 + u * 55;
        P.x.v += 36;
        emitBladeSparks(0.35 + u * 0.75, u > 0.55 ? 5 : 2);
      }

      // Full-strength yank ignites immediately!
      if (u >= 0.94) {
        triggerChainsawRip();
      }
    };

    const releaseCord = (e) => {
      if (!cord.pulling || (e?.pointerId !== undefined && e.pointerId !== cord.id)) return;
      const wasMoved = cord.moved;
      const peakTension = cord.tension;
      cord.wasDrag = wasMoved;
      cord.pulling = false;
      cord.id = null;
      if (sawRip || state !== 'idle') return;
      if (!wasMoved) {
        pack.classList.remove('tail-pulling', 'held', 'hurt');
        cord.x.to = 0;
        cord.y.to = 0;
        cord.tension = 0;
        return;
      }
      if (peakTension >= 0.62) {
        triggerChainsawRip();
      } else {
        // Cute half-pull misfire: cord zips back and Pochita breathes a sigh of relief!
        cord.x.to = 0;
        cord.y.to = 0;
        cord.tension = 0;
        audio.sfx?.cordRecoil();
        P.rz.v -= 68;
        pack.classList.remove('tail-pulling', 'held', 'hurt');
      }
    };

    window.addEventListener('pointermove', onCordMove);
    window.addEventListener('pointerup', releaseCord);
    window.addEventListener('pointercancel', releaseCord);
    window.addEventListener('blur', releaseCord);

    // Single tap / click / keyboard Enter on Pochita's tail runs a crisp auto-tug -> Chainsaw Rip!
    tailHit.addEventListener('click', (e) => {
      e.stopPropagation();
      if (cord.wasDrag && e.detail) return (cord.wasDrag = false);
      if (state !== 'idle' || sawRip || cord.pulling || cord.auto) return;
      viaKey = e.detail === 0;
      audio.sfx?.eep();
      pack.classList.add('tail-pulling', 'held', 'hurt');
      cord.auto = { elapsed: 0, dur: 0.34, lastClick: 0 };
    });
  }

  again.addEventListener('click', () => {
    audio.sfx?.tick();
    enterNewPack();
    if (viaKey) hit.focus();
  });

  const track = (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.in = true;
    pointer.touch = e.pointerType !== 'mouse';
  };
  window.addEventListener('pointermove', track);
  window.addEventListener('pointerdown', (e) => {
    track(e);
    pointer.tap = true;
  });
  document.documentElement.addEventListener('pointerleave', () => (pointer.in = false));
  window.addEventListener('blur', (e) => {
    letGo(e);
    pointer.in = false;
  });
  window.addEventListener('resize', () => {
    if (!innerWidth || !innerHeight || !active) return;
    measure();
    fitFlow();
    if (state === 'idle' && tear.p.x > 0) clips(Math.min(1, tear.p.x));
    for (const c of cards) if (c.f) c.f = fan(c);
  });
  window.addEventListener('keydown', (e) => {
    if (!active) return;
    if (state === 'spread' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const d = e.key === 'ArrowLeft' ? -1 : 1;
      const at = cards.find((c) => c.el === document.activeElement);
      const slot = at ? clamp(at.slot + d, 0, cards.length - 1) : d > 0 ? 0 : cards.length - 1;
      cards.find((c) => c.slot === slot)?.el.focus({ preventScroll: true });
      e.preventDefault();
    }
  });

  let rafId = 0;
  function frame(now) {
    if (!active) {
      rafId = 0;
      return;
    }
    if (handheld && now - last < (calm ? 30 : 14)) {
      rafId = requestAnimationFrame(frame);
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    const motion = reduce ? 0 : 1;
    const held = pack.classList.contains('held');
    const tug =
      motion && drag?.moved && !tear.p.to
        ? Math.sign(drag.dy) * 170 * (1 - 1 / (1 + Math.abs(drag.dy) / 170))
        : 0;
    squeeze.to = tug ? -Math.abs(tug) / 90 : held && state === 'idle' ? motion : 0;

    const nx = pointer.in ? clamp((pointer.x / innerWidth) * 2 - 1, -1, 1) : 0;
    const ny = pointer.in ? clamp((pointer.y / innerHeight) * 2 - 1, -1, 1) : 0;

    if (state === 'enter' || state === 'idle') {
      // Single-click / keyboard auto-tug sequence on Pochita's pull-cord tail
      if (cord.auto && state === 'idle' && !sawRip) {
        cord.auto.elapsed += dt;
        const u = clamp(cord.auto.elapsed / cord.auto.dur, 0, 1);
        const pullEase = 1 - (1 - u) ** 2.2;
        cord.x.to = 112 * pullEase;
        cord.y.to = 18 * pullEase;
        cord.tension = pullEase;
        if (pullEase - cord.auto.lastClick >= 0.17) {
          cord.auto.lastClick = pullEase;
          audio.sfx?.cordClick(pullEase);
          P.rz.v += 52;
          emitBladeSparks(0.5 + pullEase * 0.65, 4);
        }
        if (u >= 1) triggerChainsawRip();
      }

      const hold = drag?.moved || cord.pulling || cord.auto || sawRip ? 0.25 : 1;
      const tilt = hold * (reduce ? 0.5 : 1);
      const cordLeanX = (cord.pulling || cord.auto ? cord.x.x * 0.22 : 0) * motion;
      const cordLeanY = (cord.pulling || cord.auto ? cord.y.x * 0.14 : 0) * motion;
      const cordRoll = (cord.pulling || cord.auto ? cord.tension * 7.5 : 0) * motion;
      P.x.to = cordLeanX;
      P.y.to = Math.sin(t * 1.4) * 7 * motion + tug + cordLeanY;
      P.ry.to = nx * 22 * tilt + (cord.pulling || cord.auto ? cord.tension * 14 : 0);
      P.rx.to = -ny * 16 * tilt - squeeze.x * 6;
      P.rz.to = Math.sin(t * 0.9) * 1.6 * motion + cordRoll - (held && tear.p.x > 0 ? tear.dir * tear.p.x * 3 : 0);
      if (state === 'idle' && !drag && !cord.pulling && !cord.auto && !sawRip && tear.p.to < 1 && motion && t > nudgeAt) {
        P.rz.v += (Math.random() < 0.5 ? -1 : 1) * 70;
        if (tear.p.to) tear.th.v += 120;
        nudgeAt = t + rand(4, 7);
      }
    }

    if (t > blinkAt) {
      blinkAt = t + rand(2.2, 5.2);
      if (motion && !pack.classList.contains('held')) blink(eyes);
    }
    {
      const dx = pointer.x - (innerWidth / 2 + P.x.x);
      const dy = pointer.y - (innerHeight / 2 + P.y.x - PH * 0.02);
      const dl = Math.hypot(dx, dy) || 1;
      const k = pointer.in ? Math.min(1, dl / 260) * PW * 0.013 : 0;
      eye.x.to = (dx / dl) * k;
      eye.y.to = (dy / dl) * k;
    }

    const springs = [
      ...Object.values(P),
      ...Object.values(eye),
      tear.p,
      tear.th,
      tear.ph,
      squeeze,
      glow,
      punch,
      cord.x,
      cord.y,
      ...ribbons.map((b) => b.g),
      ...cards.flatMap((c) => Object.values(c.p)),
    ];
    const n = Math.ceil(dt * 240);
    const h = dt / n;
    for (let i = 0; i < n; i++) for (const s of springs) s.step(h);

    // Update Pochita's live spring pull-cord tail SVG
    updateCordVisual();

    // High-speed Chainsaw Top-Seal Rip driven by pulling Pochita's starter tail!
    if (sawRip && state === 'idle') {
      sawRip.elapsed += dt;
      sawRip.spin += dt * 46;
      if (sawRip.elapsed < sawRip.cutStart) {
        // Pre-cut high-RPM revving burst right on Pochita's forehead blade
        shakeMag = Math.max(shakeMag, 4.2);
        if (Math.random() < 0.72) emitBladeSparks(1.1, 3);
      } else {
        const u = clamp((sawRip.elapsed - sawRip.cutStart) / sawRip.cutDur, 0, 1);
        const p = clamp(u * u * (1.85 - 0.85 * u), 0.01, 1);
        sawRip.p = p;
        tear.p.x = tear.p.to = p;
        tear.th.to = 12 + p * 26;
        tear.ph.to = -(18 + p * 34);
        shakeMag = Math.max(shakeMag, 4.8 + p * 4.5);

        // Dense molten chainsaw spark jet + electric arcs from the roaring saw head!
        const xt = p * 100;
        const [sx, sy] = toScreen(xt, yAt(xt), 12);
        for (let i = 0; i < 6; i++) {
          const ang = rand(-Math.PI * 0.96, -Math.PI * 0.24);
          const spd = rand(280, 820);
          sparks.push({
            x: sx + rand(-4, 4),
            y: sy + rand(-4, 4),
            vx: Math.cos(ang) * spd - rand(80, 240),
            vy: Math.sin(ang) * spd - 90,
            life: 0,
            maxLife: rand(0.22, 0.56),
            len: rand(14, 34),
            col: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffcf54' : '#ff4d1a',
            star: i === 0,
          });
        }
        if (Math.random() < 0.72) {
          const pts = [[sx, sy]];
          let bx = sx;
          let by = sy;
          const dirA = rand(-Math.PI * 0.9, -Math.PI * 0.15);
          for (let s = 1; s <= 4; s++) {
            bx += Math.cos(dirA) * rand(14, 28) + rand(-12, 12);
            by += Math.sin(dirA) * rand(14, 28) + rand(-12, 12);
            pts.push([bx, by]);
          }
          bolts.push({ pts, life: 0, maxLife: 0.12, col: '#ffae38' });
        }
      }
    }

    if (state === 'idle' && tear.p.x > 0) {
      const p = Math.min(1, tear.p.x);
      const dp = p - tear.last;
      tear.last = p;
      if (!sawRip) audio.sfx?.rip(dp > 0 ? (dp / Math.max(dt, 0.004) / 4) ** 0.6 : 0);
      if (dp > 0 && motion) {
        P.rz.v += rand(-1, 1) * Math.min(dp, 0.02) * 900;
        P.y.v += dp * 420;
        tear.th.v += dp * 300;
        squeeze.v += dp * 20;
        for (const b of ribbons) if (b.on) b.g.v += dp * 6;
        const xt = tear.dir > 0 ? p * 100 : 100 - p * 100;
        if (!sawRip && (dp > 0.007 || Math.random() < 0.48)) {
          emitTearSparks(xt, yAt(xt), dp > 0.04 ? 5 : 2);
        }
      }
      if (dp > 0 || Math.abs(tear.p.v) > 0.001) clips(p);
      const draft = drag || sawRip ? 0 : motion * (Math.sin(t * 5.3) + Math.sin(t * 8.7) * 0.5);
      flap.style.transform = `rotateZ(${(tear.th.x + draft) * tear.dir}deg) rotateX(${tear.ph.x + draft * 1.5}deg)`;
      if (p > 0.985 && tear.p.to >= 1) openPack({ chainsaw: Boolean(sawRip) });
    }

    // Damped kinetic stage punch + subtle impact shake
    shakeMag = Math.max(0, shakeMag - dt * 36);
    if (Math.abs(punch.x) > 0.001 || shakeMag > 0.1) {
      const shx = shakeMag > 0.1 ? rand(-shakeMag, shakeMag) : 0;
      const shy = shakeMag > 0.1 ? rand(-shakeMag, shakeMag) : 0;
      scene.style.transform = `translate3d(${shx.toFixed(1)}px,${shy.toFixed(1)}px,0) scale(${(1 + punch.x * 0.036).toFixed(4)})`;
    } else if (scene.style.transform) {
      scene.style.transform = '';
    }

    backdrop.render(dt, t, {
      nx,
      ny,
      tearProgress: state === 'idle' ? clamp(Math.max(tear.p.x, cord.tension * 0.88, sawRip ? 0.92 : 0), 0, 1) : 0,
      spread: state === 'spread',
      reduce,
    });

    glow.to = (state === 'idle' && (tear.p.x > 0 || sawRip)) || ((state === 'open' || state === 'spread') && !reduce && !drained) ? 1 : 0;
    if (glow.x > 0.003 || glow.to) {
      rays.style.opacity = glow.x.toFixed(3);
      pourFlow(dt);
    }

    if (fly) {
      fly.vy += 2600 * dt;
      fly.x += fly.vx * dt;
      fly.y += fly.vy * dt;
      fly.th += fly.vth * dt;
      fly.ph += fly.vph * dt;
      flap.style.transform = `translate3d(${fly.x}px,${fly.y}px,0) rotateZ(${fly.th * tear.dir}deg) rotateX(${fly.ph}deg)`;
      if (t - openedAt > 1.6) {
        fly = null;
        flap.className = 'flap';
      }
    }

    if (state === 'open' && !fall && !reduce && t - openedAt > 0.02) fall = { y: 0, v: (1550 * PH) / 420 };
    if (fall && fall.y < innerHeight) {
      fall.v += 2800 * dt;
      fall.y += fall.v * dt;
      P.rz.to = tear.dir * 9;
    }

    if (pack.style.visibility !== 'hidden') {
      const fy = fall ? fall.y : 0;
      pack.style.transform = `translate3d(${P.x.x}px,${P.y.x + fy}px,0) rotateX(${P.rx.x}deg) rotateY(${P.ry.x}deg) rotateZ(${P.rz.x}deg) scale3d(${1 + 0.03 * squeeze.x},${1 - 0.06 * squeeze.x},1)`;
      if (!fall) {
        const ps = pack.style;
        ps.setProperty('--gx', clamp(-P.ry.x * 0.12, -1.5, 3).toFixed(2));
        ps.setProperty('--gl', clamp(0.8 - P.ry.x * 0.012, 0.45, 1).toFixed(2));
        ps.setProperty('--gm', clamp(50 + P.ry.x * 1.2, 20, 80).toFixed(1));
        ps.setProperty('--gt', clamp(0.85 + P.rx.x * 0.015, 0.5, 1).toFixed(2));
        ps.setProperty('--hx', clamp(50 + P.ry.x * 2.1, 0, 100).toFixed(1));
        ps.setProperty('--hy', clamp(50 - P.rx.x * 2.1, 0, 100).toFixed(1));
        ps.setProperty('--hh', clamp(Math.hypot(P.ry.x / 22, P.rx.x / 16), 0.15, 1).toFixed(3));
        for (const el of pupils) el.style.transform = `translate(${eye.x.x}px,${eye.y.x}px)`;
      }
      if (fy > innerHeight) pack.style.visibility = 'hidden';
    }

    if (!fall) {
      anchor = { y: P.y.x, rz: P.rz.x, rx: P.rx.x, ry: P.ry.x, sq: squeeze.x };
      flow.style.transform = pack.style.transform;
    } else if (Math.abs(anchor.rz) + Math.abs(anchor.rx) + Math.abs(anchor.sq) > 0.01) {
      const k = Math.exp(-dt / 0.05);
      anchor.rz *= k;
      anchor.rx *= k;
      anchor.ry *= k;
      anchor.sq *= k;
      flow.style.transform = `translate3d(${P.x.x}px,${anchor.y}px,0) rotateX(${anchor.rx}deg) rotateY(${anchor.ry}deg) rotateZ(${anchor.rz}deg) scale3d(${1 + 0.03 * anchor.sq},${1 - 0.06 * anchor.sq},1)`;
    }

    ground.style.transform = `translate3d(${P.x.x}px,${PH / 2 + 28}px,0) scale(${1 - P.y.x / 300})`;
    ground.style.opacity =
      state === 'enter' || state === 'idle'
        ? clamp(1 - Math.abs(P.x.x) / 300, 0, 1)
        : fall
          ? clamp(1 - fall.y / 160, 0, 1)
          : 0;

    if (state === 'open' && !spreadAt && reduce) {
      spreadAt = t;
      scene.classList.add('flat');
    }
    if (state === 'open' && !spreadAt && !reduce && cards.every((c) => c.phase === 'shot')) {
      const mouth = P.y.x + (fall ? fall.y : 0) + PH * (Math.max(...jag.map((q) => q[1])) / 100 - 0.5);
      const ch = PW * 1.18;
      if (cards.every((c) => c.p.y.x + ch * 0.36 < mouth)) unwind();
    }

    for (const c of cards) if (c.phase === 'orbit') orbit(c);
    [...cards].sort((a, b) => a.p.z.x - b.p.z.x).forEach((c, i) => (c.rank = i + 1));

    const hot = pointer.in || pointer.tap ? aimed() : null;
    const tall = innerHeight > innerWidth * 1.15;
    pointer.tap = false;

    for (const c of cards) {
      const p = c.p;
      const since = t - openedAt;
      if (c.phase === 'in' && !reduce && since > c.i * 0.022) {
        c.phase = 'shot';
        p.s.to = 1;
        p.y.k = 0;
        p.y.c = 1.2;
        p.y.v = (-rand(1280, 1480) * PH) / 420;
      }
      if (c.phase === 'spread') {
        if (c === hot) c.until = t + (pointer.touch ? 1.1 : 0);
        c.hover = c === hot || t < c.until || c.kb;
        if (c.kb && c !== hot) {
          c.hx = 0.5 + Math.sin(t * 1.7) * 0.22 * motion;
          c.hy = 0.5 + Math.cos(t * 1.3) * 0.16 * motion;
        }
        const f = c.f;
        const w = t * 0.8 + c.i * 1.9;
        const on = c.hover;
        if (on !== c.glad) {
          c.glad = on;
          c.el.classList.toggle('glad', on);
          if (on) audio.sfx?.lift(c.slot);
        }
        p.x.to = f.x;
        p.s.to = f.s;
        p.y.to = f.y + (on ? -18 : Math.sin(w * 1.2) * 5 * motion);
        p.z.to = f.z + (on ? 115 : 0);
        p.rz.to = on ? f.rz * 0.25 : f.rz;
        p.rx.to = on ? (0.5 - c.hy) * 34 : Math.cos(w * 0.9) * 4 * motion;
        p.ry.to = on ? (c.hx - 0.5) * 38 : Math.sin(w) * 8 * motion;
      }

      const loose = c.phase === 'spread' || c.phase === 'orbit';
      const rx = loose ? p.rx.x - clamp(p.y.v * 0.006, -8, 8) : P.rx.x;
      const ry = loose ? p.ry.x + clamp(p.x.v * 0.008, -12, 12) : P.ry.x;
      c.el.style.transform = `translate3d(${p.x.x}px,${p.y.x}px,${p.z.x}px) rotateZ(${p.rz.x}deg) rotateX(${rx}deg) rotateY(${ry}deg) scale(${p.s.x})`;
      if (loose) c.up = c.hover || (c.up && p.z.x > c.f.z + 30);
      c.el.style.zIndex = c.up ? 9 : c.phase === 'orbit' || tall ? c.rank : cards.length - c.i;

      if (c.phase === 'spread') {
        const a = reduce ? 1 : clamp((t - c.landAt - 0.2) / 0.5, 0, 1);
        if (a && (!handheld || c.up || a < 1)) {
          const nxCard = clamp(ry / 24, -1, 1) * a;
          const nyCard = clamp(rx / 24, -1, 1) * a;
          const st = c.face.style;
          st.setProperty('--px', (50 + nxCard * 50).toFixed(1));
          st.setProperty('--py', (50 - nyCard * 50).toFixed(1));
          st.setProperty('--hyp', Math.min(1, Math.hypot(nxCard, nyCard)).toFixed(3));
        }
      }
    }

    if (state === 'open' && spreadAt && t > spreadAt + (reduce ? 0.1 : ORBIT + 0.5)) {
      state = 'spread';
      again.hidden = false;
      if (viaKey) again.focus();
    }

    // ---------- FOREGROUND FX CANVAS ----------
    if (fxUsed) {
      fxc.setTransform(1, 0, 0, 1, 0, 0);
      fxc.clearRect(0, 0, fx.width, fx.height);
      fxUsed = false;
    }
    const D = fx.width / innerWidth;
    const ox = innerWidth / 2;
    const oy = innerHeight * 0.4;
    const R = Math.PI / 180;

    // 0. Blazing High-RPM Chainsaw Saw-Head + Molten Cut Seam along top seal!
    if (sawRip && sawRip.p > 0 && state === 'idle' && !reduce) {
      const xt = sawRip.p * 100;
      const [x0, y0] = toScreen(0, yAt(0), 11);
      const [sx, sy] = toScreen(xt, yAt(xt), 12);

      // Molten hot glowing cut seam trailing behind the saw teeth
      fxc.setTransform(1, 0, 0, 1, 0, 0);
      fxc.save();
      fxc.lineCap = 'round';
      fxc.strokeStyle = 'rgba(255, 86, 24, 0.72)';
      fxc.lineWidth = 10 * D;
      fxc.beginPath();
      fxc.moveTo(x0 * D, y0 * D);
      for (let k = 1; k <= 8; k++) {
        const kx = (xt * k) / 8;
        const [px, py] = toScreen(kx, yAt(kx), 11);
        fxc.lineTo(px * D, py * D);
      }
      fxc.stroke();
      fxc.strokeStyle = '#fff4c8';
      fxc.lineWidth = 3.2 * D;
      fxc.stroke();

      // Spinning Chainsaw Saw-Disc / Molten Blade Tip ripping through the foil!
      fxc.translate(sx * D, sy * D);
      // Outer orange-gold blaze halo
      const halo = fxc.createRadialGradient(0, 0, 2 * D, 0, 0, 38 * D);
      halo.addColorStop(0, 'rgba(255, 255, 240, 0.96)');
      halo.addColorStop(0.32, 'rgba(255, 198, 66, 0.85)');
      halo.addColorStop(0.68, 'rgba(255, 72, 24, 0.42)');
      halo.addColorStop(1, 'rgba(255, 40, 16, 0)');
      fxc.fillStyle = halo;
      fxc.beginPath();
      fxc.arc(0, 0, 38 * D, 0, Math.PI * 2);
      fxc.fill();

      // Rotating serrated steel teeth ring (motion-blurred chainsaw sprocket!)
      fxc.rotate(sawRip.spin);
      const teeth = 12;
      const rOut = 24 * D;
      const rIn = 14.5 * D;
      fxc.fillStyle = '#2d323d';
      fxc.strokeStyle = '#ffcf54';
      fxc.lineWidth = 1.8 * D;
      fxc.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i / (teeth * 2)) * Math.PI * 2;
        const rr = i % 2 === 0 ? rOut : rIn;
        const tx = Math.cos(a) * rr;
        const ty = Math.sin(a) * rr;
        if (i === 0) fxc.moveTo(tx, ty);
        else fxc.lineTo(tx, ty);
      }
      fxc.closePath();
      fxc.fill();
      fxc.stroke();

      // Glowing white-hot inner steel hub
      fxc.fillStyle = '#ffffff';
      fxc.beginPath();
      fxc.arc(0, 0, 8.5 * D, 0, Math.PI * 2);
      fxc.fill();
      fxc.restore();
      fxUsed = true;
    }

    // 1. Anime Chainsaw Cross-Slash Blades (斩击光刃)
    slashes = slashes.filter((sl) => {
      sl.life += dt;
      if (sl.life < 0) return true;
      if (sl.life >= sl.maxLife) return false;
      const u = sl.life / sl.maxLife;
      const stretch = 1 - (1 - Math.min(1, u * 3.4)) ** 3;
      const halfL = sl.len * 0.5 * stretch * D;
      const halfW = sl.width * (1 - u) ** 1.3 * D;
      fxc.setTransform(1, 0, 0, 1, 0, 0);
      fxc.save();
      fxc.translate(sl.x * D, sl.y * D);
      fxc.rotate(sl.angle);
      fxc.globalAlpha = (1 - u) ** 1.1;
      // Colored outer blade aura
      fxc.fillStyle = sl.col;
      fxc.beginPath();
      fxc.moveTo(-halfL, 0);
      fxc.quadraticCurveTo(0, -halfW * 1.4, halfL, 0);
      fxc.quadraticCurveTo(0, halfW * 1.4, -halfL, 0);
      fxc.fill();
      // White-hot razor core
      fxc.fillStyle = '#ffffff';
      fxc.beginPath();
      fxc.moveTo(-halfL * 0.94, 0);
      fxc.quadraticCurveTo(0, -halfW * 0.55, halfL * 0.94, 0);
      fxc.quadraticCurveTo(0, halfW * 0.55, -halfL * 0.94, 0);
      fxc.fill();
      fxc.restore();
      fxUsed = true;
      return true;
    });

    // 2. Crackling mini lightning bolts along tear tip
    bolts = bolts.filter((b) => {
      b.life += dt;
      if (b.life >= b.maxLife) return false;
      const alpha = 1 - b.life / b.maxLife;
      fxc.setTransform(1, 0, 0, 1, 0, 0);
      fxc.save();
      fxc.globalAlpha = alpha;
      fxc.strokeStyle = b.col;
      fxc.lineWidth = 3.2 * D;
      fxc.lineCap = 'round';
      fxc.lineJoin = 'round';
      fxc.beginPath();
      b.pts.forEach(([x, y], i) => (i ? fxc.lineTo(x * D, y * D) : fxc.moveTo(x * D, y * D)));
      fxc.stroke();
      fxc.strokeStyle = '#ffffff';
      fxc.lineWidth = 1.4 * D;
      fxc.stroke();
      fxc.restore();
      fxUsed = true;
      return true;
    });

    // 3. Shockwave rings
    rings = rings.filter((r) => {
      r.life += dt;
      if (r.life >= r.maxLife) return false;
      const u = r.life / r.maxLife;
      const easeOut = 1 - (1 - u) ** 3;
      const curR = (r.r + (r.maxR - r.r) * easeOut) * D;
      const alpha = (1 - u) ** 1.6 * 0.85;
      fxc.setTransform(1, 0, 0, 1, 0, 0);
      fxc.save();
      fxc.globalAlpha = alpha;
      fxc.strokeStyle = r.col;
      fxc.lineWidth = Math.max(1.5, (1 - u) * 7.5 * D);
      fxc.beginPath();
      fxc.arc(r.x * D, r.y * D, curR, 0, Math.PI * 2);
      fxc.stroke();
      fxc.restore();
      fxUsed = true;
      return true;
    });

    // 4. Velocity-streaked sparks & star flares
    sparks = sparks.filter((sp) => {
      sp.life += dt;
      if (sp.life >= sp.maxLife) return false;
      sp.vy += 940 * dt;
      sp.vx *= 1 - Math.min(0.4, dt * 1.7);
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      const u = 1 - sp.life / sp.maxLife;
      fxc.setTransform(1, 0, 0, 1, 0, 0);
      fxc.save();
      fxc.globalAlpha = u;
      if (sp.star) {
        const sc = (0.75 + u * 0.85) * D * 1.1;
        fxc.translate(sp.x * D, sp.y * D);
        fxc.scale(sc, sc);
        fxc.fillStyle = sp.col;
        fxc.fill(BIT[2]);
      } else {
        const spd = Math.hypot(sp.vx, sp.vy) || 1;
        const dx = (sp.vx / spd) * sp.len * u * D;
        const dy = (sp.vy / spd) * sp.len * u * D;
        fxc.strokeStyle = sp.col;
        fxc.lineWidth = Math.max(1.3, 2.6 * u * D);
        fxc.lineCap = 'round';
        fxc.beginPath();
        fxc.moveTo(sp.x * D, sp.y * D);
        fxc.lineTo(sp.x * D - dx, sp.y * D - dy);
        fxc.stroke();
      }
      fxc.restore();
      fxUsed = true;
      return true;
    });

    // 5. Tumbling 3D foil confetti
    bits = bits.filter((b) => {
      if (b.age === undefined || (b.age += dt) < 0) return true;
      if (b.inside) {
        b.ly -= ((b.up * dt) / PH) * 100;
        b.r += b.spin * dt;
        if (b.ly > yAt(b.lx)) return true;
        [b.x, b.y, b.z] = onStage(b.lx, b.ly, b.lz);
        b.inside = false;
        b.age = 0;
        b.r0 = b.r;
        b.vx = Math.sin(b.a) * b.sp;
        b.vy = -Math.cos(b.a) * b.sp;
        b.vz = rand(0, 160);
      }
      b.z += b.vz * dt;
      b.vy += 2600 * dt;
      b.vx += (Math.sin(b.ph) * b.slip + b.glide) * dt;
      const v = Math.hypot(b.vx, b.vy);
      const f = 1 / (1 + b.c * Math.min(1, 0.06 + b.age / 0.45) * v * dt);
      const turn = 0.35 + v / 800;
      b.vx *= f;
      b.vy *= f;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.r += b.spin * turn * dt;
      b.ph += 7 * turn * dt;
      if (b.y >= innerHeight / 2 + 40) return false;
      const p = 1400 / (1400 - b.z);
      const k = D * p * b.sc;
      const cr = Math.cos(b.r * R);
      const sr = Math.sin(b.r * R);
      const cq = Math.cos((b.r - b.r0) * 0.7 * R);
      fxc.setTransform(
        k * cr,
        k * sr,
        -k * sr * cq,
        k * cr * cq,
        (ox + b.x * p) * D,
        (oy + (innerHeight * 0.1 + b.y) * p) * D
      );
      fxc.fillStyle = b.fill;
      fxc.fill(BIT[b.kind]);
      fxUsed = true;
      return true;
    });

    calm =
      (state === 'spread' && !bits.length && !sparks.length && !rings.length && !slashes.length && !cards.some((c) => c.up || t < c.landAt + 1)) ||
      (state === 'idle' && !drag && !cord.pulling && !cord.auto && !sawRip && !tear.p.x && !sparks.length && !bolts.length);
    rafId = requestAnimationFrame(frame);
  }

  measure();
  enterNewPack();
  rafId = requestAnimationFrame(frame);

  return {
    pause() {
      active = false;
      audio.sfx?.rip(0);
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    resume() {
      if (active) return;
      active = true;
      measure();
      fitFlow();
      for (const c of cards) if (c.f) c.f = fan(c);
      last = performance.now();
      rafId = requestAnimationFrame(frame);
    },
    setVisible(v) {
      root.hidden = !v;
      if (v) this.resume();
      else this.pause();
    },
  };
}
