"""
Process raw chroma-key character art into clean transparent cutout PNG +
smooth monocular-style body volume depth map for WebGL2 3-layer parallax & relief shading.

Uses only PIL + NumPy (no cv2 dependency required).
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter


def box_blur(arr: np.ndarray, radius: int) -> np.ndarray:
    img = Image.fromarray(np.clip(arr * 255.0, 0, 255).astype(np.uint8), mode="L")
    img = img.filter(ImageFilter.GaussianBlur(radius=radius))
    return np.asarray(img, dtype=np.float32) / 255.0


def process_chroma_character(raw_path: Path, out_char_path: Path, out_depth_path: Path, target_size=(1000, 1400)):
    im = Image.open(raw_path).convert("RGBA")
    # Preserve aspect ratio and cover/fit cleanly into 5:7 target_size
    tw, th = target_size
    w, h = im.size
    scale = min(tw / w, th / h)
    nw, nh = int(round(w * scale)), int(round(h * scale))
    im_resized = im.resize((nw, nh), Image.Resampling.LANCZOS)

    # Sample corner background color (expected chroma green)
    src = np.asarray(im_resized, dtype=np.float32) / 255.0
    corners = np.concatenate([
        src[:20, :20, :3].reshape(-1, 3),
        src[:20, -20:, :3].reshape(-1, 3),
        src[-20:, :20, :3].reshape(-1, 3),
        src[-20:, -20:, :3].reshape(-1, 3),
    ], axis=0)
    bg_rgb = np.median(corners, axis=0)

    canvas = np.zeros((th, tw, 4), dtype=np.float32)
    canvas[:, :, :3] = bg_rgb
    canvas[:, :, 3] = 1.0
    ox = (tw - nw) // 2
    # Anchor bottom-flush so coat hem meets card bezel cleanly and head aligns with upper eclipse halo
    oy = th - nh
    canvas[oy:oy + nh, ox:ox + nw] = src

    r = canvas[:, :, 0]
    g = canvas[:, :, 1]
    b = canvas[:, :, 2]

    # Green screen excess metric: how strongly G dominates max(R, B)
    rb_max = np.maximum(r, b)
    green_excess = g - rb_max

    # Distance from measured chroma key background color
    dist = np.sqrt(
        (r - bg_rgb[0]) ** 2 * 1.15 +
        (g - bg_rgb[1]) ** 2 * 1.45 +
        (b - bg_rgb[2]) ** 2 * 1.15
    )

    # Soft matte combining green_excess and color distance
    # Background pixels have high green_excess (> 0.25) and low dist (< 0.35)
    alpha_from_excess = 1.0 - np.clip((green_excess - 0.06) / 0.22, 0.0, 1.0)
    alpha_from_dist = np.clip((dist - 0.18) / 0.24, 0.0, 1.0)

    # Keep pixel opaque if it clearly isn't green screen
    alpha = np.maximum(alpha_from_excess, alpha_from_dist * 0.92)
    # Force pure background region cleanly to 0
    pure_bg = (green_excess > 0.22) & (dist < 0.38)
    alpha = np.where(pure_bg, 0.0, alpha)

    # Slight morphological cleanup to remove stray 1px speckles while preserving fine hair
    alpha_u8 = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)
    alpha_img = Image.fromarray(alpha_u8, mode="L")
    # Remove isolated noise specks
    alpha_med = alpha_img.filter(ImageFilter.MedianFilter(size=3))
    alpha_clean = np.minimum(alpha, np.asarray(alpha_med, dtype=np.float32) / 255.0 * 1.15)
    # Soft 1px edge anti-aliasing
    alpha_soft = box_blur(alpha_clean, radius=1)
    # Keep solid interior solid, smooth only boundary
    alpha = np.where(alpha_clean > 0.92, 1.0, np.where(alpha_clean < 0.06, 0.0, alpha_soft))

    # Despill green fringing from semi-transparent and edge pixels
    spill = np.maximum(0.0, g - rb_max)
    edge_mask = np.clip((1.0 - alpha) * 2.5 + np.clip(spill * 3.0, 0.0, 1.0), 0.0, 1.0)
    g_despill = g - spill * np.clip(0.85 * edge_mask + 0.35, 0.0, 1.0)
    # Slightly recover warmth on despilled fringes (especially coral hair & dark coat)
    r_fix = np.clip(r + spill * 0.14 * edge_mask, 0.0, 1.0)
    b_fix = np.clip(b + spill * 0.08 * edge_mask, 0.0, 1.0)

    out_rgba = np.stack([r_fix, np.clip(g_despill, 0.0, 1.0), b_fix, alpha], axis=-1)
    # Zero RGB where fully transparent for clean PNG compression
    out_rgba[alpha < 0.01, :3] = 0.0

    out_char_path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.clip(out_rgba * 255.0, 0, 255).astype(np.uint8), mode="RGBA").save(out_char_path, optimize=True)

    # --- Synthesize smooth pseudo-monocular volume depth map ---
    # Combines multi-scale silhouette distance (bulging volume toward body core),
    # upper-center torso/head prominence, and gentle luminance relief.
    mask = (alpha > 0.35).astype(np.float32)
    b1 = box_blur(mask, radius=8)
    b2 = box_blur(mask, radius=24)
    b3 = box_blur(mask, radius=56)
    b4 = box_blur(mask, radius=110)

    # Smooth volumetric core bulge (0 at edges, ~1 in core)
    vol = (b1 * 0.18 + b2 * 0.28 + b3 * 0.30 + b4 * 0.24)
    vol = np.clip((vol - 0.12) / 0.85, 0.0, 1.0) ** 0.75

    # Vertical prominence curve (head/shoulders/upper chest slightly closer than hem)
    yy, xx = np.mgrid[0:th, 0:tw].astype(np.float32)
    ny = yy / th
    nx = xx / tw
    head_boost = np.exp(-(((nx - 0.50) / 0.26) ** 2 + ((ny - 0.32) / 0.24) ** 2)) * 0.22
    luma = 0.299 * r_fix + 0.587 * np.clip(g_despill, 0, 1) + 0.114 * b_fix
    luma_smooth = box_blur(luma * mask, radius=6)

    depth = np.clip((vol * 0.74 + head_boost + luma_smooth * 0.16) * mask, 0.0, 1.0)
    # Gentle final smooth so normals have zero harsh stair-stepping
    depth = box_blur(depth, radius=4)
    Image.fromarray(np.clip(depth * 255.0, 0, 255).astype(np.uint8), mode="L").save(out_depth_path, optimize=True)

    opaque_ratio = float((alpha > 0.5).mean())
    print(f"Processed {raw_path.name} -> {out_char_path.name} & {out_depth_path.name} (subject coverage: {opaque_ratio:.1%})")


def normalize_background(bg_path: Path, target_size=(1000, 1400)):
    im = Image.open(bg_path).convert("RGB")
    tw, th = target_size
    w, h = im.size
    # Cover crop to exact 5:7
    scale = max(tw / w, th / h)
    nw, nh = int(round(w * scale)), int(round(h * scale))
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    ox = (nw - tw) // 2
    oy = (nh - th) // 2
    im = im.crop((ox, oy, ox + tw, oy + th))
    im.save(bg_path, optimize=True)
    print(f"Normalized background {bg_path.name} to {tw}x{th}")


if __name__ == "__main__":
    if len(sys.argv) < 4:
        print("Usage: python process_card.py <raw_char.png> <out_char.png> <out_depth.png> [bg.png]")
        sys.exit(1)
    process_chroma_character(Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]))
    if len(sys.argv) >= 5:
        normalize_background(Path(sys.argv[4]))
