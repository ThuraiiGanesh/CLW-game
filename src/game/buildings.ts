import type { MissionId } from '../data/missions';
import { PALETTE } from './palette';
import { createCanvas, drawRectOutline } from './pixelArt';

export interface BuildingRenderer {
  width: number;
  height: number;
  base: HTMLCanvasElement;
  drawOverlay: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number,
    cleared: boolean,
    completedCount: number,
  ) => void;
}

function drawTinyText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  color: string,
): void {
  // Crisp 3x5 pixel bitmap font for storefront signage
  const glyphs: Record<string, string[]> = {
    A: ['010', '101', '111', '101', '101'],
    B: ['110', '101', '110', '101', '110'],
    C: ['011', '100', '100', '100', '011'],
    D: ['110', '101', '101', '101', '110'],
    E: ['111', '100', '110', '100', '111'],
    F: ['111', '100', '110', '100', '100'],
    G: ['011', '100', '101', '101', '011'],
    H: ['101', '101', '111', '101', '101'],
    I: ['111', '010', '010', '010', '111'],
    K: ['101', '101', '110', '101', '101'],
    L: ['100', '100', '100', '100', '111'],
    N: ['101', '111', '111', '111', '101'],
    O: ['010', '101', '101', '101', '010'],
    P: ['110', '101', '110', '100', '100'],
    Q: ['010', '101', '101', '111', '011'],
    R: ['110', '101', '110', '101', '101'],
    S: ['011', '100', '010', '001', '110'],
    T: ['111', '010', '010', '010', '010'],
    V: ['101', '101', '101', '101', '010'],
    W: ['101', '101', '111', '111', '101'],
    X: ['101', '101', '010', '101', '101'],
    '1': ['010', '110', '010', '010', '111'],
    '2': ['110', '001', '010', '100', '111'],
    '6': ['011', '100', '110', '101', '010'],
    ' ': ['000', '000', '000', '000', '000'],
  };
  const upper = text.toUpperCase();
  const totalW = upper.length * 4 - 1;
  let sx = Math.round(cx - totalW / 2);
  ctx.fillStyle = color;
  for (const ch of upper) {
    const g = glyphs[ch] ?? glyphs[' '];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        if (g[r][c] === '1') {
          ctx.fillRect(sx + c, y + r, 1, 1);
        }
      }
    }
    sx += 4;
  }
}

function drawWindowGlint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  glass = '#7FC6F0',
  glassDark = '#4D92C4',
): void {
  drawRectOutline(ctx, x, y, w, h, glassDark);
  ctx.fillStyle = glass;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 3);
  ctx.fillStyle = '#D9F4FF';
  ctx.fillRect(x + 2, y + 2, 2, 2);
  ctx.fillRect(x + 3, y + 4, 2, 1);
  if (w > 12) {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(x + Math.floor(w / 2), y + 1, 1, h - 2);
  }
}

function drawSnowCap(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  icicleStep = 8,
): void {
  // Subtle crisp top snowbank with scalloped bottom edge
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(x, y, w, 3);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x + 1, y + 1, w - 2, 2);
  ctx.fillStyle = '#DCEAF7';
  ctx.fillRect(x + 1, y + 2, w - 2, 1);

  for (let i = 2; i < w - 3; i += 5) {
    const dripH = (i % 10 === 2) ? 2 : 1;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + i, y + 2, 3, dripH);
  }

  // Delicate glistening ice-blue icicles along eaves
  if (icicleStep > 0) {
    for (let i = 4; i < w - 4; i += icicleStep) {
      ctx.fillStyle = '#85C4E8';
      ctx.fillRect(x + i, y + 4, 1, 3);
      ctx.fillStyle = '#E8F7FF';
      ctx.fillRect(x + i, y + 4, 1, 1);
    }
  }
}

function drawChristmasLights(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  time: number,
  step = 6,
): void {
  const bulbColors = ['#FF5C72', '#FFD166', '#56D8B0', '#9EE8FA'];
  const phase = Math.floor(time * 2.6);
  // Subtle dark wire spanning eave
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(x, y, w, 1);
  for (let i = 2; i < w - 2; i += step) {
    const idx = Math.floor(i / step);
    const col = bulbColors[(idx + phase) % bulbColors.length];
    const dip = idx % 2 === 0 ? 1 : 2;
    ctx.fillStyle = col;
    ctx.fillRect(x + i, y + dip, 2, 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + i, y + dip, 1, 1);
  }
}

function drawWreath(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  // Cute 7x7 pixel evergreen Christmas wreath with crimson ribbon bow
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(cx - 3, cy - 2, 7, 5);
  ctx.fillRect(cx - 2, cy - 3, 5, 7);
  ctx.fillStyle = PALETTE.treeDark;
  ctx.fillRect(cx - 2, cy - 2, 5, 5);
  ctx.fillStyle = PALETTE.treeMid;
  ctx.fillRect(cx - 2, cy - 2, 4, 2);
  ctx.fillRect(cx - 2, cy, 1, 2);
  ctx.fillRect(cx + 2, cy - 1, 1, 2);
  // Warm holly/ornament center cutout
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(cx - 1, cy - 1, 3, 3);
  // Tiny crimson bow at top
  ctx.fillStyle = PALETTE.redBright;
  ctx.fillRect(cx - 2, cy - 3, 2, 1);
  ctx.fillRect(cx + 1, cy - 3, 2, 1);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(cx, cy - 3, 1, 1);
}

function drawPottedPlant(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  // Frosty timber planter pot
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(x, y + 4, 6, 5);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(x + 1, y + 5, 4, 3);
  ctx.fillStyle = PALETTE.woodLight;
  ctx.fillRect(x, y + 4, 6, 1);
  // Frosted evergreen shrub with holly berry
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(x - 1, y, 8, 4);
  ctx.fillStyle = PALETTE.treeDark;
  ctx.fillRect(x, y + 1, 6, 3);
  ctx.fillStyle = PALETTE.treeMid;
  ctx.fillRect(x + 1, y + 1, 4, 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x, y, 6, 1);
  ctx.fillStyle = PALETTE.redBright;
  ctx.fillRect(x + 4, y + 2, 1, 1);
}

// 1. BobaDrop Kiosk (64x56)
function buildBoba(): BuildingRenderer {
  const w = 64;
  const h = 56;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d')!;

  // Shadow band under eaves & building base
  ctx.fillStyle = 'rgba(26,30,46,0.18)';
  ctx.fillRect(2, 52, 60, 4);

  // Frosted cabin cream walls
  drawRectOutline(ctx, 4, 20, 56, 33, '#F4F8FD');
  ctx.fillStyle = '#D5E3F2';
  ctx.fillRect(5, 46, 54, 6); // snow-trimmed plinth
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(5, 46, 54, 1);

  // Cabin crimson roof deck
  drawRectOutline(ctx, 2, 10, 60, 12, PALETTE.coral);
  ctx.fillStyle = PALETTE.coralLight;
  ctx.fillRect(3, 11, 58, 2);
  ctx.fillStyle = PALETTE.coralDark;
  ctx.fillRect(3, 19, 58, 2);

  // Giant pixel boba cup sign on roof!
  drawRectOutline(ctx, 25, 2, 14, 16, '#FFF6E3');
  // Straw
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(31, 0, 3, 5);
  ctx.fillStyle = PALETTE.coral;
  ctx.fillRect(32, 0, 1, 4);
  // Lid
  drawRectOutline(ctx, 23, 5, 18, 3, PALETTE.coralLight);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(24, 5, 6, 1); // dusting of snow on lid
  // Tea fill
  ctx.fillStyle = '#D59C68';
  ctx.fillRect(26, 9, 12, 8);
  ctx.fillStyle = '#B87A45';
  ctx.fillRect(26, 13, 12, 4);
  // Gloss
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(27, 10, 1, 4);

  // Sign plaque
  drawRectOutline(ctx, 10, 13, 44, 7, PALETTE.ink);
  drawTinyText(ctx, 'BOBA DROP', 32, 14, PALETTE.goldLight);

  // Snow-capped eaves flanking boba sign (no icicles over lettering!)
  drawSnowCap(ctx, 2, 9, 22, 0);
  drawSnowCap(ctx, 40, 9, 22, 0);
  // Dainty icicles strictly on the outer roof corners clear of plaque text
  for (const ix of [4, 7, 56, 59]) {
    ctx.fillStyle = '#85C4E8';
    ctx.fillRect(ix, 13, 1, 3);
    ctx.fillStyle = '#E8F7FF';
    ctx.fillRect(ix, 13, 1, 1);
  }

  // Striped crimson/snow awning
  for (let i = 0; i < 10; i++) {
    const ax = 2 + i * 6;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(ax, 22, 6, 7);
    ctx.fillStyle = i % 2 === 0 ? PALETTE.coral : '#F6FAFF';
    ctx.fillRect(ax + 1, 22, 5, 5);
    ctx.fillStyle = i % 2 === 0 ? PALETTE.coralDark : '#CFE1F2';
    ctx.fillRect(ax + 1, 26, 5, 1);
    if (i % 2 === 1) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(ax + 1, 22, 5, 1);
    }
  }

  // Warm cozy golden serving window & counter
  drawWindowGlint(ctx, 10, 31, 28, 12, '#FFE08A', '#C98924');
  ctx.fillStyle = '#FFF7D6';
  ctx.fillRect(12, 33, 5, 3);
  // Counter shelf with light snow dusting
  drawRectOutline(ctx, 8, 41, 32, 4, PALETTE.woodLight);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(9, 43, 30, 1);

  // Cozy wooden cabin door with glowing window pane
  drawRectOutline(ctx, 43, 32, 12, 20, PALETTE.wood);
  ctx.fillStyle = '#FFE08A';
  ctx.fillRect(45, 34, 8, 6);
  ctx.fillStyle = '#FFF9DF';
  ctx.fillRect(46, 35, 2, 2);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(51, 42, 2, 2);

  // Cute Christmas wreath on wooden cabin door!
  drawWreath(ctx, 49, 44);

  // Tiny boba cups on counter
  ctx.fillStyle = '#FAF3E3';
  ctx.fillRect(14, 38, 3, 3);
  ctx.fillStyle = '#D59C68';
  ctx.fillRect(14, 39, 3, 2);
  ctx.fillStyle = PALETTE.coral;
  ctx.fillRect(15, 36, 1, 2);

  drawPottedPlant(ctx, 1, 44);
  drawPottedPlant(ctx, 57, 44);

  return {
    width: w,
    height: h,
    base: c,
    drawOverlay: (ctx, x, y, time, cleared) => {
      // Bobbing tapioca pearls inside roof cup (clear of BOBA DROP plaque!)
      const pOff = Math.sin(time * 4) > 0 ? 0 : 1;
      ctx.fillStyle = '#2B1F1E';
      ctx.fillRect(x + 28, y + 10 + pOff, 2, 2);
      ctx.fillRect(x + 31, y + 11 - pOff, 2, 2);
      ctx.fillRect(x + 34, y + 10 + pOff, 2, 2);

      // Rising steam pixel puffs above cup
      const s = Math.floor(time * 3) % 4;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(x + 26, y - 1 - s, 2, 2);
      ctx.fillRect(x + 36, y - ((s + 2) % 4), 2, 2);

      // Twinkling Christmas lights draped along BobaDrop awning!
      drawChristmasLights(ctx, x + 3, y + 28, 58, time, 6);

      // Status shield on wall
      if (cleared) {
        drawRectOutline(ctx, x + 21, y + 29, 7, 7, PALETTE.jade);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + 23, y + 32, 1, 2);
        ctx.fillRect(x + 24, y + 33, 1, 1);
        ctx.fillRect(x + 25, y + 31, 2, 1);
      } else if (Math.floor(time * 3) % 2 === 0) {
        ctx.fillStyle = PALETTE.redBright;
        ctx.fillRect(x + 23, y + 32, 2, 2);
      }
    },
  };
}

// 2. PixelForge Arcade (64x56)
function buildArcade(): BuildingRenderer {
  const w = 64;
  const h = 56;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(26,30,46,0.22)';
  ctx.fillRect(2, 52, 60, 4);

  // Main slate-cobalt arcade body
  drawRectOutline(ctx, 4, 18, 56, 35, '#2E4374');
  // Subtle brick horizontal lines
  ctx.fillStyle = '#253660';
  for (let yy = 28; yy < 52; yy += 5) {
    ctx.fillRect(5, yy, 54, 1);
  }
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillRect(5, 29, 54, 2);

  // Marquee roof with fluffy snowdrift & icicles
  drawRectOutline(ctx, 2, 4, 60, 15, PALETTE.cobaltDark);
  ctx.fillStyle = PALETTE.cobaltLight;
  ctx.fillRect(3, 5, 58, 2);
  drawRectOutline(ctx, 8, 8, 48, 9, '#111D30');
  drawTinyText(ctx, 'ARCADE', 32, 10, PALETTE.cyanLight);
  drawSnowCap(ctx, 2, 3, 25, 8);
  drawSnowCap(ctx, 37, 3, 25, 8);

  // Pixel joystick roof ornament
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(28, 0, 8, 5);
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(29, 1, 6, 3);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(30, 1, 2, 1);

  // Display CRT window
  drawRectOutline(ctx, 8, 33, 24, 14, '#132038');
  ctx.fillStyle = '#1E345A';
  ctx.fillRect(9, 34, 22, 12);

  // Warm glowing arcade glass doors
  drawRectOutline(ctx, 38, 32, 16, 20, '#1B2742');
  ctx.fillStyle = '#FFE08A';
  ctx.fillRect(40, 34, 5, 11);
  ctx.fillRect(47, 34, 5, 11);
  ctx.fillStyle = '#FFF9DF';
  ctx.fillRect(41, 35, 1, 4);
  ctx.fillRect(48, 35, 1, 4);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(44, 46, 2, 2);
  ctx.fillRect(46, 46, 2, 2);

  // Mini side poster
  drawRectOutline(ctx, 55, 34, 4, 8, PALETTE.gold);

  return {
    width: w,
    height: h,
    base: c,
    drawOverlay: (ctx, x, y, time, cleared) => {
      // Chasing marquee lights around arcade sign
      const phase = Math.floor(time * 5) % 2;
      for (let i = 0; i < 8; i++) {
        const bx = x + 6 + i * 7;
        const on = (i + phase) % 2 === 0;
        ctx.fillStyle = on ? PALETTE.goldLight : PALETTE.cobalt;
        ctx.fillRect(bx, y + 6, 2, 2);
        ctx.fillRect(bx, y + 17, 2, 2);
      }

      // Festive twinkling holiday lights across Arcade eave!
      drawChristmasLights(ctx, x + 4, y + 18, 56, time, 7);

      // Inside CRT screen: red warning blink vs golden original star
      if (cleared) {
        ctx.fillStyle = PALETTE.jade;
        ctx.fillRect(x + 9, y + 34, 22, 12);
        ctx.fillStyle = PALETTE.goldLight;
        ctx.fillRect(x + 19, y + 36, 2, 8);
        ctx.fillRect(x + 16, y + 39, 8, 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + 19, y + 39, 2, 2);
      } else {
        const blink = Math.floor(time * 4) % 2 === 0;
        ctx.fillStyle = blink ? PALETTE.red : '#471923';
        ctx.fillRect(x + 11, y + 36, 18, 8);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + 19, y + 37, 2, 4);
        ctx.fillRect(x + 19, y + 42, 2, 1);
      }
    },
  };
}

// 3. SG Esports Booth (64x56)
function buildEsports(): BuildingRenderer {
  const w = 64;
  const h = 56;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(26,30,46,0.2)';
  ctx.fillRect(2, 52, 60, 4);

  // Back booth wall
  drawRectOutline(ctx, 6, 20, 52, 32, '#2B324A');
  ctx.fillStyle = '#3B4566';
  ctx.fillRect(7, 21, 50, 14);

  // Steel canopy poles
  ctx.fillStyle = PALETTE.metalDark;
  ctx.fillRect(6, 22, 3, 30);
  ctx.fillRect(55, 22, 3, 30);
  ctx.fillStyle = PALETTE.metalLight;
  ctx.fillRect(7, 22, 1, 30);
  ctx.fillRect(56, 22, 1, 30);

  // Tournament banner canopy roof
  drawRectOutline(ctx, 2, 6, 60, 16, PALETTE.cobalt);
  // Gold racing stripes
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(3, 7, 58, 3);
  ctx.fillStyle = PALETTE.cobaltDark;
  ctx.fillRect(3, 18, 58, 3);
  // Triangular roof trim
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.gold : '#FFFFFF';
    ctx.fillRect(6 + i * 9, 20, 5, 2);
  }
  drawTinyText(ctx, 'ESPORTS', 32, 11, '#FFFFFF');
  drawSnowCap(ctx, 2, 5, 60, 10);

  // Gaming desk + twin monitors
  drawRectOutline(ctx, 10, 38, 44, 10, PALETTE.inkSoft);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(11, 39, 42, 1);
  // Monitors
  drawRectOutline(ctx, 13, 30, 14, 9, '#1A263D');
  ctx.fillStyle = '#85C4E8';
  ctx.fillRect(14, 31, 12, 6);
  drawRectOutline(ctx, 37, 30, 14, 9, '#1A263D');
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(38, 31, 12, 6);

  // Contract podium on front right
  drawRectOutline(ctx, 27, 36, 10, 12, PALETTE.wood);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(29, 34, 6, 5);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(30, 35, 4, 1);
  ctx.fillRect(30, 37, 3, 1);

  return {
    width: w,
    height: h,
    base: c,
    drawOverlay: (ctx, x, y, time, cleared) => {
      // Fluttering checkered pennants on canopy corners
      const wave = Math.sin(time * 5) > 0 ? 0 : 1;
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(x + 4, y + 0, 2, 7);
      ctx.fillRect(x + 58, y + 0, 2, 7);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(x + 6, y + 1 + wave, 5, 3);
      ctx.fillStyle = PALETTE.red;
      ctx.fillRect(x + 53, y + 1 + (1 - wave), 5, 3);

      // Festive twinkling Christmas string lights along Esports canopy edge!
      drawChristmasLights(ctx, x + 4, y + 21, 56, time, 6);

      // Glowing seal on podium
      if (cleared) {
        ctx.fillStyle = PALETTE.jadeLight;
        ctx.fillRect(x + 30, y + 32, 4, 4);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + 31, y + 33, 2, 2);
      } else if (Math.floor(time * 3.5) % 2 === 0) {
        ctx.fillStyle = PALETTE.redBright;
        ctx.fillRect(x + 30, y + 32, 4, 4);
      }
    },
  };
}

// 4. KopiGo Server Room (64x56)
function buildServer(): BuildingRenderer {
  const w = 64;
  const h = 56;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(26,30,46,0.22)';
  ctx.fillRect(2, 52, 60, 4);

  // Industrial steel & teal enclosure
  drawRectOutline(ctx, 4, 16, 56, 36, '#435166');
  ctx.fillStyle = '#5E6E85';
  ctx.fillRect(5, 17, 54, 4);
  ctx.fillStyle = '#2B3545';
  ctx.fillRect(5, 45, 54, 6);

  // Roof ledge + hazard stripe
  drawRectOutline(ctx, 2, 8, 60, 10, '#2B3545');
  drawTinyText(ctx, 'KOPIGO', 32, 10, '#FFD166');
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.gold : PALETTE.ink;
    ctx.fillRect(4 + i * 6, 17, 4, 2);
  }

  // AC unit on roof left with light snow cap
  drawRectOutline(ctx, 6, 2, 12, 8, '#8E9CB2');
  ctx.fillStyle = '#2B3545';
  ctx.fillRect(8, 3, 6, 6);
  drawSnowCap(ctx, 19, 7, 27, 9);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(6, 2, 12, 1);

  // Glass-front server rack bays
  drawRectOutline(ctx, 8, 22, 22, 24, '#182130');
  drawRectOutline(ctx, 34, 22, 22, 24, '#182130');
  for (let ry = 25; ry <= 41; ry += 5) {
    ctx.fillStyle = '#2F3D54';
    ctx.fillRect(10, ry, 18, 4);
    ctx.fillRect(36, ry, 18, 4);
  }

  return {
    width: w,
    height: h,
    base: c,
    drawOverlay: (ctx, x, y, time, cleared) => {
      // Spinning roof AC fan
      const spin = Math.floor(time * 8) % 2;
      ctx.fillStyle = '#CED9EA';
      if (spin === 0) {
        ctx.fillRect(x + 10, y + 3, 2, 6);
        ctx.fillRect(x + 8, y + 5, 6, 2);
      } else {
        ctx.fillRect(x + 9, y + 4, 4, 4);
      }

      // Festive fairy-light string along KopiGo upper steel lip!
      drawChristmasLights(ctx, x + 4, y + 19, 56, time, 6);

      // Server rack LEDs
      for (let i = 0; i < 4; i++) {
        const ly = y + 26 + i * 5;
        if (cleared) {
          const steady = (i + Math.floor(time * 2)) % 3 !== 0;
          ctx.fillStyle = steady ? PALETTE.jadeLight : PALETTE.cyan;
          ctx.fillRect(x + 12, ly, 2, 2);
          ctx.fillRect(x + 16, ly, 2, 2);
          ctx.fillRect(x + 38, ly, 2, 2);
          ctx.fillRect(x + 42, ly, 2, 2);
        } else {
          const alert = (i + Math.floor(time * 6)) % 2 === 0;
          ctx.fillStyle = alert ? PALETTE.redBright : PALETTE.amber;
          ctx.fillRect(x + 12, ly, 2, 2);
          ctx.fillRect(x + 38, ly, 2, 2);
          ctx.fillStyle = alert ? '#FFFFFF' : PALETTE.red;
          ctx.fillRect(x + 16, ly, 2, 2);
          ctx.fillRect(x + 42, ly, 2, 2);
        }
      }

      // Strobe beacon on roof right
      const strobe = Math.floor(time * 6) % 2 === 0;
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(x + 48, y + 3, 6, 5);
      ctx.fillStyle = cleared ? PALETTE.jadeLight : strobe ? PALETTE.redBright : '#7A1C1C';
      ctx.fillRect(x + 49, y + 4, 4, 3);

      // Electric sparks when breached
      if (!cleared) {
        const sp = Math.floor(time * 10) % 5;
        if (sp < 2) {
          ctx.fillStyle = PALETTE.cyanLight;
          ctx.fillRect(x + 28 + sp, y + 28, 2, 1);
          ctx.fillRect(x + 31, y + 30 + sp, 1, 2);
          ctx.fillStyle = PALETTE.goldLight;
          ctx.fillRect(x + 30, y + 26, 2, 2);
        }
      } else {
        // Subtle green firewall shimmer strip
        const scanY = Math.floor((time * 12) % 20);
        ctx.fillStyle = 'rgba(86, 216, 155, 0.35)';
        ctx.fillRect(x + 9, y + 23 + scanY, 20, 2);
        ctx.fillRect(x + 35, y + 23 + scanY, 20, 2);
      }
    },
  };
}

// 5. LexiBot AI Desk (56x44) — open-air cyber pavilion right off the promenade
function buildAiDesk(): BuildingRenderer {
  const w = 56;
  const h = 44;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(26,30,46,0.18)';
  ctx.fillRect(3, 40, 50, 4);

  // Twin columns holding canopy
  drawRectOutline(ctx, 4, 14, 4, 28, '#C8D6EB');
  drawRectOutline(ctx, 48, 14, 4, 28, '#C8D6EB');

  // Sleek frosted cyan-cobalt roof with snowcap
  drawRectOutline(ctx, 2, 8, 52, 10, PALETTE.cobalt);
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillRect(3, 9, 50, 2);
  drawTinyText(ctx, 'AI DESK', 28, 11, '#FFFFFF');
  drawSnowCap(ctx, 2, 7, 52, 9);

  // Twin antennas
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(10, 2, 2, 7);
  ctx.fillRect(44, 2, 2, 7);
  ctx.fillStyle = PALETTE.cyanLight;
  ctx.fillRect(9, 1, 4, 3);
  ctx.fillRect(43, 1, 4, 3);

  // Wood + glass smart desk
  drawRectOutline(ctx, 8, 28, 40, 12, PALETTE.woodLight);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(9, 32, 38, 7);
  drawRectOutline(ctx, 13, 24, 14, 6, '#142238');
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillRect(14, 25, 12, 4);

  return {
    width: w,
    height: h,
    base: c,
    drawOverlay: (ctx, x, y, time, cleared) => {
      // Festive Christmas lights along AI Desk canopy underside!
      drawChristmasLights(ctx, x + 4, y + 17, 48, time, 6);

      // Floating hologram scroll above desk
      const bob = Math.round(Math.sin(time * 4) * 1.5);
      const hx = x + 31;
      const hy = y + 20 + bob;
      ctx.fillStyle = cleared ? 'rgba(86,216,155,0.28)' : 'rgba(255,97,99,0.28)';
      ctx.fillRect(hx - 2, hy - 1, 14, 10);
      drawRectOutline(ctx, hx, hy, 10, 8, cleared ? PALETTE.jadeLight : PALETTE.cyanLight);
      ctx.fillStyle = cleared ? '#FFFFFF' : PALETTE.red;
      ctx.fillRect(hx + 2, hy + 2, 6, 1);
      ctx.fillRect(hx + 2, hy + 4, cleared ? 5 : 4, 1);
      ctx.fillRect(hx + 2, hy + 6, 3, 1);
      // Antenna pulse dots
      const p = Math.floor(time * 4) % 2 === 0;
      ctx.fillStyle = p ? PALETTE.goldLight : PALETTE.cyanLight;
      ctx.fillRect(x + 10, y + 1, 2, 2);
      ctx.fillRect(x + 44, y + 1, 2, 2);
    },
  };
}

// 6. CLW HQ Terminal (80x60) — Grand top-center NP Computing with Law landmark
function buildHq(): BuildingRenderer {
  const w = 80;
  const h = 60;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(26,30,46,0.22)';
  ctx.fillRect(2, 56, 76, 4);

  // Frosty stone facade
  drawRectOutline(ctx, 4, 18, 72, 39, '#F3F8FD');
  ctx.fillStyle = '#CFE0F2';
  ctx.fillRect(5, 49, 70, 7);

  // Sapphire stepped gable roof with alpine snowcaps & icicles
  drawRectOutline(ctx, 2, 10, 76, 11, PALETTE.cobalt);
  drawRectOutline(ctx, 10, 4, 60, 8, PALETTE.cobaltLight);
  drawRectOutline(ctx, 20, 0, 40, 6, PALETTE.cobaltDark);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(3, 19, 74, 2);
  ctx.fillRect(22, 1, 36, 1);
  drawSnowCap(ctx, 20, 0, 40, 0);
  drawSnowCap(ctx, 10, 4, 11, 0);
  drawSnowCap(ctx, 59, 4, 11, 0);
  drawSnowCap(ctx, 2, 10, 10, 6);
  drawSnowCap(ctx, 68, 10, 10, 6);

  // Grand CLW N16 banner
  drawRectOutline(ctx, 16, 11, 48, 8, '#102447');
  drawTinyText(ctx, 'CLW N16 HQ', 40, 13, PALETTE.goldLight);

  // Twin frosted stone columns framing entrance
  drawRectOutline(ctx, 22, 24, 6, 32, '#FFFFFF');
  ctx.fillStyle = '#D1E2F3';
  ctx.fillRect(26, 25, 1, 30);
  drawRectOutline(ctx, 52, 24, 6, 32, '#FFFFFF');
  ctx.fillStyle = '#D1E2F3';
  ctx.fillRect(56, 25, 1, 30);

  // Cozy golden glowing side windows
  drawWindowGlint(ctx, 9, 28, 10, 12, '#FFE08A', '#B57B1E');
  drawWindowGlint(ctx, 61, 28, 10, 12, '#FFE08A', '#B57B1E');

  // Double warm glowing entrance doors
  drawRectOutline(ctx, 30, 34, 20, 22, PALETTE.cobaltDark);
  ctx.fillStyle = '#FFE49E';
  ctx.fillRect(32, 36, 7, 19);
  ctx.fillRect(41, 36, 7, 19);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(33, 38, 2, 6);
  ctx.fillRect(42, 38, 2, 6);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(38, 45, 1, 3);
  ctx.fillRect(41, 45, 1, 3);

  // Recessed housing for 6-LED Street Status Board above door
  drawRectOutline(ctx, 29, 23, 22, 8, '#141B29');

  // Twin festive Christmas wreaths framing the grand CLW HQ entrance columns!
  drawWreath(ctx, 25, 36);
  drawWreath(ctx, 55, 36);

  // Welcome mat
  drawRectOutline(ctx, 31, 56, 18, 3, PALETTE.cobalt);

  drawPottedPlant(ctx, 1, 48);
  drawPottedPlant(ctx, 73, 48);

  return {
    width: w,
    height: h,
    base: c,
    drawOverlay: (ctx, x, y, time, _cleared, completedCount) => {
      // Twinkling Christmas lights across grand HQ cornice!
      drawChristmasLights(ctx, x + 4, y + 20, 72, time, 6);

      // Live 6-LED status board showing 0/6 -> 6/6 street compliance!
      for (let i = 0; i < 6; i++) {
        const lx = x + 31 + i * 3;
        const lit = i < completedCount;
        const pulse = completedCount === 6 && Math.floor(time * 6 + i) % 2 === 0;
        ctx.fillStyle = lit ? (pulse ? PALETTE.goldLight : PALETTE.jadeLight) : '#384259';
        ctx.fillRect(lx, y + 25, 2, 4);
      }

      // Beacon finial glow when all 6 complete
      if (completedCount === 6) {
        const glow = Math.sin(time * 6) > 0;
        ctx.fillStyle = glow ? PALETTE.goldLight : PALETTE.jadeLight;
        ctx.fillRect(x + 38, y - 2, 4, 3);
      }
    },
  };
}

let cachedBuildings: Record<MissionId, BuildingRenderer> | null = null;

export function getBuildings(): Record<MissionId, BuildingRenderer> {
  if (cachedBuildings) return cachedBuildings;
  cachedBuildings = {
    boba: buildBoba(),
    arcade: buildArcade(),
    esports: buildEsports(),
    server: buildServer(),
    ai: buildAiDesk(),
    hq: buildHq(),
  };
  return cachedBuildings;
}
