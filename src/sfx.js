/**
 * Procedural Web Audio API Sound Engine for Chainsaw Man Holo Pack Opening.
 * Zero external audio files — real-time synthesized foil crinkle/tear, Pochita voice,
 * starter-cord zip, card orbital swirl, tactile table landings, and UR/SP pull chime.
 */

const VOLUME = 0.82;
const note = (i) => 440 * 2 ** ((72 + 12 * ((i / 5) | 0) + [0, 2, 4, 7, 9][i % 5] - 69) / 12);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function buildVoices(ctx, handheld = false) {
  const sr = ctx.sampleRate;
  const now = () => ctx.currentTime;

  const master = ctx.createGain();
  const limit = ctx.createDynamicsCompressor();
  const room = ctx.createConvolver();
  const wet = ctx.createGain();

  Object.entries({ threshold: -9, knee: 6, ratio: 8, attack: 0.002, release: 0.1 }).forEach(
    ([k, v]) => (limit[k].value = v)
  );
  master.gain.value = VOLUME;
  wet.gain.value = 0.3;
  master.connect(limit).connect(ctx.destination);
  room.connect(wet).connect(master);

  const sheet = (channels, seconds, fill) => {
    const b = ctx.createBuffer(channels, (seconds * sr) | 0, sr);
    for (let c = 0; c < channels; c++) fill(b.getChannelData(c));
    return b;
  };

  const hiss = sheet(1, 2, (d) => {
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  });

  // Metallic foil crinkle noise: hundreds of tiny crisp pops
  const foil = sheet(1, 2, (d) => {
    for (let n = 0; n < 920; n++) {
      const start = (Math.random() * (d.length - 400)) | 0;
      const amp = Math.random() ** 3 * (Math.random() < 0.5 ? -1 : 1);
      const len = (30 + Math.random() * 260) | 0;
      for (let i = 0; i < len; i++) {
        d[start + i] += amp * (Math.random() * 2 - 1) * Math.exp((-i / len) * 5);
      }
    }
  });

  room.buffer = sheet(2, handheld ? 0.5 : 0.9, (d) => {
    let soft = 0;
    for (let i = 0; i < d.length; i++) {
      const k = i / d.length;
      soft += (Math.random() * 2 - 1 - soft) * (0.5 - 0.42 * k);
      d[i] = soft * (1 - k) ** 3;
    }
  });

  const env = (param, at, peak, attack, dur) => {
    param.setValueAtTime(0.0001, at);
    param.exponentialRampToValueAtTime(peak, at + attack);
    param.exponentialRampToValueAtTime(0.0001, at + dur);
  };

  const out = (node, send) => {
    node.connect(master);
    if (send) {
      const s = ctx.createGain();
      s.gain.value = send;
      node.connect(s).connect(room);
    }
  };

  function air({
    at = now(),
    buffer = hiss,
    type = 'bandpass',
    from,
    to,
    Q = 1,
    gain,
    attack = 0.004,
    dur,
    send = 0,
    pan = [0, 0],
    bell = false,
  }) {
    const s = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    const p = ctx.createStereoPanner();
    s.buffer = buffer;
    s.loop = true;
    f.type = type;
    f.Q.value = Q;
    f.frequency.setValueAtTime(from, at);
    f.frequency.exponentialRampToValueAtTime(to, at + dur);
    if (bell) {
      g.gain.setValueCurveAtTime(
        Float32Array.from({ length: 48 }, (_, i) => gain * Math.sin((Math.PI * i) / 47) ** 2),
        at,
        dur
      );
    } else {
      env(g.gain, at, gain, attack, dur);
    }
    if (pan.length > 2) {
      p.pan.setValueCurveAtTime(pan, at, dur);
    } else {
      p.pan.setValueAtTime(pan[0], at);
      p.pan.linearRampToValueAtTime(pan[1], at + dur);
    }
    s.connect(f).connect(g).connect(p);
    out(p, send);
    s.start(at, Math.random() * 1.8);
    s.stop(at + dur + 0.02);
  }

  function chime(freq, { at = now(), gain = 0.1, dur = 0.55, send = 0.55, pan = 0 } = {}) {
    const g = ctx.createGain();
    const p = ctx.createStereoPanner();
    g.gain.value = gain;
    p.pan.value = pan;
    g.connect(p);
    out(p, send);
    for (const [ratio, level, life] of [
      [1, 1, 1],
      [3.9, 0.18, 0.22],
      [9.2, 0.05, 0.08],
    ]) {
      const o = ctx.createOscillator();
      const a = ctx.createGain();
      const d = Math.max(0.03, dur * life);
      o.frequency.value = freq * ratio;
      env(a.gain, at, level, 0.002, d);
      o.connect(a).connect(g);
      o.start(at);
      o.stop(at + d + 0.02);
    }
  }

  function coo(freq, shape, { at = now(), gain = 0.06, attack = 0.008, wobble = 0, send = 0.25, pan = 0, wave = 'triangle' } = {}) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const p = ctx.createStereoPanner();
    const dur = shape.at(-1)[0] + 0.05;
    o.type = wave;
    p.pan.value = pan;
    for (const [s, m] of shape) {
      if (s) o.frequency.exponentialRampToValueAtTime(freq * m, at + s);
      else o.frequency.setValueAtTime(freq * m, at);
    }
    env(g.gain, at, gain, attack, dur);
    if (wobble) {
      const l = ctx.createOscillator();
      const d = ctx.createGain();
      l.frequency.value = 24;
      d.gain.value = freq * wobble;
      l.connect(d).connect(o.frequency);
      l.start(at);
      l.stop(at + dur + 0.02);
    }
    o.connect(g).connect(p);
    out(p, send);
    o.start(at);
    o.stop(at + dur + 0.02);
  }

  const sparkle = (n, at, spread, level) => {
    for (let i = 0; i < n; i++) {
      chime(note(8 + ((Math.random() * 5) | 0)), {
        at: at + Math.random() ** 1.4 * spread,
        gain: level * (0.6 + Math.random() * 0.8),
        dur: 0.38,
        send: 0.9,
        pan: Math.random() * 1.4 - 0.7,
      });
    }
  };

  // Continuous dynamic foil-tearing engine
  const ripBody = ctx.createBufferSource();
  const ripShape = ctx.createBiquadFilter();
  const ripTop = ctx.createBiquadFilter();
  const ripGain = ctx.createGain();
  ripBody.buffer = foil;
  ripBody.loop = true;
  ripShape.type = 'bandpass';
  ripShape.Q.value = 0.6;
  ripTop.type = 'lowpass';
  ripTop.frequency.value = 6000;
  ripGain.gain.value = 0;
  ripBody.connect(ripShape).connect(ripTop).connect(ripGain);
  out(ripGain, 0.12);
  ripBody.start();

  let level = 0;

  return {
    ctx,
    mute(off, at = now()) {
      master.gain.setTargetAtTime(off ? 0 : VOLUME, at, 0.015);
    },
    rip(v, at = now()) {
      v = clamp(v, 0, 1);
      if (Math.abs(v - level) < 0.01 && (v || !level)) return;
      const rising = v > level;
      level = v;
      ripGain.gain.setTargetAtTime(v ** 0.8 * 0.16, at, rising ? 0.008 : 0.05);
      ripShape.frequency.setTargetAtTime(1800 + 2100 * v, at, 0.02);
      ripBody.playbackRate.setTargetAtTime(0.7 + 0.85 * v, at, 0.02);
    },
    grab(at = now()) {
      air({ at, buffer: foil, from: 3000, to: 2200, Q: 0.7, gain: 0.3, attack: 0.003, dur: 0.09 });
    },
    // Pochita's cute little yelp as the foil tear starts
    eep(at = now()) {
      coo(1120, [[0, 0.84], [0.05, 1.24], [0.13, 1.02]], { at, gain: 0.055, wobble: 0.045 });
    },
    // Pochita's sigh of relief if released half-torn
    phew(at = now()) {
      coo(860, [[0, 1.1], [0.24, 0.62]], { at, gain: 0.05, send: 0.45 });
      air({ at, from: 1500, to: 700, Q: 0.6, gain: 0.03, attack: 0.02, dur: 0.26 });
    },
    boing(at = now()) {
      coo(340, [[0, 0.8], [0.05, 1.6], [0.12, 0.85], [0.2, 1.25], [0.3, 1]], { at, gain: 0.11, send: 0.2 });
    },
    // Pochita starter-cord ratchet click as user pulls tail outward (rising tension pitch!)
    cordClick(u = 0.5, at = now()) {
      const f = 540 + clamp(u, 0, 1) * 580;
      air({ at, from: f * 2.2, to: f * 0.9, Q: 2.2, gain: 0.12, attack: 0.001, dur: 0.032 });
      coo(f, [[0, 1.18], [0.025, 0.72]], { at, gain: 0.07, wave: 'sawtooth', attack: 0.002, send: 0.08 });
    },
    // Cord snaps back without igniting (cute misfire zip + Pochita sigh!)
    cordRecoil(at = now()) {
      for (let i = 0; i < 4; i++) {
        air({ at: at + i * 0.022, from: 2100 - i * 260, to: 800, Q: 1.6, gain: 0.075, attack: 0.001, dur: 0.024 });
      }
      coo(680, [[0, 1.0], [0.18, 0.56]], { at: at + 0.05, gain: 0.05, send: 0.35 });
      air({ at: at + 0.07, from: 1400, to: 620, Q: 0.6, gain: 0.03, attack: 0.02, dur: 0.24 });
    },
    // Full 2-stroke Chainsaw ignition & high-RPM top saw-rip roar!
    chainsawRev(at = now()) {
      // Zip-back cord snap
      air({ at, from: 3200, to: 1100, Q: 1.4, gain: 0.14, attack: 0.002, dur: 0.065 });
      // Aggressive 2-stroke engine growl ramping into screaming chainsaw buzz
      const engine = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      engine.type = 'sawtooth';
      sub.type = 'square';
      lfo.type = 'triangle';
      engine.frequency.setValueAtTime(52, at + 0.02);
      engine.frequency.exponentialRampToValueAtTime(118, at + 0.14);
      engine.frequency.exponentialRampToValueAtTime(248, at + 0.44);
      engine.frequency.exponentialRampToValueAtTime(185, at + 0.58);
      sub.frequency.setValueAtTime(26, at + 0.02);
      sub.frequency.exponentialRampToValueAtTime(124, at + 0.44);
      lfo.frequency.setValueAtTime(22, at + 0.02);
      lfo.frequency.linearRampToValueAtTime(64, at + 0.44);
      lfoGain.gain.value = 18;
      lfo.connect(lfoGain).connect(engine.frequency);
      filt.type = 'bandpass';
      filt.Q.value = 1.4;
      filt.frequency.setValueAtTime(420, at + 0.02);
      filt.frequency.exponentialRampToValueAtTime(2900, at + 0.44);
      g.gain.setValueAtTime(0.0001, at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.22, at + 0.08);
      g.gain.setValueAtTime(0.24, at + 0.42);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.62);
      engine.connect(filt);
      sub.connect(filt);
      filt.connect(g);
      out(g, 0.24);
      engine.start(at + 0.02);
      sub.start(at + 0.02);
      lfo.start(at + 0.02);
      engine.stop(at + 0.64);
      sub.stop(at + 0.64);
      lfo.stop(at + 0.64);
      // High-speed metallic foil-sawing hiss sweeping left-to-right across the top seal!
      air({
        at: at + 0.12,
        buffer: foil,
        from: 2400,
        to: 5400,
        Q: 0.75,
        gain: 0.24,
        attack: 0.03,
        dur: 0.42,
        send: 0.22,
        pan: [-0.7, 0.7],
      });
    },
    // Pack rips completely open: foil snap + starter-cord rev zip + prism burst
    pop(flies, at = now()) {
      air({ at, from: 5200, to: 1800, Q: 0.9, gain: 0.15, attack: 0.002, dur: 0.1 });
      coo(290, [[0, 0.8], [0.06, 3.5]], { at, gain: 0.28, send: 0.18 });
      // Subtle mechanical chainsaw starter-cord rev pulse
      coo(145, [[0, 0.9], [0.08, 1.85], [0.18, 1.2]], { at: at + 0.015, gain: 0.065, wave: 'sawtooth', send: 0.2 });
      if (!flies) return;
      air({ at: at + 0.01, from: 500, to: 3400, Q: 0.8, gain: 0.095, attack: 0.2, dur: 0.72, send: 0.6 });
      sparkle(5, at + 0.1, 0.52, 0.022);
    },
    swirl(len, at = now()) {
      air({
        at,
        from: 700,
        to: 1850,
        Q: 0.9,
        gain: 0.12,
        attack: len * 0.4,
        dur: len,
        send: 0.4,
        pan: Float32Array.from({ length: 64 }, (_, i) => {
          const u = i / 63;
          return Math.cos((1 - (1 - u) ** 2) * Math.PI * 2.5) * (1 - u) * 0.8;
        }),
      });
    },
    land(rarity, slot, at = now()) {
      air({ at, from: 2600, to: 1300, Q: 0.6, gain: 0.075, attack: 0.002, dur: 0.05 });
      const pan = (slot - 2) * 0.18;
      if (rarity === 'SP') {
        chime(note(5), { at: at + 0.04, gain: 0.085, dur: 0.7, send: 0.7, pan });
        chime(note(9), { at: at + 0.11, gain: 0.075, dur: 0.85, send: 0.8, pan });
        chime(note(12), { at: at + 0.18, gain: 0.065, dur: 0.95, send: 0.85, pan });
      } else if (rarity === 'UR') {
        chime(note(4), { at: at + 0.05, gain: 0.07, dur: 0.6, send: 0.6, pan });
        chime(note(8), { at: at + 0.12, gain: 0.06, dur: 0.75, send: 0.7, pan });
      }
    },
    lift(slot, at = now()) {
      const side = (slot - 2) * 0.18;
      air({ at, type: 'lowpass', from: 760, to: 480, Q: 0.3, gain: 0.045, bell: true, dur: 0.22, pan: [side, side] });
    },
    inspect(at = now()) {
      chime(note(7), { at, gain: 0.06, dur: 0.42, send: 0.55 });
      chime(note(10), { at: at + 0.06, gain: 0.045, dur: 0.5, send: 0.65 });
    },
    tick(at = now()) {
      coo(880, [[0, 0.9], [0.05, 1.12]], { at, gain: 0.04, send: 0 });
    },
    arrive(at = now()) {
      air({ at, from: 900, to: 2600, gain: 0.06, attack: 0.3, dur: 0.75, send: 0.4, pan: [0.7, 0] });
      air({ at: at + 0.72, buffer: foil, from: 3000, to: 2200, Q: 0.7, gain: 0.16, attack: 0.003, dur: 0.09 });
      coo(note(3), [[0, 0.9], [0.05, 1.03]], { at: at + 0.78, gain: 0.045 });
      coo(note(5), [[0, 0.9], [0.06, 1.03]], { at: at + 0.87, gain: 0.045 });
    },
  };
}

export function createAudioController(muteBtn, handheld = false) {
  let sfx = null;
  let muted = false;
  try {
    muted = localStorage.getItem('csm-holo-muted') === '1';
  } catch {}
  if (muteBtn) muteBtn.setAttribute('aria-pressed', String(muted));

  function wake() {
    if (sfx) {
      if (sfx.ctx.state === 'suspended') sfx.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const v = buildVoices(new AC({ latencyHint: 'interactive' }), handheld);
      sfx = Object.fromEntries(
        Object.entries(v).map(([k, f]) => [
          k,
          typeof f === 'function'
            ? (...a) => {
                try {
                  return f(...a);
                } catch {}
              }
            : f,
        ])
      );
      sfx.mute(muted);
      sfx.ctx.resume();
    } catch {
      sfx = null;
    }
  }

  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
    window.addEventListener(type, wake, true);
  }

  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      wake();
      muted = !muted;
      muteBtn.setAttribute('aria-pressed', String(muted));
      sfx?.mute(muted);
      if (!muted) sfx?.tick();
      try {
        localStorage.setItem('csm-holo-muted', muted ? '1' : '0');
      } catch {}
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sfx?.rip(0);
  });

  return {
    get sfx() {
      return sfx;
    },
    wake,
  };
}
