"""
Process curated single-image Chainsaw Man artworks into:
  1. `<id>-art.png`   (1000x1400 crisp 5:7 cover-cropped original artwork — 100% preserved)
  2. `<id>-thumb.jpg` (160x224 lightweight thumbnail for the gallery dock)
  3. `<id>-mat.png`   (1000x1400 4-channel smart material & relief map):
       R = smooth pseudo-depth / relief map (subject prominence + detail density)
       G = smart background / foil-zone mask (border-affinity + low-variance + skin protection)
       B = metallic / accent hot-foil hotspot mask (eyes, blades, chains, glowing accents)
       A = crisp Sobel ink linework emboss mask (spot-UV raised ink varnish)

Zero cv2 dependency — pure Pillow + NumPy.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

UPLOAD_DIR = Path(r"C:\Users\c'f'g'h\.gemini\antigravity\brain\a32d1475-6d31-4950-81ed-97296bcbcfde\.user_uploaded")
OUT_DIR = Path(r"d:\antigravity\game\chainsaw-holo\assets\cards")
OUT_DIR.mkdir(parents=True, exist_ok=True)

TARGET_W, TARGET_H = 1000, 1400


def gblur(arr: np.ndarray, radius: float) -> np.ndarray:
    img = Image.fromarray(np.clip(arr * 255.0, 0, 255).astype(np.uint8), mode="L")
    img = img.filter(ImageFilter.GaussianBlur(radius=radius))
    return np.asarray(img, dtype=np.float32) / 255.0


def rgb_to_hsv(rgb: np.ndarray):
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    cmax = np.maximum(np.maximum(r, g), b)
    cmin = np.minimum(np.minimum(r, g), b)
    delta = cmax - cmin + 1e-6

    h = np.zeros_like(cmax)
    mask_r = (cmax == r)
    mask_g = (cmax == g) & (~mask_r)
    mask_b = (~mask_r) & (~mask_g)

    h[mask_r] = ((g[mask_r] - b[mask_r]) / delta[mask_r]) % 6.0
    h[mask_g] = ((b[mask_g] - r[mask_g]) / delta[mask_g]) + 2.0
    h[mask_b] = ((r[mask_b] - g[mask_b]) / delta[mask_b]) + 4.0
    h = (h / 6.0) % 1.0
    s = np.where(cmax > 1e-5, (cmax - cmin) / (cmax + 1e-6), 0.0)
    v = cmax
    return h, s, v


def sobel_mag(gray: np.ndarray) -> np.ndarray:
    p = np.pad(gray, 1, mode="edge")
    gx = (
        -p[:-2, :-2] + p[:-2, 2:]
        - 2.0 * p[1:-1, :-2] + 2.0 * p[1:-1, 2:]
        - p[2:, :-2] + p[2:, 2:]
    )
    gy = (
        -p[:-2, :-2] - 2.0 * p[:-2, 1:-1] - p[:-2, 2:]
        + p[2:, :-2] + 2.0 * p[2:, 1:-1] + p[2:, 2:]
    )
    return np.sqrt(gx * gx + gy * gy)


def cover_crop(im: Image.Image, tw: int, th: int, anchor_y: float = 0.5, anchor_x: float = 0.5) -> Image.Image:
    w, h = im.size
    scale = max(tw / w, th / h)
    nw, nh = int(round(w * scale)), int(round(h * scale))
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    ox = int(round((nw - tw) * anchor_x))
    oy = int(round((nh - th) * anchor_y))
    return im.crop((ox, oy, ox + tw, oy + th))


CARDS = [
    # (id, filename, anchor_y, accent_mode, bg_sensitivity)
    ("makima-chains", "media_1795772745769_39a85b15.jpg", 0.35, "crimson_eye_chain", 0.44),
    ("makima-veil",   "media_1795772653115_bc252649.jpg", 0.45, "veil_gold_eye",     0.38),
    ("denji-fence",   "media_1795773122295_9a4bb34f.jpg", 0.34, "steel_blood",       0.42),
    ("reze-mouse",    "media_1795772724817_8c3cb5df.jpg", 0.04, "crimson_note",      0.42),
    ("reze-shibuya",  "media_1795772655998_37f97a2f.jpg", 0.24, "neon_lights",       0.36),
    ("aki-fox",       "media_1795772669081_13cad14c.jpg", 0.42, "fox_amber_steel",   0.42),
    ("asa-yoru",      "media_1795772673253_15a98fc3.jpg", 0.40, "amber_splatter",    0.34),
    ("csm-katana",    "media_1795772738695_946062b2.jpg", 0.46, "gold_blades",       0.32),
]


def build_card(cid: str, filename: str, anchor_y: float, accent_mode: str, bg_sens: float):
    src_path = UPLOAD_DIR / filename
    im = Image.open(src_path).convert("RGB")
    art = cover_crop(im, TARGET_W, TARGET_H, anchor_y=anchor_y)
    art.save(OUT_DIR / f"{cid}-art.png", optimize=True)
    art.resize((180, 252), Image.Resampling.LANCZOS).save(OUT_DIR / f"{cid}-thumb.jpg", quality=88)

    rgb = np.asarray(art, dtype=np.float32) / 255.0
    gray = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
    h, s, v = rgb_to_hsv(rgb)

    # 1. Ink linework Sobel magnitude (A channel -> Spot-UV raised ink emboss)
    edges_raw = sobel_mag(gray)
    # Normalize robustly against 97th percentile so every art style gets clean tactile emboss
    p97 = float(np.percentile(edges_raw, 97.0)) + 1e-4
    ink_emboss = np.clip(edges_raw / (p97 * 1.15), 0.0, 1.0)
    ink_emboss = gblur(ink_emboss, 0.8)

    # Local detail density (smooth areas = low detail; faces/hair/clothes = higher detail)
    detail_density = gblur(np.clip(edges_raw / (p97 * 0.9), 0.0, 1.0), 18.0)

    # 2. Smart Background / Foil-Zone Mask (G channel)
    # Sample top + upper-left + upper-right border bands to learn dominant backdrop palette
    border_pixels = np.concatenate([
        rgb[:36, :, :].reshape(-1, 3),
        rgb[:TARGET_H // 2, :28, :].reshape(-1, 3),
        rgb[:TARGET_H // 2, -28:, :].reshape(-1, 3),
    ], axis=0)
    # Use 2-cluster approximation via luminance split so dual-tone skies/backdrops match cleanly
    b_luma = 0.299 * border_pixels[:, 0] + 0.587 * border_pixels[:, 1] + 0.114 * border_pixels[:, 2]
    med_l = np.median(b_luma)
    c1 = np.median(border_pixels[b_luma <= med_l], axis=0) if np.any(b_luma <= med_l) else np.median(border_pixels, axis=0)
    c2 = np.median(border_pixels[b_luma >= med_l], axis=0) if np.any(b_luma >= med_l) else c1

    d1 = np.linalg.norm(rgb - c1[None, None, :], axis=-1)
    d2 = np.linalg.norm(rgb - c2[None, None, :], axis=-1)
    border_sim = 1.0 - np.clip((np.minimum(d1, d2) - 0.06) / bg_sens, 0.0, 1.0)

    # Smoothness + dark shadow elegance also welcomes subtle holo
    smoothness = 1.0 - np.clip(detail_density * 1.65, 0.0, 1.0)
    dark_elegance = np.clip((0.36 - v) / 0.32, 0.0, 1.0) * 0.55

    # Skin / face tone protection near center-upper focal region so faces remain crystal-clear!
    yy, xx = np.mgrid[0:TARGET_H, 0:TARGET_W].astype(np.float32)
    nx, ny = xx / TARGET_W, yy / TARGET_H
    center_face_zone = np.exp(-(((nx - 0.5) / 0.34) ** 2 + ((ny - 0.42) / 0.34) ** 2))
    skin_hue = ((h < 0.12) | (h > 0.92)) & (s > 0.06) & (s < 0.52) & (v > 0.45)
    skin_protect = gblur(skin_hue.astype(np.float32) * center_face_zone, 12.0)

    foil_zone = np.clip(border_sim * 0.78 + smoothness * 0.34 + dark_elegance, 0.0, 1.0)
    foil_zone = np.clip(foil_zone * (1.0 - skin_protect * 0.85), 0.0, 1.0)
    foil_zone = gblur(foil_zone, 5.0)

    # 3. Tailored Metallic / Hot-Foil Accent Mask (B channel)
    if accent_mode == "crimson_eye_chain":
        # Glowing golden-orange ringed eyes + metallic silver/blue chain speculars
        gold_eyes = ((h > 0.03) & (h < 0.16) & (s > 0.45) & (v > 0.55)).astype(np.float32)
        chain_glint = ((s < 0.32) & (v > 0.45) & (ink_emboss > 0.25)).astype(np.float32) * 0.85
        accent = np.clip(gold_eyes * 1.2 + chain_glint, 0.0, 1.0)
    elif accent_mode == "veil_gold_eye":
        # Blazing amber-gold eye + vivid crimson hair highlights + luminous veil edge
        gold_eye = ((h > 0.06) & (h < 0.17) & (s > 0.50) & (v > 0.55)).astype(np.float32)
        crimson_hair = (((h < 0.04) | (h > 0.94)) & (s > 0.55) & (v > 0.42)).astype(np.float32) * 0.45
        accent = np.clip(gold_eye * 1.4 + crimson_hair, 0.0, 1.0)
    elif accent_mode == "steel_blood":
        # Chainsaw blades, orange helmet, blood splatters & fence wire speculars
        orange_red = (((h < 0.08) | (h > 0.93)) & (s > 0.42) & (v > 0.38)).astype(np.float32)
        steel = ((s < 0.20) & (v > 0.55) & (ink_emboss > 0.22)).astype(np.float32) * 0.75
        accent = np.clip(orange_red + steel, 0.0, 1.0)
    elif accent_mode == "crimson_note":
        # Tight accent around choker note & vivid orange-crimson mice highlights (not entire white shirt!)
        note_zone = ((ny > 0.18) & (ny < 0.36) & (nx > 0.34) & (nx < 0.68)).astype(np.float32)
        note_glow = ((v > 0.78) & (s < 0.35)).astype(np.float32) * note_zone * 0.95
        orange_mice = ((h > 0.02) & (h < 0.13) & (s > 0.62) & (v > 0.56)).astype(np.float32) * 0.60
        accent = np.clip(note_glow + orange_mice, 0.0, 1.0)
    elif accent_mode == "neon_lights":
        # Glowing neon signs, billboard red, bright city lights
        bright_neon = ((v > 0.82) & (s > 0.18)).astype(np.float32)
        red_sign = (((h < 0.06) | (h > 0.94)) & (s > 0.50) & (v > 0.48)).astype(np.float32)
        accent = np.clip(bright_neon + red_sign, 0.0, 1.0)
    elif accent_mode == "fox_amber_steel":
        # Fox devil glowing amber-orange eyes & teeth + skyscraper glass grid lines
        fox_amber = ((h > 0.04) & (h < 0.15) & (s > 0.45) & (v > 0.45)).astype(np.float32)
        glass_grid = ((s < 0.28) & (v > 0.50) & (ink_emboss > 0.28)).astype(np.float32) * 0.65
        accent = np.clip(fox_amber * 1.15 + glass_grid, 0.0, 1.0)
    elif accent_mode == "amber_splatter":
        # Vivid amber-orange splatters + Yoru eyes + metallic katana blade
        amber = ((h > 0.04) & (h < 0.16) & (s > 0.50) & (v > 0.45)).astype(np.float32)
        blade = ((s < 0.18) & (v > 0.58) & (ink_emboss > 0.22)).astype(np.float32) * 0.7
        accent = np.clip(amber * 1.2 + blade, 0.0, 1.0)
    else:  # gold_blades
        # Chainsaw & Katana metallic steel blades + bright red accents
        blades = ((s < 0.22) & (v > 0.48) & (v < 0.88)).astype(np.float32) * 0.85
        red_acc = (((h < 0.05) | (h > 0.94)) & (s > 0.45) & (v > 0.40)).astype(np.float32)
        accent = np.clip(blades + red_acc, 0.0, 1.0)
    accent = gblur(accent, 2.0)

    # 4. Smooth Pseudo-Depth / Relief Map (R channel)
    # Foreground subject = non-background + higher local detail + slight lower-center prominence
    fg_prob = np.clip((1.0 - border_sim) * 0.72 + detail_density * 0.52, 0.0, 1.0)
    center_bias = np.exp(-(((nx - 0.5) / 0.46) ** 2 + ((ny - 0.52) / 0.48) ** 2)) * 0.24
    depth = np.clip(gblur(fg_prob, 22.0) * 0.82 + center_bias + gblur(v, 14.0) * 0.10, 0.0, 1.0)
    depth = gblur(depth, 10.0)

    mat = np.stack([depth, foil_zone, accent, ink_emboss], axis=-1)
    Image.fromarray(np.clip(mat * 255.0, 0, 255).astype(np.uint8), mode="RGBA").save(
        OUT_DIR / f"{cid}-mat.png", optimize=True
    )
    print(f"Built {cid:14s} | foil_cov={foil_zone.mean():.2f} | accent_cov={accent.mean():.2f}")


if __name__ == "__main__":
    for row in CARDS:
        build_card(*row)
    print("ALL_8_CARDS_BUILT")
