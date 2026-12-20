/**
 * Tiny offscreen canvas helper for baking crisp 16-bit pixel matrices.
 */
export function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function bakeMatrix(
  rows: string[],
  colors: Record<string, string>,
  options?: { flipX?: boolean; offsetY?: number; width?: number; height?: number },
): HTMLCanvasElement {
  const h = options?.height ?? rows.length;
  const w = options?.width ?? (rows[0]?.length ?? 0);
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d')!;
  const offsetY = options?.offsetY ?? 0;

  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = colors[ch];
      if (!color) continue;
      const drawX = options?.flipX ? row.length - 1 - x : x;
      ctx.fillStyle = color;
      ctx.fillRect(drawX, y + offsetY, 1, 1);
    }
  }
  return canvas;
}

export function drawRectOutline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = '#172438',
): void {
  ctx.fillStyle = outline;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
}

export function drawPixelShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 0.28,
): void {
  ctx.save();
  ctx.fillStyle = `rgba(23, 36, 56, ${alpha})`;
  ctx.fillRect(Math.round(cx - rx), Math.round(cy - ry + 1), Math.round(rx * 2), Math.round(ry * 2 - 2));
  ctx.fillRect(Math.round(cx - rx + 1), Math.round(cy - ry), Math.round(rx * 2 - 2), Math.round(ry * 2));
  ctx.restore();
}
