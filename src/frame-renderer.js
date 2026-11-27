/**
 * High-DPI (1000x1400) Architectural CSM Collector Card Frame Generator.
 * Refined directly from CSM-03 // MAKIMA & CSM-07 // CHAINSAW VS KATANA:
 * - Slim, razor-sharp anodized gunmetal (or museum pearl-titanium) bezel
 * - Color-keyed 45° chamfered corner armor plates
 * - Top micro-ruler hash strip + subtle side index notches
 * - Clean minimal bottom nameplate (`CSM-01 // MAKIMA`) & subtle corner rarity mark
 * - Unobstructed artwork window (~93% art area!) so curated fanart shines 100% intact.
 *
 * Outputs { colorCanvas, maskCanvas } where maskCanvas encodes:
 *   R = frame opacity
 *   G = colored metallic armor bracket mask (anisotropic metal + edge prism)
 *   B = brushed bezel body mask (satin metallic sheen)
 *   A = raised hot-foil text / micro-ticks mask
 */

function chamferRectPath(ctx, x, y, w, h, c) {
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + c);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x + c, y + h);
  ctx.lineTo(x, y + h - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCornerBracket(ctx, x, y, sx, sy, armX, armY, thick, outerR) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.beginPath();
  ctx.moveTo(outerR, 0);
  ctx.lineTo(armX, 0);
  ctx.lineTo(armX - 13, thick);
  ctx.lineTo(thick + 11, thick);
  ctx.lineTo(thick, thick + 11);
  ctx.lineTo(thick, armY - 13);
  ctx.lineTo(0, armY);
  ctx.lineTo(0, outerR);
  ctx.quadraticCurveTo(0, 0, outerR, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function createCardFrameTextures(card) {
  const W = 1000;
  const H = 1400;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const ctx = colorCanvas.getContext('2d');

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = W;
  maskCanvas.height = H;
  const mctx = maskCanvas.getContext('2d');

  const { accent, accentSoft, accentDeep, gold } = card.palette;
  const isPearl = card.frameTheme === 'pearl';

  const outerR = 40;
  const padX = 26;
  const padTop = 28;
  const padBot = 50;
  const innerChamfer = 19;

  // 1. Anodized Outer Shell with Chamfered Cutout Window
  const drawShell = (targetCtx, fillStyle) => {
    targetCtx.save();
    targetCtx.beginPath();
    roundRectPath(targetCtx, 0, 0, W, H, outerR);
    const ix = padX;
    const iy = padTop;
    const iw = W - padX * 2;
    const ih = H - padTop - padBot;
    const c = innerChamfer;
    targetCtx.moveTo(ix + c, iy);
    targetCtx.lineTo(ix + iw - c, iy);
    targetCtx.lineTo(ix + iw, iy + c);
    targetCtx.lineTo(ix + iw, iy + ih - c);
    targetCtx.lineTo(ix + iw - c, iy + ih);
    targetCtx.lineTo(ix + c, iy + ih);
    targetCtx.lineTo(ix, iy + ih - c);
    targetCtx.lineTo(ix, iy + c);
    targetCtx.closePath();
    targetCtx.fillStyle = fillStyle;
    targetCtx.fill('evenodd');
    targetCtx.restore();
  };

  const shellGrad = ctx.createLinearGradient(0, 0, W, H);
  if (isPearl) {
    shellGrad.addColorStop(0, '#f0e7df');
    shellGrad.addColorStop(0.35, '#ddd2c8');
    shellGrad.addColorStop(0.7, '#ece2d8');
    shellGrad.addColorStop(1, '#cfc2b8');
  } else {
    shellGrad.addColorStop(0, '#1e1b20');
    shellGrad.addColorStop(0.35, '#0d0b0f');
    shellGrad.addColorStop(0.68, '#18141b');
    shellGrad.addColorStop(1, '#09080b');
  }
  drawShell(ctx, shellGrad);
  drawShell(mctx, 'rgba(255, 22, 225, 1)');

  // 2. Crisp Inner Bevel Hairline + Subtle Shadow Lip
  ctx.save();
  chamferRectPath(ctx, padX - 0.5, padTop - 0.5, W - padX * 2 + 1, H - padTop - padBot + 1, innerChamfer + 0.5);
  ctx.strokeStyle = isPearl ? 'rgba(90, 52, 46, 0.32)' : 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  chamferRectPath(ctx, padX + 2, padTop + 2, W - padX * 2 - 4, H - padTop - padBot - 4, innerChamfer - 1);
  ctx.strokeStyle = isPearl ? 'rgba(60, 35, 30, 0.16)' : 'rgba(0, 0, 0, 0.52)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  mctx.save();
  chamferRectPath(mctx, padX - 0.5, padTop - 0.5, W - padX * 2 + 1, H - padTop - padBot + 1, innerChamfer + 0.5);
  mctx.strokeStyle = 'rgba(255, 210, 255, 1)';
  mctx.lineWidth = 3;
  mctx.stroke();
  mctx.restore();

  // 3. Signature CSM Metallic Corner Armor Brackets
  const bracketGrad = ctx.createLinearGradient(0, 0, W, H);
  bracketGrad.addColorStop(0, accentSoft);
  bracketGrad.addColorStop(0.24, accent);
  bracketGrad.addColorStop(0.55, accentDeep);
  bracketGrad.addColorStop(0.82, accent);
  bracketGrad.addColorStop(1, accentSoft);

  const armX = 228;
  const armY = 216;
  const thick = 18;

  ctx.save();
  ctx.fillStyle = bracketGrad;
  drawCornerBracket(ctx, 5, 5, 1, 1, armX, armY, thick, 35);
  drawCornerBracket(ctx, W - 5, 5, -1, 1, armX, armY, thick, 35);
  drawCornerBracket(ctx, 5, H - 5, 1, -1, armX, armY, thick, 35);
  drawCornerBracket(ctx, W - 5, H - 5, -1, -1, armX, armY, thick, 35);
  ctx.restore();

  mctx.save();
  mctx.fillStyle = 'rgba(255, 255, 90, 1)';
  drawCornerBracket(ctx, 5, 5, 1, 1, armX, armY, thick, 35);
  drawCornerBracket(ctx, W - 5, 5, -1, 1, armX, armY, thick, 35);
  drawCornerBracket(ctx, 5, H - 5, 1, -1, armX, armY, thick, 35);
  drawCornerBracket(ctx, W - 5, H - 5, -1, -1, armX, armY, thick, 35);
  mctx.restore();

  // 4. Top Precision Micro-Hash Ruler Strip (CSM signature detail!)
  const tickCount = 31;
  const tickSpan = 356;
  const tickStart = (W - tickSpan) / 2;
  const tickY = 9;
  for (let i = 0; i < tickCount; i++) {
    const x = tickStart + (i / (tickCount - 1)) * tickSpan;
    const major = i % 5 === 0;
    const h = major ? 9 : 5.5;
    ctx.fillStyle = major
      ? accent
      : (isPearl ? 'rgba(65, 42, 40, 0.45)' : 'rgba(240, 232, 228, 0.50)');
    ctx.fillRect(x - 1.6, tickY + (9 - h) * 0.5, 3.2, h);

    mctx.fillStyle = 'rgba(255, 240, 200, 1)';
    mctx.fillRect(x - 2, tickY, 4, 9);
  }

  // Side micro accent rails
  for (const sx of [8, W - 14]) {
    ctx.fillStyle = accent;
    ctx.fillRect(sx, H * 0.5 - 42, 6, 84);
    mctx.fillStyle = 'rgba(255, 255, 130, 1)';
    mctx.fillRect(sx, H * 0.5 - 42, 6, 84);

    ctx.fillStyle = isPearl ? 'rgba(80, 48, 45, 0.38)' : 'rgba(255, 255, 255, 0.38)';
    ctx.fillRect(sx + 1.5, H * 0.5 - 78, 3, 22);
    ctx.fillRect(sx + 1.5, H * 0.5 + 56, 3, 22);
  }

  // 5. Minimal Corner Rarity Tag (bottom-left of rail, clean & unobtrusive)
  const labelY = H - padBot * 0.5 + 1;
  ctx.save();
  ctx.font = '700 17px "Consolas", "SF Mono", monospace';
  ctx.textBaseline = 'middle';

  // Left subtle rarity pill
  ctx.textAlign = 'left';
  ctx.fillStyle = accent;
  ctx.fillText(card.rarity, padX + 210, labelY);
  mctx.font = '700 17px "Consolas", "SF Mono", monospace';
  mctx.textAlign = 'left';
  mctx.textBaseline = 'middle';
  mctx.fillStyle = 'rgba(255, 255, 255, 1)';
  mctx.fillText(card.rarity, padX + 210, labelY);

  // Right subtle series stamp
  ctx.textAlign = 'right';
  ctx.fillStyle = isPearl ? 'rgba(65, 42, 40, 0.55)' : 'rgba(255, 255, 255, 0.44)';
  ctx.fillText('S01', W - padX - 210, labelY);
  mctx.textAlign = 'right';
  mctx.fillStyle = 'rgba(255, 255, 255, 1)';
  mctx.fillText('S01', W - padX - 210, labelY);

  // 6. Center Nameplate (`CSM-01 // MAKIMA`)
  const labelText = `${card.code} // ${card.name}`;
  ctx.font = '700 20px "Consolas", "SF Mono", "Segoe UI", monospace';
  ctx.textAlign = 'center';

  const labelW = ctx.measureText(labelText).width;
  const lineGap = 18;
  const lineLen = 36;
  ctx.strokeStyle = isPearl ? 'rgba(90, 50, 45, 0.28)' : 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(W / 2 - labelW / 2 - lineGap - lineLen, labelY);
  ctx.lineTo(W / 2 - labelW / 2 - lineGap, labelY);
  ctx.moveTo(W / 2 + labelW / 2 + lineGap, labelY);
  ctx.lineTo(W / 2 + labelW / 2 + lineGap + lineLen, labelY);
  ctx.stroke();

  if (isPearl) {
    ctx.fillStyle = '#381e1c';
  } else {
    const textGrad = ctx.createLinearGradient(W / 2 - labelW / 2, labelY - 10, W / 2 + labelW / 2, labelY + 10);
    textGrad.addColorStop(0, '#fff7f0');
    textGrad.addColorStop(0.5, gold);
    textGrad.addColorStop(1, '#fff7f0');
    ctx.fillStyle = textGrad;
  }
  ctx.fillText(labelText, W / 2, labelY);

  mctx.font = '700 20px "Consolas", "SF Mono", "Segoe UI", monospace';
  mctx.textAlign = 'center';
  mctx.fillStyle = 'rgba(255, 255, 255, 1)';
  mctx.fillText(labelText, W / 2, labelY);
  ctx.restore();

  return { colorCanvas, maskCanvas };
}
