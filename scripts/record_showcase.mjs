/**
 * Deterministic 1080p 60.000fps showcase recorder for Chainsaw Holo.
 * Uses Chrome CDP + a deterministic virtual clock (rAF / performance.now / timers / Web Animations)
 * at 1280x720 @ 1.5x DPR (= native 1920x1080 Full HD) and streams every exact 1/60s frame directly
 * into ffmpeg over stdin with ZERO frame drops, ZERO VFR jitter, and frame-accurate BGM beat-drop timing.
 *
 * Usage:
 *   node scripts/record_showcase.mjs [url] [outputMp4]
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

const URL = process.argv[2] || 'http://127.0.0.1:4180/';
const OUT_MP4 = process.argv[3] || 'chainsaw-holo-showcase-raw.mp4';
const CSS_WIDTH = 1280;
const CSS_HEIGHT = 720;
const DPR = 1.5; // 1280*1.5 = 1920, 720*1.5 = 1080 native Full HD pixels!
const FPS = 60;
const FRAME_MS = 1000 / FPS;
const PORT = 9226;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const easeInOutSine = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener('open', res, { once: true });
      this.ws.addEventListener('error', rej, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { res, rej } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
        else res(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() {
    try {
      this.ws.close();
    } catch {}
  }
}

async function waitForDevTools(port, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await sleep(150);
  }
  throw new Error('Timed out waiting for Chrome DevTools');
}

// Injected before any page script executes so all rAF, performance.now, setTimeout, and CSS animations
// advance by an exact 16.66667ms per captured frame with zero drift or dropped frames.
const VIRTUAL_CLOCK_SHIM = `(() => {
  if (window.__vClockInstalled) return;
  window.__vClockInstalled = true;

  const origPerfNow = performance.now.bind(performance);
  const origDateNow = Date.now.bind(Date);
  const origRAF = window.requestAnimationFrame.bind(window);
  const origCancelRAF = window.cancelAnimationFrame.bind(window);
  const origSetTimeout = window.setTimeout.bind(window);
  const origClearTimeout = window.clearTimeout.bind(window);
  const origSetInterval = window.setInterval.bind(window);
  const origClearInterval = window.clearInterval.bind(window);

  let vNow = 1000;
  const vDateBase = origDateNow() - vNow;
  let nextRafId = 1;
  let rafQueue = [];
  let nextTimerId = 1;
  const timers = new Map();

  performance.now = () => vNow;
  Date.now = () => Math.floor(vDateBase + vNow);

  window.requestAnimationFrame = (cb) => {
    const id = nextRafId++;
    rafQueue.push({ id, cb });
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    rafQueue = rafQueue.filter((item) => item.id !== id);
  };

  window.setTimeout = (fn, delay = 0, ...args) => {
    const id = nextTimerId++;
    timers.set(id, {
      id,
      fn: typeof fn === 'function' ? fn : new Function(String(fn)),
      args,
      at: vNow + Math.max(0, Number(delay) || 0),
      interval: null,
    });
    return id;
  };
  window.clearTimeout = (id) => timers.delete(id);

  window.setInterval = (fn, delay = 16, ...args) => {
    const id = nextTimerId++;
    const step = Math.max(1, Number(delay) || 16);
    timers.set(id, {
      id,
      fn: typeof fn === 'function' ? fn : new Function(String(fn)),
      args,
      at: vNow + step,
      interval: step,
    });
    return id;
  };
  window.clearInterval = (id) => timers.delete(id);

  window.__vClock = {
    now: () => vNow,
    realSleep: (ms) => new Promise((r) => origSetTimeout(r, ms)),
    async stepFrame(dt = 1000 / 60) {
      vNow += dt;

      // 1. Fire due virtual timers
      for (const t of Array.from(timers.values())) {
        if (!timers.has(t.id)) continue;
        if (t.at <= vNow + 1e-6) {
          if (t.interval != null) {
            t.at += t.interval;
          } else {
            timers.delete(t.id);
          }
          try {
            t.fn(...t.args);
          } catch (e) {
            console.error('[vClock timer]', e);
          }
        }
      }

      // 2. Execute all queued rAF callbacks for this exact frame
      const batch = rafQueue;
      rafQueue = [];
      for (const item of batch) {
        try {
          item.cb(vNow);
        } catch (e) {
          console.error('[vClock rAF]', e);
        }
      }

      // 3. Advance all CSS transitions & keyframe animations deterministically
      if (document.getAnimations) {
        for (const anim of document.getAnimations()) {
          if (anim.playState === 'idle' || anim.playState === 'finished') continue;
          if (anim.playState === 'running') anim.pause();
          const cur = typeof anim.currentTime === 'number' ? anim.currentTime : 0;
          const next = cur + dt;
          const end = anim.effect?.getComputedTiming?.().endTime;
          if (typeof end === 'number' && Number.isFinite(end) && next >= end) {
            anim.finish();
          } else {
            anim.currentTime = next;
          }
        }
      }

      // 4. Yield 1 real compositor vsync so WebGL2/DOM pixels flush before screenshot
      await new Promise((r) => origRAF(() => r()));
      return vNow;
    },
  };
})();`;

async function evalJSON(cdp, expression) {
  const { result, exceptionDetails } = await cdp.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (exceptionDetails) {
    throw new Error(exceptionDetails.text || JSON.stringify(exceptionDetails));
  }
  return result?.value;
}

async function getRect(cdp, selector) {
  return evalJSON(
    cdp,
    `(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    })()`
  );
}

async function dispatchMouse(cdp, type, x, y, opts = {}) {
  await cdp.send('Input.dispatchMouseEvent', {
    type,
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10,
    button: opts.button || 'none',
    buttons: opts.buttons ?? 0,
    clickCount: opts.clickCount ?? 0,
  });
}

async function clickSelector(cdp, selector) {
  const rect = await getRect(cdp, selector);
  if (!rect) throw new Error(`Selector not found: ${selector}`);
  await dispatchMouse(cdp, 'mouseMoved', rect.cx, rect.cy);
  await dispatchMouse(cdp, 'mousePressed', rect.cx, rect.cy, { button: 'left', buttons: 1, clickCount: 1 });
  await dispatchMouse(cdp, 'mouseReleased', rect.cx, rect.cy, { button: 'left', buttons: 0, clickCount: 1 });
  return rect;
}

async function main() {
  const projectDir = path.dirname(path.resolve(OUT_MP4));
  const tmpRoot = path.join(projectDir, '.tmp_rec1080');
  const userDataDir = path.join(tmpRoot, 'profile');
  await fs.rm(tmpRoot, { recursive: true, force: true }).catch(() => {});
  await fs.mkdir(userDataDir, { recursive: true });

  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1920,1080',
      `--force-device-scale-factor=${DPR}`,
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--use-gl=angle',
      '--use-angle=d3d11',
      '--autoplay-policy=no-user-gesture-required',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--hide-scrollbars',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  // Spawn ffmpeg receiving exact 60.000fps JPEG frames over stdin (zero temp files, zero VFR judder!)
  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-framerate', String(FPS),
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-i', 'pipe:0',
      '-c:v', 'libx264',
      '-profile:v', 'high',
      '-level', '4.2',
      '-pix_fmt', 'yuv420p',
      '-crf', '15',
      '-preset', 'medium',
      '-movflags', '+faststart',
      path.resolve(OUT_MP4),
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );
  let ffErr = '';
  ff.stderr.on('data', (d) => {
    ffErr += d.toString();
  });
  const ffDone = new Promise((res, rej) => {
    ff.on('exit', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}:\n${ffErr.slice(-800)}`))));
  });

  async function writeFrame(jpegBuf) {
    if (!ff.stdin.write(jpegBuf)) {
      await new Promise((r) => ff.stdin.once('drain', r));
    }
  }

  let cdp;
  let frameCount = 0;
  const wallStart = Date.now();

  async function captureOneFrame() {
    await evalJSON(cdp, `window.__vClock.stepFrame(${FRAME_MS})`);
    const { data } = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 94,
      optimizeForSpeed: true,
    });
    await writeFrame(Buffer.from(data, 'base64'));
    frameCount++;
    if (frameCount % 120 === 0) {
      const elapsed = (Date.now() - wallStart) / 1000;
      const vidSec = frameCount / FPS;
      console.log(`Captured ${frameCount} frames (${vidSec.toFixed(1)}s video) in ${elapsed.toFixed(1)}s wall...`);
    }
  }

  async function stepFrames(count, onFrame) {
    for (let i = 0; i < count; i++) {
      const t = count <= 1 ? 1 : i / (count - 1);
      if (onFrame) await onFrame(i, t);
      await captureOneFrame();
    }
  }

  async function moveFrames(x0, y0, x1, y1, count, opts = {}) {
    const ease = opts.ease || easeInOutSine;
    const buttons = opts.buttons ?? 0;
    await stepFrames(count, async (_, t) => {
      const e = ease(t);
      await dispatchMouse(cdp, 'mouseMoved', x0 + (x1 - x0) * e, y0 + (y1 - y0) * e, { buttons });
    });
  }

  try {
    const wsUrl = await waitForDevTools(PORT);
    cdp = new CDPClient(wsUrl);
    await cdp.ready;

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: CSS_WIDTH,
      height: CSS_HEIGHT,
      deviceScaleFactor: DPR,
      mobile: false,
    });

    // Clear saved collection on a quick pre-navigation so `NEW` badges pop cleanly
    await cdp.send('Page.navigate', { url: URL });
    await sleep(700);
    await evalJSON(cdp, 'localStorage.removeItem("csm-holo-collected-v1");');

    // Install deterministic virtual clock before clean reload
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: VIRTUAL_CLOCK_SHIM });
    await cdp.send('Page.reload', { ignoreCache: true });

    // Wait for page DOM + webfonts + initial images to finish loading naturally (I/O runs in real time)
    await sleep(1100);
    await evalJSON(
      cdp,
      `Promise.all([
        document.fonts?.ready || Promise.resolve(),
        ...Array.from(document.images).map((img) =>
          img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; })
        )
      ])`
    );

    // Warm up 2 frames so the initial pack & canvas are initialized cleanly
    await evalJSON(cdp, `window.__vClock.stepFrame(${FRAME_MS})`);
    await evalJSON(cdp, `window.__vClock.stepFrame(${FRAME_MS})`);

    // =========================================================================
    // SCENE 1 (0.00s - 2.90s, 174f): Pack swoops in & Pochita follows 60Hz orbit
    // =========================================================================
    await stepFrames(66); // 1.10s pack swoop-in & settle
    const packRect = (await getRect(cdp, '.pack')) || { left: 495, top: 155, right: 785, bottom: 565, width: 290, height: 410, cx: 640, cy: 360 };

    const orbitCx = packRect.cx;
    const orbitCy = packRect.cy - 10;
    const orbitRx = 185;
    const orbitRy = 100;
    const startAngle = -Math.PI * 0.72;
    const ox0 = orbitCx + Math.cos(startAngle) * orbitRx;
    const oy0 = orbitCy + Math.sin(startAngle) * orbitRy;
    await moveFrames(packRect.cx, packRect.cy, ox0, oy0, 22);
    await stepFrames(86, async (_, t) => {
      const a = startAngle + easeInOutSine(t) * Math.PI * 1.75;
      await dispatchMouse(cdp, 'mouseMoved', orbitCx + Math.cos(a) * orbitRx, orbitCy + Math.sin(a) * orbitRy);
    });
    const lastOrbitA = startAngle + Math.PI * 1.75;
    const lastOx = orbitCx + Math.cos(lastOrbitA) * orbitRx;
    const lastOy = orbitCy + Math.sin(lastOrbitA) * orbitRy;

    // =========================================================================
    // SCENE 2 (2.90s - 4.50s, 96f): Dramatic Slow Foil Rip -> Cross-Slash Drop!
    // =========================================================================
    const hit = (await getRect(cdp, '#hit')) || { left: 500, right: 780, width: 280, cy: 212 };
    const tearY = hit.cy;
    const tearStartX = hit.left + hit.width * 0.10;
    const tearMidX = hit.left + hit.width * 0.68;
    const tearEndX = hit.right + hit.width * 0.25;

    let dropSec = null;
    async function checkDrop() {
      if (dropSec !== null) return;
      const opened = await evalJSON(cdp, 'Boolean(document.querySelector("#hit")?.disabled)');
      if (opened) dropSec = frameCount / FPS;
    }

    await moveFrames(lastOx, lastOy, tearStartX, tearY, 14);
    const tearStartSec = frameCount / FPS;
    await dispatchMouse(cdp, 'mousePressed', tearStartX, tearY, { button: 'left', buttons: 1, clickCount: 1 });
    await stepFrames(66, async (_, t) => {
      const e = easeInOutCubic(t);
      await dispatchMouse(cdp, 'mouseMoved', tearStartX + (tearMidX - tearStartX) * e, tearY - 10 * e, { buttons: 1 });
      await checkDrop();
    });
    await stepFrames(18, async (_, t) => {
      const e = easeInOutSine(t);
      await dispatchMouse(cdp, 'mouseMoved', tearMidX + (tearEndX - tearMidX) * e, tearY - 10 - 16 * e, { buttons: 1 });
      await checkDrop();
    });
    await dispatchMouse(cdp, 'mouseReleased', tearEndX, tearY - 26, { button: 'left', buttons: 0, clickCount: 1 });
    await stepFrames(4, async () => { await checkDrop(); });
    if (dropSec === null) dropSec = frameCount / FPS;

    // =========================================================================
    // SCENE 3 (4.50s - 7.30s, 168f): Cross-Slash -> 5-Card 3D Orbit -> SP Finale
    // =========================================================================
    await stepFrames(164);

    // =========================================================================
    // SCENE 4 (7.30s - 10.60s, 198f): Silky 60Hz Holo Glaze Sweep across 5 Cards
    // =========================================================================
    const sweepBounds = await evalJSON(
      cdp,
      `(() => {
        const cards = Array.from(document.querySelectorAll('.card')).map(c => c.getBoundingClientRect()).filter(r => r.width > 40);
        if (!cards.length) return { x0: 180, x1: 1100, y: 345 };
        cards.sort((a, b) => a.left - b.left);
        return {
          x0: cards[0].left + cards[0].width * 0.35,
          x1: cards[cards.length - 1].right - cards[cards.length - 1].width * 0.35,
          y: cards[Math.floor(cards.length / 2)].top + cards[Math.floor(cards.length / 2)].height * 0.48
        };
      })()`
    );
    await dispatchMouse(cdp, 'mouseMoved', sweepBounds.x0, sweepBounds.y);
    await moveFrames(sweepBounds.x0, sweepBounds.y, sweepBounds.x1, sweepBounds.y, 162, { ease: easeInOutSine });
    await moveFrames(sweepBounds.x1, sweepBounds.y, CSS_WIDTH / 2, sweepBounds.y, 36, { ease: easeInOutSine });

    // =========================================================================
    // SCENE 5 (10.60s - 14.90s, 258f): WebGL2 3D Gallery -> CSM-01 MAKIMA Spin
    // =========================================================================
    await clickSelector(cdp, '#tab-gallery');
    await sleep(350); // Allow async card textures to upload cleanly to RTX 3060 WebGL2
    await stepFrames(34);

    // Smooth 60Hz 3D drag showcasing 流麻 micro-sequins + mosaic holo foil
    await dispatchMouse(cdp, 'mousePressed', 640, 360, { button: 'left', buttons: 1, clickCount: 1 });
    await moveFrames(640, 360, 845, 295, 58, { buttons: 1, ease: easeInOutSine });
    await moveFrames(845, 295, 435, 415, 96, { buttons: 1, ease: easeInOutSine });
    await moveFrames(435, 415, 640, 355, 48, { buttons: 1, ease: easeInOutSine });
    await dispatchMouse(cdp, 'mouseReleased', 640, 355, { button: 'left', buttons: 0, clickCount: 1 });
    await stepFrames(22);

    // =========================================================================
    // SCENE 6 (14.90s - 19.70s, 288f): Showcase Flip (MAKIMA VEIL SP, DENJI UR, AKI SSR)
    // =========================================================================
    for (const idx of [1, 2, 5]) {
      await clickSelector(cdp, `.dock-card:nth-child(${idx + 1})`);
      await sleep(220); // Ensure WebGL2 art + material map texture finishes decoding
      await stepFrames(96, async (_, t) => {
        const angle = t * Math.PI * 2;
        const px = 640 + Math.sin(angle) * 230;
        const py = 350 + Math.sin(angle * 2) * 85;
        await dispatchMouse(cdp, 'mouseMoved', px, py);
      });
    }

    // =========================================================================
    // SCENE 7 (19.70s - 26.20s, 390f): REZE (UR) 3D Exploded Layer Craft Finale
    // =========================================================================
    await clickSelector(cdp, '.dock-card:nth-child(4)'); // CSM-04 REZE UR
    await sleep(220);
    await stepFrames(42, async (_, t) => {
      await dispatchMouse(cdp, 'mouseMoved', 640 + Math.sin(t * Math.PI) * 180, 345);
    });

    await clickSelector(cdp, '#btn-panel');
    await stepFrames(20);
    await clickSelector(cdp, '#btn-explode');
    await stepFrames(34);

    // Dramatic 3D drag orbit in Exploded Layer view
    await dispatchMouse(cdp, 'mousePressed', 640, 360, { button: 'left', buttons: 1, clickCount: 1 });
    await moveFrames(640, 360, 875, 290, 56, { buttons: 1, ease: easeInOutSine });
    await moveFrames(875, 290, 425, 420, 88, { buttons: 1, ease: easeInOutSine });
    await moveFrames(425, 420, 640, 355, 44, { buttons: 1, ease: easeInOutSine });
    await dispatchMouse(cdp, 'mouseReleased', 640, 355, { button: 'left', buttons: 0, clickCount: 1 });

    // Reassemble cleanly & hero closing hold
    await clickSelector(cdp, '#btn-explode');
    await stepFrames(18);
    await clickSelector(cdp, '#btn-panel');
    await stepFrames(88, async (_, t) => {
      const a = t * Math.PI * 1.25;
      await dispatchMouse(cdp, 'mouseMoved', 640 + Math.sin(a) * 140, 350 + Math.cos(a) * 45);
    });

    // Finalize ffmpeg stream cleanly
    ff.stdin.end();
    await ffDone;

    const totalSec = frameCount / FPS;
    const timingPath = path.resolve(OUT_MP4).replace(/\.mp4$/i, '.timing.json');
    await fs.writeFile(
      timingPath,
      JSON.stringify({ duration: totalSec, tearStart: tearStartSec, dropTime: dropSec, fps: FPS, frames: frameCount }, null, 2)
    );
    console.log(
      `DONE! 1080p60 showcase -> ${OUT_MP4} (${frameCount} exact frames = ${totalSec.toFixed(2)}s, drop=${dropSec.toFixed(3)}s, wall=${((Date.now() - wallStart) / 1000).toFixed(1)}s)`
    );
  } finally {
    try {
      ff.stdin.end();
    } catch {}
    cdp?.close();
    chrome.kill();
    await sleep(400);
    await fs.rm(tmpRoot, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
