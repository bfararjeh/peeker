import * as THREE from 'three';

const cache = new Map<string, THREE.CanvasTexture>();

/**
 * Generates a clean flat-color canvas texture with ONLY a very faint 1m grid line overlay.
 * Zero brick/noise/plaster detail — pure high-readability greybox aim-trainer aesthetic.
 */
export function createFaintGridTexture(
  fillHex: string,
  lineRgba: string,
  repeatX: number,
  repeatY: number,
  subdivisions = 4
): THREE.CanvasTexture {
  const key = `grid_${fillHex}_${lineRgba}_${repeatX}_${repeatY}_${subdivisions}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = fillHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = lineRgba;
  ctx.lineWidth = 1.5;

  const step = size / subdivisions;
  for (let i = 0; i <= subdivisions; i++) {
    const pos = Math.round(i * step) + 0.5;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}
