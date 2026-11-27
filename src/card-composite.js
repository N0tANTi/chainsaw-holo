/**
 * Pre-composites each Chainsaw Man card's high-res artwork + slim CSM architectural frame
 * into a crisp offscreen canvas -> object URL so the 5-card pack orbital spread runs at
 * locked 60fps in CSS 3D, while clicking any card opens the full WebGL2 3D inspector.
 */
import { createCardFrameTextures } from './frame-renderer.js';

const compositeCache = new Map();
const frameCache = new Map();

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

export function getFrameTextures(card) {
  if (!frameCache.has(card.id)) {
    frameCache.set(card.id, createCardFrameTextures(card));
  }
  return frameCache.get(card.id);
}

export async function getCompositeCardUrl(card) {
  if (compositeCache.has(card.id)) return compositeCache.get(card.id);

  const promise = (async () => {
    const art = await loadImage(card.art);
    const { colorCanvas } = getFrameTextures(card);

    // Render crisp 600x840 composite (ideal for 2x Retina 240-300px CSS 3D fan cards)
    const W = 600;
    const H = 840;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.drawImage(art, 0, 0, W, H);
    ctx.drawImage(colorCanvas, 0, 0, W, H);

    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          resolve(blob ? URL.createObjectURL(blob) : canvas.toDataURL('image/jpeg', 0.92));
        },
        'image/jpeg',
        0.92
      );
    });
  })();

  compositeCache.set(card.id, promise);
  return promise;
}

export function prewarmCards(cards) {
  for (const card of cards) {
    getCompositeCardUrl(card).catch(() => {});
  }
}
