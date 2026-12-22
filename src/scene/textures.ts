import * as THREE from 'three';

const cache = new Map<string, THREE.CanvasTexture>();

function makeCanvasTexture(
  key: string,
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const fullKey = `${key}_${repeatX}_${repeatY}`;
  const cached = cache.get(fullKey);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(fullKey, tex);
  return tex;
}

function addSubtleGrain(ctx: CanvasRenderingContext2D, s: number, alpha = 0.045): void {
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * s;
    const y = Math.random() * s;
    const v = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }
}

export function createPlasterTexture(
  baseHex: string,
  trimHex: string,
  repeatX = 2,
  repeatY = 1
): THREE.CanvasTexture {
  return makeCanvasTexture(
    `plaster_${baseHex}_${trimHex}`,
    256,
    (ctx, s) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, s, s);

      // Subtle architectural blocks
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.lineWidth = 2;
      for (let y = 0; y < s; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(s, y);
        ctx.stroke();
      }
      for (let row = 0; row < 4; row++) {
        const offset = (row % 2) * 64;
        for (let x = offset; x < s; x += 128) {
          ctx.beginPath();
          ctx.moveTo(x, row * 64);
          ctx.lineTo(x, (row + 1) * 64);
          ctx.stroke();
        }
      }

      // Lower dado trim band for head-level visual reference (classic Valorant map readability!)
      ctx.fillStyle = trimHex;
      ctx.fillRect(0, s - 46, s, 46);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(0, s - 48, s, 4);

      addSubtleGrain(ctx, s, 0.04);
    },
    repeatX,
    repeatY
  );
}

export function createFloorTileTexture(
  baseHex: string,
  groutHex: string,
  repeatX = 6,
  repeatY = 6
): THREE.CanvasTexture {
  return makeCanvasTexture(
    `floor_${baseHex}_${groutHex}`,
    256,
    (ctx, s) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = groutHex;
      ctx.lineWidth = 3;
      const step = 64;
      for (let x = 0; x <= s; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, s);
        ctx.stroke();
      }
      for (let y = 0; y <= s; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(s, y);
        ctx.stroke();
      }
      addSubtleGrain(ctx, s, 0.04);
    },
    repeatX,
    repeatY
  );
}

export function createRadianiteCrateTexture(): THREE.CanvasTexture {
  return makeCanvasTexture('radianite_crate', 256, (ctx, s) => {
    // Classic Valorant dark teal-green Radianite box
    ctx.fillStyle = '#265c52';
    ctx.fillRect(0, 0, s, s);

    // Outer metallic frame
    ctx.strokeStyle = '#172326';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, s - 18, s - 18);

    // Inner recessed bevel
    ctx.strokeStyle = '#387e71';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, s - 48, s - 48);

    // Diagonal brace
    ctx.strokeStyle = '#1b403a';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(26, 26);
    ctx.lineTo(s - 26, s - 26);
    ctx.stroke();

    // Subtle glowing radianite strip
    ctx.fillStyle = '#4ad4b4';
    ctx.fillRect(s / 2 - 22, s / 2 - 6, 44, 12);

    addSubtleGrain(ctx, s, 0.03);
  });
}

export function createWoodCrateTexture(): THREE.CanvasTexture {
  return makeCanvasTexture('wood_crate', 256, (ctx, s) => {
    ctx.fillStyle = '#8b6845';
    ctx.fillRect(0, 0, s, s);

    ctx.strokeStyle = '#573d25';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, s - 14, s - 14);

    ctx.lineWidth = 4;
    for (let y = 40; y < s - 30; y += 36) {
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(s - 16, y);
      ctx.stroke();
    }

    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(18, s - 18);
    ctx.lineTo(s - 18, 18);
    ctx.stroke();

    addSubtleGrain(ctx, s, 0.045);
  });
}

export function createSteelPanelTexture(
  baseHex: string,
  accentHex: string,
  repeatX = 2,
  repeatY = 1
): THREE.CanvasTexture {
  return makeCanvasTexture(
    `steel_${baseHex}_${accentHex}`,
    256,
    (ctx, s) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, s, s);

      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 3;
      ctx.strokeRect(4, 4, s - 8, s - 8);
      ctx.beginPath();
      ctx.moveTo(s / 2, 0);
      ctx.lineTo(s / 2, s);
      ctx.stroke();

      // Hazard/industrial stripe at head level
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, s - 56, s, 14);

      addSubtleGrain(ctx, s, 0.035);
    },
    repeatX,
    repeatY
  );
}
