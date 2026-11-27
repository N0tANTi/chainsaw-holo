/**
 * WebGL2 Real-Time Luxury Holographic Collector Card Engine (V2)
 *
 * Preserves 100% of curated original artwork while elevating tactile physical realism:
 * - 10-layer Z-axis brushed-metal collector slab edge with dual-tone chamfer sheen
 * - Smart per-image 4-channel Material Map (`depth`, `foilZone`, `accentHotFoil`, `inkEmboss`)
 * - Smooth relief parallax mapping inside the acrylic slab (zero edge tearing)
 * - 4 tailored luxury physical foil finishes:
 *     0: PRISM MOSAIC  (45° diamond micro-cells + directional light-band bloom)
 *     1: PEARL SILK    (champagne-pearl museum iridescence + silk micro-wave)
 *     2: LASER PRISM   (crisscrossing diagonal holographic laser streaks + cosmos specks)
 *     3: BRUSHED METAL (anisotropic brushed cold-foil + micro halftone etch)
 * - Independent Quicksand Glitter (流麻) depth interlayer (~350 3D normal-lit micro-sequins)
 * - Spot-UV raised ink linework emboss (Sobel gradient normal + dynamic light dot)
 * - Hot-foil accent flare on eyes, metal blades, chains, and splatters
 * - Tactile cold-foil micro-grain, dual studio acrylic window glaze, chamfer rim & 4-pt stars
 */

const VERT_SRC = `#version 300 es
precision highp float;

in vec2 aPos;
in vec2 aUv;

uniform mat4 uMVP;
uniform float uZOffset;
uniform float uScaleXY;

out vec2 vUv;

void main() {
  vec3 pos = vec3(aPos * uScaleXY, uZOffset);
  vUv = aUv;
  gl_Position = uMVP * vec4(pos, 1.0);
}
`;

const EDGE_FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;

uniform vec2 uTilt;
uniform float uSliceFrac;
uniform float uCornerR;
uniform vec3 uEdgeTint;
uniform float uIsPearl;

out vec4 fragColor;

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(1.0, 1.4);
  float d = sdRoundBox(p, vec2(0.5, 0.7), uCornerR);
  float aa = fwidth(d) * 1.15 + 0.0014;
  float alpha = 1.0 - smoothstep(-aa, aa, d);
  if (alpha < 0.01) discard;

  // Fine horizontal anisotropic metallic brushing
  float brush = sin(vUv.y * 680.0 + uSliceFrac * 22.0) * 0.5 + 0.5;
  float micro = fract(sin(dot(floor(vUv * vec2(180.0, 520.0)), vec2(12.9898, 78.233))) * 43758.5453);
  float grain = mix(0.86, 1.10, brush * 0.65 + micro * 0.35);

  vec2 edgeDir = normalize(p + 1e-4);
  vec2 lightDir = normalize(vec2(-0.55 - uTilt.x * 1.45, -0.65 + uTilt.y * 1.45));
  float rimCatch = pow(max(dot(edgeDir, lightDir), 0.0), 2.0);
  float sweep = exp(-pow((vUv.x * 0.6 + vUv.y * 0.8 - 0.65 + uTilt.x * 0.95 - uTilt.y * 0.65) * 4.8, 2.0));

  vec3 baseDark = vec3(0.10, 0.095, 0.115) * grain;
  vec3 basePearl = vec3(0.68, 0.62, 0.58) * grain;
  vec3 baseMetal = mix(baseDark, basePearl, uIsPearl);
  vec3 tinted = mix(baseMetal, uEdgeTint * mix(0.55, 0.85, uIsPearl), 0.34);

  vec3 spec = vec3(1.0, 0.96, 0.91) * (rimCatch * 0.95 + sweep * 0.62) * (1.0 - uSliceFrac * 0.28);
  // Subtle metallic bevel highlight right near the middle slices for CNC machined feel
  float coreRidge = exp(-pow((uSliceFrac - 0.32) * 5.0, 2.0)) * 0.16;
  float depthShade = mix(1.0, 0.46, uSliceFrac);
  vec3 col = (tinted + spec + uEdgeTint * coreRidge) * depthShade;

  fragColor = vec4(clamp(col, 0.0, 1.0), alpha);
}
`;

const CARD_FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;

uniform sampler2D uArtTex;
uniform sampler2D uMatTex;       // R:depth, G:foilZone, B:accentFoil, A:inkEmboss
uniform sampler2D uFrameTex;
uniform sampler2D uFrameMaskTex; // R:opacity, G:armorFoil, B:bezel, A:hotFoilText

uniform vec2 uTilt;
uniform vec3 uViewLocal;
uniform float uTime;
uniform float uCornerR;

uniform float uHolo;
uniform float uGlitter;
uniform float uRelief;
uniform float uEmboss;
uniform float uMosaicScale;
uniform int uFinish;       // 0:mosaic, 1:silk, 2:laser, 3:brushed
uniform int uLayerFilter;  // -1:composite, 0:art+foil, 1:glitter+emboss, 2:frame
uniform float uIsPearl;

uniform vec3 uAccent;
uniform vec3 uGlitterA;
uniform vec3 uGlitterB;
uniform vec2 uFocal;

out vec4 fragColor;

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

vec2 hash22(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453123);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Rich, refined optical thin-film rainbow spectrum (less neon-cheap, more jewel-like)
vec3 spectral(float t) {
  vec3 a = vec3(0.54, 0.51, 0.55);
  vec3 b = vec3(0.46, 0.45, 0.43);
  vec3 c = vec3(1.0, 1.0, 1.0);
  vec3 d = vec3(0.03, 0.35, 0.68);
  return clamp(a + b * cos(6.28318 * (c * t + d)), 0.0, 1.0);
}

// Pearlescent champagne / ivory / rose luxury spectrum for PEARL SILK finish
vec3 pearlSpectral(float t) {
  vec3 s = spectral(t);
  return mix(vec3(0.98, 0.91, 0.82), s, 0.46);
}

// Finish 0: 45° Diamond Mosaic Prism Foil (CSM-03 // MAKIMA signature)
vec3 finishMosaic(vec2 uv, vec2 tilt, float scale) {
  vec2 p = vec2(uv.x, uv.y * 1.4);
  mat2 rot = mat2(0.7071, -0.7071, 0.7071, 0.7071);
  vec2 rp = rot * p * scale;
  vec2 id = floor(rp);
  vec2 f = fract(rp) - 0.5;

  float r1 = hash21(id);
  float r2 = hash21(id + 29.3);
  float cellDist = max(abs(f.x), abs(f.y));
  float cellMask = smoothstep(0.50, 0.22, cellDist);

  float phase = dot(uv, vec2(1.7, 1.15)) + tilt.x * 2.6 - tilt.y * 2.0 + r1 * 0.38;
  float flash = pow(max(0.0, cos(tilt.x * 5.0 + tilt.y * 3.8 + r1 * 6.28318 + dot(uv, vec2(3.8, -2.9)))), 3.2);

  // Subtle fine micro-silk underneath the diamonds
  float silk = sin((uv.x * 190.0 + uv.y * 220.0) + tilt.x * 20.0) * 0.5 + 0.5;
  return spectral(phase) * (mix(0.24, 1.25, flash) * (0.65 + 0.35 * r2) * cellMask + silk * 0.14);
}

// Finish 1: Museum Pearl Silk Iridescence (soft luminous flow + micro sheen)
vec3 finishPearlSilk(vec2 uv, vec2 tilt, vec2 focal) {
  vec2 d = (uv - focal) * vec2(1.0, 1.4);
  float ang = atan(d.y, d.x);
  float rad = length(d);

  float wave1 = sin(uv.x * 16.0 + sin(uv.y * 11.0 + tilt.x * 4.5) + tilt.y * 3.5) * 0.5 + 0.5;
  float fineSilk = sin((uv.x * 220.0 - uv.y * 180.0) + tilt.x * 24.0 - tilt.y * 18.0) * 0.5 + 0.5;
  float haloWave = sin(ang * 14.0 + tilt.x * 6.0) * 0.5 + 0.5;
  float haloEnv = exp(-rad * 1.45);

  float phase = dot(uv, vec2(1.3, 1.1)) + tilt.x * 2.0 - tilt.y * 1.6 + wave1 * 0.24;
  vec3 col = pearlSpectral(phase);
  return col * (0.35 + 0.45 * wave1 + 0.25 * fineSilk + haloWave * haloEnv * 0.35);
}

// Finish 2: Diagonal Laser Prism + Cosmos Specks (CSM-06 // REZE signature)
vec3 finishLaserPrism(vec2 uv, vec2 tilt, vec2 focal) {
  // Crisscrossing luminous prism beams that slide across card as you tilt
  float b1 = pow(max(0.0, cos((uv.x * 5.2 + uv.y * 4.6) * 3.14159 + tilt.x * 11.0 - tilt.y * 7.0)), 10.0);
  float b2 = pow(max(0.0, cos((uv.x * 4.4 - uv.y * 5.4) * 3.14159 - tilt.x * 9.5 - tilt.y * 8.5)), 12.0);
  float b3 = pow(max(0.0, cos((uv.x * 2.6 + uv.y * 6.8) * 3.14159 + tilt.x * 6.0 + tilt.y * 10.0)), 16.0);

  vec2 d = (uv - focal) * vec2(1.0, 1.4);
  float radial = (sin(atan(d.y, d.x) * 20.0 + tilt.x * 7.0) * 0.5 + 0.5) * exp(-length(d) * 1.4);

  // Cosmos bokeh micro-holo dots
  vec2 cGrid = floor(uv * vec2(28.0, 39.0));
  vec2 cF = fract(uv * vec2(28.0, 39.0)) - 0.5;
  vec2 rnd = hash22(cGrid) * 0.45 - 0.225;
  float dotMask = smoothstep(0.17, 0.04, length(cF - rnd)) * step(0.52, hash21(cGrid + 13.7));
  float dotTwinkle = 0.35 + 0.65 * pow(max(0.0, cos(hash21(cGrid) * 6.28318 + tilt.x * 7.0 + tilt.y * 6.0)), 2.0);

  vec3 beamCol =
    spectral(uv.x * 1.4 + tilt.x * 2.4) * b1 * 0.95 +
    spectral(uv.y * 1.5 - tilt.y * 2.4 + 0.33) * b2 * 0.85 +
    mix(vec3(1.0, 0.95, 0.88), spectral(uv.x + uv.y + tilt.x * 2.0), 0.55) * b3 * 0.75;

  vec3 cosmosCol = spectral(hash21(cGrid + 4.1) + tilt.x * 2.0) * dotMask * dotTwinkle * 0.9;
  return beamCol + cosmosCol + spectral(dot(uv, vec2(1.5, 1.2)) + tilt.x * 2.2) * (0.18 + radial * 0.38);
}

// Finish 3: Anisotropic Brushed Cold-Foil + Halftone Micro-Etch (CSM-07 // CHAINSAW VS KATANA signature)
vec3 finishBrushedFoil(vec2 uv, vec2 tilt) {
  // Fine metallic brushed streaks + subtle graphic-novel micro-etch
  float brushH = sin(uv.y * 460.0 + sin(uv.x * 18.0) * 1.5) * 0.5 + 0.5;
  float brushD = sin((uv.x * 260.0 + uv.y * 260.0) + tilt.x * 18.0) * 0.5 + 0.5;

  // Fine graphic halftone micro-dots
  vec2 g = fract(uv * vec2(68.0, 95.0)) - 0.5;
  float halftone = smoothstep(0.34, 0.16, length(g));

  float band1 = exp(-pow((uv.x * 0.8 + uv.y * 0.6 - 0.7 + uTilt.x * 1.15 - uTilt.y * 0.8) * 3.8, 2.0));
  float band2 = exp(-pow((uv.x * 0.5 - uv.y * 0.7 + 0.15 - uTilt.x * 0.95) * 4.5, 2.0));

  vec3 warmMetal = mix(vec3(0.95, 0.88, 0.76), spectral(uv.x * 1.2 + uv.y * 0.9 + tilt.x * 2.2), 0.42);
  float tex = (0.55 + 0.45 * brushH) * (0.75 + 0.25 * brushD) * (0.82 + 0.18 * halftone);
  return warmMetal * tex * (0.28 + band1 * 0.95 + band2 * 0.55);
}

// Quicksand Glitter (流麻): 2 floating depth planes of fine pearl dust + ~350 3D normal-lit sequins
vec3 quicksandGlitter(vec2 uv, vec2 parallaxVec, vec2 tilt, vec3 viewDir, vec3 lightDir, float time) {
  vec3 accum = vec3(0.0);
  for (int layer = 0; layer < 2; layer++) {
    float lf = float(layer);
    float depth = mix(0.036, 0.018, lf);
    vec2 pUv = uv + parallaxVec * depth;

    vec2 flow = vec2(
      sin(time * (0.32 + lf * 0.16) + pUv.y * 4.2 + tilt.x * 2.2) * 0.009 + tilt.x * (0.026 - lf * 0.008),
      cos(time * (0.26 + lf * 0.14) + pUv.x * 3.6 - tilt.y * 2.2) * 0.008 - tilt.y * (0.022 - lf * 0.006)
    );
    vec2 gUv = (pUv + flow) * vec2(1.0, 1.4);

    // Fine pearlescent quicksand dust
    float wave = sin(gUv.x * 16.0 + sin(gUv.y * 11.0 + time * 0.5)) * 0.5 + 0.5;
    vec2 fineCell = floor(gUv * (135.0 + lf * 45.0));
    float dRand = hash21(fineCell + lf * 19.1);
    float dSpark = pow(max(0.0, sin(dRand * 42.0 + tilt.x * 8.5 + tilt.y * 7.0 + time * 1.1)), 15.0);
    accum += mix(uGlitterA, uGlitterB, hash21(fineCell + 7.4)) * dSpark * (0.26 + 0.44 * wave) * 0.52;

    // 3D Micro-Sequins with independent deterministic 3D normals
    float gridScale = mix(16.0, 23.0, lf);
    vec2 cellId = floor(gUv * gridScale);
    vec2 cellF = fract(gUv * gridScale);
    vec2 rnd = hash22(cellId + lf * 43.1);
    float exists = step(0.36, hash21(cellId + lf * 91.7));

    vec2 center = vec2(0.22) + rnd * 0.56;
    float radius = mix(0.055, 0.115, hash21(cellId + 5.1)) * (1.0 - lf * 0.15);
    float flake = smoothstep(radius, radius * 0.30, length(cellF - center)) * exists;

    if (flake > 0.001) {
      vec2 nRnd = hash22(cellId + 71.4 + lf * 13.0) * 2.0 - 1.0;
      vec3 flakeN = normalize(vec3(nRnd.x * 0.72, nRnd.y * 0.72, 1.0));
      vec3 H = normalize(lightDir + viewDir);
      float spec = pow(max(dot(flakeN, H), 0.0), 38.0);
      float soft = 0.06 + 0.14 * pow(max(dot(flakeN, H), 0.0), 4.0);

      vec3 tint = mix(uGlitterA, uGlitterB, hash21(cellId + 19.8));
      vec3 seqCol = mix(tint, spectral(rnd.x + tilt.x * 2.2 - tilt.y * 1.6), 0.36);
      accum += (seqCol * soft + mix(seqCol, vec3(1.0), 0.7) * spec * 1.85) * flake;
    }
  }
  return accum;
}

float crossStar(vec2 uv, vec2 pos, float size, float intensity) {
  vec2 d = (uv - pos) * vec2(1.0, 1.4);
  float r = length(d);
  if (r > size * 2.3) return 0.0;
  float core = exp(-r * r / (size * size * 0.04));
  float horiz = exp(-abs(d.y) / (size * 0.04)) * exp(-abs(d.x) / (size * 0.62));
  float vert = exp(-abs(d.x) / (size * 0.04)) * exp(-abs(d.y) / (size * 0.62));
  return (core * 1.15 + (horiz + vert) * 0.72) * intensity;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(1.0, 1.4);
  float d = sdRoundBox(p, vec2(0.5, 0.7), uCornerR);
  float aa = fwidth(d) * 1.15 + 0.0014;
  float cardAlpha = 1.0 - smoothstep(-aa, aa, d);
  if (cardAlpha < 0.01) discard;

  vec3 V = normalize(uViewLocal);
  vec2 parallaxVec = clamp(V.xy / max(V.z, 0.45), vec2(-0.46), vec2(0.46)) * uRelief;
  vec3 L = normalize(vec3(-0.38 - uTilt.x * 1.55, -0.45 + uTilt.y * 1.55, 1.18));
  vec3 H = normalize(L + V);

  // Diagonal specular sweep bands
  float sweepCoord = vUv.x * 0.72 + vUv.y * 0.68 - 0.68 + uTilt.x * 1.08 - uTilt.y * 0.78;
  float holoBroad = exp(-pow(sweepCoord * 2.05, 2.0));
  float holoCounter = exp(-pow((vUv.x * 0.62 - vUv.y * 0.58 - 0.06 - uTilt.x * 0.90 - uTilt.y * 0.68) * 2.35, 2.0));
  float glassSweep = exp(-pow(sweepCoord * 5.8, 2.0));
  float thinSweep = exp(-pow((sweepCoord + 0.14) * 12.5, 2.0));

  // ---------- RELIEF PARALLAX SAMPLING (2-step refined parallax inside acrylic slab) ----------
  float baseDepth = texture(uMatTex, vUv).r;
  // Background (depth ~0) recesses slightly (+), foreground subject (depth ~1) pops forward (-)
  vec2 uvStep1 = clamp(vUv + parallaxVec * ((0.42 - baseDepth) * 0.036), vec2(0.004), vec2(0.996));
  vec4 mat = texture(uMatTex, uvStep1);
  vec2 uvArt = clamp(vUv + parallaxVec * ((0.42 - mat.r) * 0.038), vec2(0.004), vec2(0.996));

  vec3 artCol = texture(uArtTex, uvArt).rgb;
  mat = texture(uMatTex, uvArt);
  float depth = mat.r;
  float foilZone = mat.g;
  float accentFoil = mat.b;
  float inkEmbossMask = mat.a;

  // ---------- SOFT 3D VOLUME SHADING FROM SMOOTH DEPTH MAP (never muddy: >= 0.92) ----------
  vec2 texel = vec2(1.0 / 1000.0, 1.0 / 1400.0);
  float dL = texture(uMatTex, clamp(uvArt - vec2(texel.x * 6.0, 0.0), 0.0, 1.0)).r;
  float dR = texture(uMatTex, clamp(uvArt + vec2(texel.x * 6.0, 0.0), 0.0, 1.0)).r;
  float dU = texture(uMatTex, clamp(uvArt - vec2(0.0, texel.y * 6.0), 0.0, 1.0)).r;
  float dD = texture(uMatTex, clamp(uvArt + vec2(0.0, texel.y * 6.0), 0.0, 1.0)).r;
  vec3 volN = normalize(vec3((dL - dR) * 1.9 * uRelief, (dU - dD) * 1.9 * uRelief, 1.0));
  float halfLambert = clamp(0.92 + 0.15 * max(dot(volN, L), 0.0), 0.92, 1.08);

  // ---------- REAL-TIME SOBEL SPOT-UV INK MICRO-EMBOSS ----------
  float lTL = luma(texture(uArtTex, uvArt + vec2(-texel.x, -texel.y) * 1.3).rgb);
  float lTC = luma(texture(uArtTex, uvArt + vec2(0.0, -texel.y) * 1.3).rgb);
  float lTR = luma(texture(uArtTex, uvArt + vec2(texel.x, -texel.y) * 1.3).rgb);
  float lML = luma(texture(uArtTex, uvArt + vec2(-texel.x, 0.0) * 1.3).rgb);
  float lMR = luma(texture(uArtTex, uvArt + vec2(texel.x, 0.0) * 1.3).rgb);
  float lBL = luma(texture(uArtTex, uvArt + vec2(-texel.x, texel.y) * 1.3).rgb);
  float lBC = luma(texture(uArtTex, uvArt + vec2(0.0, texel.y) * 1.3).rgb);
  float lBR = luma(texture(uArtTex, uvArt + vec2(texel.x, texel.y) * 1.3).rgb);
  float gx = (lTR + 2.0 * lMR + lBR) - (lTL + 2.0 * lML + lBL);
  float gy = (lBL + 2.0 * lBC + lBR) - (lTL + 2.0 * lTC + lTR);

  vec3 embossN = normalize(vec3(-gx * 3.6 * uEmboss, -gy * 3.6 * uEmboss, 1.0));
  float inkSpec = pow(max(dot(embossN, H), 0.0), 20.0) * inkEmbossMask * uEmboss;

  // ---------- SELECTABLE LUXURY FOIL FINISH (zoned cleanly via foilZone + directional light window) ----------
  vec3 foilPattern = vec3(0.0);
  if (uFinish == 0) {
    foilPattern = finishMosaic(uvArt, uTilt, uMosaicScale);
  } else if (uFinish == 1) {
    foilPattern = finishPearlSilk(uvArt, uTilt, uFocal);
  } else if (uFinish == 2) {
    foilPattern = finishLaserPrism(uvArt, uTilt, uFocal);
  } else {
    foilPattern = finishBrushedFoil(uvArt, uTilt);
  }

  // Subtle physical cold-foil metallic micro-grain (gives museum physical print texture!)
  float foilGrain = (hash21(floor(uvArt * vec2(420.0, 588.0))) - 0.5) * 0.045;

  float artLuma = luma(artCol);
  // Protect pure bright whites/faces from neon washout while letting foil shine richly on dark/mid zones & flat backdrops
  float lumaGrace = mix(1.0, 0.42, smoothstep(0.62, 0.96, artLuma));
  float holoWindow = 0.14 + 0.72 * holoBroad + 0.34 * holoCounter;
  float tiltEnergy = clamp(length(uTilt) * 1.55, 0.30, 1.0);

  // Apply foil predominantly in foilZone (background/flat planes), with delicate whisper on subject shadows
  float zonedWeight = clamp(foilZone * 0.92 + smoothstep(0.28, 0.04, artLuma) * 0.28, 0.0, 1.0);
  vec3 foilContrib = foilPattern * zonedWeight * holoWindow * lumaGrace * uHolo * (0.40 + 0.50 * tiltEnergy);

  // Subtle color-dodge-like jewel sheen so holo integrates into the ink instead of sitting chalky on top
  vec3 artWithFoil = artCol * halfLambert + foilContrib * mix(vec3(0.55), artCol + 0.35, 0.55) + foilGrain * zonedWeight * holoBroad;

  // ---------- HOT-FOIL ACCENT FLARE (eyes, blades, chains, amber splatters) ----------
  float accentSpec = pow(max(dot(volN, H), 0.0), 14.0) * 0.50 + glassSweep * 0.88 + thinSweep * 0.40;
  vec3 hotFoilCol = mix(vec3(1.0, 0.90, 0.70), spectral(uvArt.x * 1.6 + uTilt.x * 2.5), 0.32);
  float whiteGuard = 1.0 - smoothstep(0.74, 0.96, artLuma) * 0.70;
  vec3 accentContrib = hotFoilCol * accentFoil * accentSpec * whiteGuard * (0.30 + 0.32 * uHolo);

  // ---------- SPOT-UV RAISED INK EMBOSS GLOSS ----------
  vec3 embossCol = mix(vec3(1.0, 0.96, 0.91), spectral(uvArt.x * 1.3 + uTilt.x * 2.2), 0.25)
    * inkSpec * whiteGuard * (0.38 + 0.58 * glassSweep);

  // ---------- QUICKSAND GLITTER (流麻) INTERLAYER (cleanly gated to background foilZone!) ----------
  vec3 glitterCol = vec3(0.0);
  if (uGlitter > 0.005) {
    float glitterMask = clamp(foilZone * 0.92 + 0.06, 0.0, 1.0) * (1.0 - smoothstep(0.78, 0.96, artLuma) * 0.55);
    glitterCol = quicksandGlitter(vUv, parallaxVec, uTilt, V, L, uTime) * uGlitter * glitterMask;
  }

  // ---------- CSM ARCHITECTURAL METALLIC FRAME ----------
  vec2 uvFrame = clamp(vUv - parallaxVec * 0.018, vec2(0.0), vec2(1.0));
  vec4 frameSample = texture(uFrameTex, uvFrame);
  vec4 fMask = texture(uFrameMaskTex, uvFrame);

  vec3 frameCol = frameSample.rgb;
  if (frameSample.a > 0.01) {
    float armorMask = fMask.g;
    float bezelMask = fMask.b;
    float hotTextMask = fMask.a * step(0.85, fMask.r) * step(0.85, fMask.g) * step(0.85, fMask.b);

    float frameBrush = sin(uvFrame.x * 420.0 + uvFrame.y * 160.0) * 0.5 + 0.5;
    float mSweep1 = exp(-pow((sweepCoord - 0.04) * 6.8, 2.0));
    float mSweep2 = exp(-pow((sweepCoord + 0.26) * 8.4, 2.0));

    vec3 armorSpec = mix(vec3(1.0, 0.92, 0.86), spectral(uvFrame.y * 1.5 + uTilt.x * 3.0), 0.28)
      * (mSweep1 * 0.90 + mSweep2 * 0.34) * armorMask * (0.85 + 0.30 * frameBrush);
    vec3 bezelSpec = mix(vec3(0.75, 0.78, 0.86), vec3(1.0, 0.96, 0.92), uIsPearl)
      * (mSweep1 * 0.26 + thinSweep * 0.16) * bezelMask * (0.72 + 0.28 * frameBrush);
    vec3 textSpec = mix(
      mix(vec3(1.0, 0.94, 0.76), spectral(uvFrame.x * 2.1 - uTilt.x * 3.0), 0.40) * (0.28 + mSweep1 * 1.15),
      vec3(0.45, 0.16, 0.12) * (0.12 + mSweep1 * 0.35),
      uIsPearl
    ) * hotTextMask;

    frameCol = frameCol * (0.94 + 0.12 * frameBrush) + armorSpec + bezelSpec * (1.0 - uIsPearl * 0.55) + textSpec;
  }

  // ---------- EXPLODED 3D INSPECTION MODE (3 Physical Craftsmanship Planes!) ----------
  if (uLayerFilter == 0) {
    fragColor = vec4(clamp(artWithFoil, 0.0, 1.0), cardAlpha);
    return;
  }
  if (uLayerFilter == 1) {
    vec3 fxPlane = glitterCol * 1.3 + embossCol * 1.4 + accentContrib * 1.2;
    float fxAlpha = clamp(luma(fxPlane) * 2.2, 0.0, 1.0) * cardAlpha;
    vec3 slab = mix(vec3(0.06, 0.04, 0.06), fxPlane, clamp(luma(fxPlane) * 2.4, 0.0, 1.0));
    fragColor = vec4(slab, max(fxAlpha, 0.14 * cardAlpha));
    return;
  }
  if (uLayerFilter == 2) {
    float fAlpha = frameSample.a * cardAlpha;
    if (fAlpha < 0.01) discard;
    fragColor = vec4(clamp(frameCol, 0.0, 1.0), fAlpha);
    return;
  }

  // ---------- STANDARD COMPOSITE ----------
  vec3 comp = artWithFoil + glitterCol + accentContrib + embossCol;
  // Soft highlight roll-off to keep bright silks, faces & skies creamy and natural
  comp = comp / (1.0 + max(vec3(0.0), comp - 0.88) * 0.48);
  comp = mix(comp, frameCol, frameSample.a);

  // ---------- CLEAR COAT ACRYLIC GLAZE, CHAMFER RIM & 4-PT SPARKLES ----------
  float brightProtect = 1.0 - smoothstep(0.58, 0.94, luma(comp)) * 0.65;
  comp += vec3(1.0, 0.97, 0.94) * (glassSweep * 0.11 + thinSweep * 0.08) * brightProtect;

  // Crisp angle-reactive chamfered bevel highlight along the card perimeter
  float bevelBand = smoothstep(-0.020, -0.004, d) * (1.0 - smoothstep(-0.003, 0.001, d));
  vec2 rimDir = normalize(p + 1e-4);
  float rimLight = pow(max(dot(rimDir, normalize(L.xy)), 0.0), 1.9);
  float rimOppo = pow(max(dot(rimDir, -normalize(L.xy)), 0.0), 3.4) * 0.30;
  vec3 bevelCol = mix(vec3(1.0, 0.97, 0.93), spectral(dot(vUv, vec2(1.4, 1.8)) + uTilt.x * 2.8), 0.30);
  comp += bevelCol * bevelBand * (0.22 + rimLight * 1.05 + rimOppo);

  // Delicate 4-point cross sparkles triggered along the light sweep
  float starSum = 0.0;
  vec2 starPts[4];
  starPts[0] = uFocal;
  starPts[1] = vec2(0.09, 0.07);
  starPts[2] = vec2(0.91, 0.08);
  starPts[3] = vec2(0.89, 0.91);
  for (int i = 0; i < 4; i++) {
    vec2 sp = starPts[i];
    float sc = sp.x * 0.72 + sp.y * 0.68 - 0.68 + uTilt.x * 1.08 - uTilt.y * 0.78;
    float trig = exp(-pow(sc * 4.5, 2.0)) * (0.55 + 0.45 * sin(uTime * 2.4 + float(i) * 1.9));
    starSum += crossStar(vUv, sp, 0.048 + 0.012 * float(i % 2), trig * 0.85);
  }
  comp += vec3(1.0, 0.96, 0.88) * starSum * (0.35 + 0.55 * uHolo);

  // Subtle top studio edge sheen
  comp += vec3(1.0, 0.97, 0.95) * smoothstep(0.14, 0.0, vUv.y) * 0.055 * brightProtect;

  fragColor = vec4(clamp(comp, 0.0, 1.0), cardAlpha);
}
`;

function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1.0 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function mat4Multiply(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0] +
        a[1 * 4 + r] * b[c * 4 + 1] +
        a[2 * 4 + r] * b[c * 4 + 2] +
        a[3 * 4 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

function mat4Transform(tx, ty, tz, rx, ry, rz) {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);

  const r00 = cz * cy;
  const r01 = cz * sy * sx - sz * cx;
  const r02 = cz * sy * cx + sz * sx;
  const r10 = sz * cy;
  const r11 = sz * sy * sx + cz * cx;
  const r12 = sz * sy * cx - cz * sx;
  const r20 = -sy;
  const r21 = cy * sx;
  const r22 = cy * cx;

  return new Float32Array([
    r00, r10, r20, 0,
    r01, r11, r21, 0,
    r02, r12, r22, 0,
    tx, ty, tz, 1,
  ]);
}

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`Shader compile error: ${info}`);
  }
  return sh;
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(prog);
    gl.deleteProgram(prog);
    throw new Error(`Program link error: ${info}`);
  }
  return prog;
}

function createTextureFromSource(gl, source, { mipmap = true } = {}) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (mipmap) {
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  } else {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  }
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return tex;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

export class HoloCardEngine {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL2 is not supported in this browser.');
    this.gl = gl;

    this.edgeProg = createProgram(gl, VERT_SRC, EDGE_FRAG_SRC);
    this.cardProg = createProgram(gl, VERT_SRC, CARD_FRAG_SRC);
    this.texCache = new Map();
    this.card = null;
    this.activeTextures = null;
    this.ready = false;

    this._initQuad();
    this._cacheUniforms();
  }

  _initQuad() {
    const gl = this.gl;
    const verts = new Float32Array([
      -0.5,  0.7, 0.0, 0.0,
       0.5,  0.7, 1.0, 0.0,
      -0.5, -0.7, 0.0, 1.0,
       0.5, -0.7, 1.0, 1.0,
    ]);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

    for (const prog of [this.edgeProg, this.cardProg]) {
      const locPos = gl.getAttribLocation(prog, 'aPos');
      const locUv = gl.getAttribLocation(prog, 'aUv');
      if (locPos >= 0) {
        gl.enableVertexAttribArray(locPos);
        gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 16, 0);
      }
      if (locUv >= 0) {
        gl.enableVertexAttribArray(locUv);
        gl.vertexAttribPointer(locUv, 2, gl.FLOAT, false, 16, 8);
      }
    }
    gl.bindVertexArray(null);
  }

  _cacheUniforms() {
    const gl = this.gl;
    const getLocs = (prog, names) =>
      Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)]));

    this.uEdge = getLocs(this.edgeProg, [
      'uMVP', 'uZOffset', 'uScaleXY', 'uTilt', 'uSliceFrac', 'uCornerR', 'uEdgeTint', 'uIsPearl',
    ]);
    this.uCard = getLocs(this.cardProg, [
      'uMVP', 'uZOffset', 'uScaleXY',
      'uArtTex', 'uMatTex', 'uFrameTex', 'uFrameMaskTex',
      'uTilt', 'uViewLocal', 'uTime', 'uCornerR',
      'uHolo', 'uGlitter', 'uRelief', 'uEmboss',
      'uMosaicScale', 'uFinish', 'uLayerFilter', 'uIsPearl',
      'uAccent', 'uGlitterA', 'uGlitterB', 'uFocal',
    ]);
  }

  async loadCard(card, frameTextures) {
    if (this.texCache.has(card.id)) {
      this.activeTextures = this.texCache.get(card.id);
      this.card = card;
      this.ready = true;
      return;
    }

    const [artImg, matImg] = await Promise.all([
      loadImage(card.art),
      loadImage(card.mat),
    ]);

    const gl = this.gl;
    const bundle = {
      art: createTextureFromSource(gl, artImg),
      mat: createTextureFromSource(gl, matImg, { mipmap: false }),
      frame: createTextureFromSource(gl, frameTextures.colorCanvas),
      frameMask: createTextureFromSource(gl, frameTextures.maskCanvas, { mipmap: false }),
    };
    this.texCache.set(card.id, bundle);
    this.activeTextures = bundle;
    this.card = card;
    this.ready = true;
  }

  resize(width, height, dpr = Math.min(window.devicePixelRatio || 1, 2)) {
    const w = Math.max(1, Math.round(width * dpr));
    const h = Math.max(1, Math.round(height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, w, h);
  }

  render({
    rotX = 0,
    rotY = 0,
    rotZ = 0,
    floatY = 0,
    offsetY = 0.06,
    time = 0,
    holo = 0.9,
    glitter = 0.8,
    relief = 1.0,
    emboss = 1.0,
    finish = 0,
    explode = 0,
  }) {
    if (!this.ready || !this.card || !this.activeTextures) return;
    const gl = this.gl;
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);

    // Frame slightly above the bottom thumbnail dock with generous cinema breathing room
    const camZ = aspect < 0.85 ? 2.85 / Math.max(aspect, 0.52) : 3.45;
    const proj = mat4Perspective((34 * Math.PI) / 180, aspect, 0.1, 20.0);
    const model = mat4Transform(0, floatY + offsetY, -camZ, rotX, rotY, rotZ);
    const mvp = mat4Multiply(proj, model);

    const vx = model[2];
    const vy = model[6];
    const vz = model[10];
    const vLen = Math.hypot(vx, vy, vz) || 1;
    const viewLocal = [vx / vLen, vy / vLen, vz / vLen];

    const cornerR = 0.040;
    const isPearl = this.card.frameTheme === 'pearl' ? 1.0 : 0.0;
    const { palette, defaults } = this.card;
    const hex = palette.accent;
    const accentRgb = [
      parseInt(hex.slice(1, 3), 16) / 255,
      parseInt(hex.slice(3, 5), 16) / 255,
      parseInt(hex.slice(5, 7), 16) / 255,
    ];

    gl.bindVertexArray(this.vao);

    // 1. 10 Z-axis brushed-metal slab slices
    if (explode < 0.04) {
      gl.useProgram(this.edgeProg);
      gl.uniformMatrix4fv(this.uEdge.uMVP, false, mvp);
      gl.uniform2f(this.uEdge.uTilt, rotY, rotX);
      gl.uniform1f(this.uEdge.uCornerR, cornerR);
      gl.uniform3fv(this.uEdge.uEdgeTint, palette.edgeTint);
      gl.uniform1f(this.uEdge.uIsPearl, isPearl);

      const slices = 10;
      const totalDepth = 0.040;
      for (let i = slices; i >= 1; i--) {
        const frac = i / slices;
        gl.uniform1f(this.uEdge.uZOffset, -frac * totalDepth);
        gl.uniform1f(this.uEdge.uScaleXY, 1.0 - frac * 0.0022);
        gl.uniform1f(this.uEdge.uSliceFrac, frac);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }

    // 2. Front face master luxury foil shader
    gl.useProgram(this.cardProg);
    const texList = [
      ['art', this.uCard.uArtTex, 0],
      ['mat', this.uCard.uMatTex, 1],
      ['frame', this.uCard.uFrameTex, 2],
      ['frameMask', this.uCard.uFrameMaskTex, 3],
    ];
    for (const [k, loc, unit] of texList) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, this.activeTextures[k]);
      gl.uniform1i(loc, unit);
    }

    gl.uniformMatrix4fv(this.uCard.uMVP, false, mvp);
    gl.uniform1f(this.uCard.uScaleXY, 1.0);
    gl.uniform2f(this.uCard.uTilt, rotY, rotX);
    gl.uniform3fv(this.uCard.uViewLocal, viewLocal);
    gl.uniform1f(this.uCard.uTime, time);
    gl.uniform1f(this.uCard.uCornerR, cornerR);
    gl.uniform1f(this.uCard.uHolo, holo);
    gl.uniform1f(this.uCard.uGlitter, glitter);
    gl.uniform1f(this.uCard.uRelief, relief * (1.0 - explode * 0.8));
    gl.uniform1f(this.uCard.uEmboss, emboss);
    gl.uniform1f(this.uCard.uMosaicScale, defaults.mosaicScale || 36.0);
    gl.uniform1i(this.uCard.uFinish, finish);
    gl.uniform1f(this.uCard.uIsPearl, isPearl);
    gl.uniform3fv(this.uCard.uAccent, accentRgb);
    gl.uniform3fv(this.uCard.uGlitterA, palette.glitterA);
    gl.uniform3fv(this.uCard.uGlitterB, palette.glitterB);
    gl.uniform2fv(this.uCard.uFocal, defaults.focal || [0.5, 0.3]);

    if (explode < 0.04) {
      gl.uniform1f(this.uCard.uZOffset, 0.0);
      gl.uniform1i(this.uCard.uLayerFilter, -1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else {
      const spread = explode * 0.25;
      const planes = [
        { filter: 0, z: -spread * 1.15 }, // Artwork + Zoned Holographic Foil
        { filter: 1, z:  0.0 },           // Quicksand Glitter + Spot-UV Emboss + Hot-Foil
        { filter: 2, z:  spread * 1.15 }, // CSM Architectural Metallic Frame
      ];
      for (const pl of planes) {
        gl.uniform1f(this.uCard.uZOffset, pl.z);
        gl.uniform1i(this.uCard.uLayerFilter, pl.filter);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }

    gl.bindVertexArray(null);
  }
}
