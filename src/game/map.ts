import type { MissionId } from '../data/missions';
import { PALETTE } from './palette';
import { createCanvas, drawRectOutline } from './pixelArt';
import type { Facing } from './sprites';

export const TILE_SIZE = 16;
export const MAP_COLS = 24;
export const MAP_ROWS = 20;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE;
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE;

export interface TileCoord {
  x: number;
  y: number;
}

export interface StationDef {
  id: MissionId;
  /** Top-left tile of building footprint */
  tileX: number;
  tileY: number;
  /** Tile width/height of collision footprint */
  colW: number;
  colH: number;
  /** Pixel draw anchor (top-left of sprite) */
  drawX: number;
  drawY: number;
  /** Bottom Y for depth sorting */
  sortY: number;
  /** NPC standing tile */
  npcTile: TileCoord;
  /** Guaranteed walkable tile where player stands to talk */
  interactTile: TileCoord;
  /** Direction player should face on arrival */
  faceOnArrive: Facing;
  /** Short map nameplate */
  label: string;
}

export const SPAWN_TILE: TileCoord = { x: 11, y: 15 };

export const STATIONS: StationDef[] = [
  {
    id: 'hq',
    tileX: 9,
    tileY: 1,
    colW: 5,
    colH: 3,
    drawX: 9 * 16,
    drawY: 4,
    sortY: 4 * 16,
    npcTile: { x: 11, y: 4 },
    interactTile: { x: 11, y: 5 },
    faceOnArrive: 'up',
    label: 'CLW HQ',
  },
  {
    id: 'boba',
    tileX: 2,
    tileY: 3,
    colW: 4,
    colH: 3,
    drawX: 2 * 16,
    drawY: 2 * 16 + 8,
    sortY: 6 * 16,
    npcTile: { x: 4, y: 6 },
    interactTile: { x: 4, y: 7 },
    faceOnArrive: 'up',
    label: 'BobaDrop',
  },
  {
    id: 'arcade',
    tileX: 18,
    tileY: 3,
    colW: 4,
    colH: 3,
    drawX: 18 * 16,
    drawY: 2 * 16 + 8,
    sortY: 6 * 16,
    npcTile: { x: 19, y: 6 },
    interactTile: { x: 19, y: 7 },
    faceOnArrive: 'up',
    label: 'Arcade',
  },
  {
    id: 'esports',
    tileX: 2,
    tileY: 11,
    colW: 4,
    colH: 3,
    drawX: 2 * 16,
    drawY: 10 * 16 + 8,
    sortY: 14 * 16,
    npcTile: { x: 4, y: 14 },
    interactTile: { x: 4, y: 15 },
    faceOnArrive: 'up',
    label: 'Esports',
  },
  {
    id: 'server',
    tileX: 18,
    tileY: 11,
    colW: 4,
    colH: 3,
    drawX: 18 * 16,
    drawY: 10 * 16 + 8,
    sortY: 14 * 16,
    npcTile: { x: 19, y: 14 },
    interactTile: { x: 19, y: 15 },
    faceOnArrive: 'up',
    label: 'Server',
  },
  {
    id: 'ai',
    tileX: 10,
    tileY: 11,
    colW: 3,
    colH: 2,
    drawX: 10 * 16 - 4,
    drawY: 10 * 16 + 4,
    sortY: 13 * 16,
    npcTile: { x: 11, y: 13 },
    interactTile: { x: 11, y: 14 },
    faceOnArrive: 'up',
    label: 'AI Desk',
  },
];

export const STATION_MAP: Record<MissionId, StationDef> = Object.fromEntries(
  STATIONS.map((s) => [s.id, s]),
) as Record<MissionId, StationDef>;

// Decorative props positioned carefully so main avenues stay wide and clean
export interface PropPlacement {
  kind: 'tree' | 'lamp' | 'bench' | 'sign' | 'fountain';
  tileX: number;
  tileY: number;
  solid: boolean;
}

export const MAP_PROPS: PropPlacement[] = [
  // Shimmering central plaza fountain
  { kind: 'fountain', tileX: 11, tileY: 7, solid: true },
  // Benches flanking the plaza
  { kind: 'bench', tileX: 8, tileY: 6, solid: true },
  { kind: 'bench', tileX: 15, tileY: 6, solid: true },
  // Glowing campus lampposts along main promenade
  { kind: 'lamp', tileX: 7, tileY: 9, solid: true },
  { kind: 'lamp', tileX: 16, tileY: 9, solid: true },
  { kind: 'lamp', tileX: 7, tileY: 15, solid: true },
  { kind: 'lamp', tileX: 16, tileY: 15, solid: true },
  // Border rain trees framing NP LegalTech Street
  { kind: 'tree', tileX: 0, tileY: 0, solid: true },
  { kind: 'tree', tileX: 1, tileY: 0, solid: true },
  { kind: 'tree', tileX: 6, tileY: 0, solid: true },
  { kind: 'tree', tileX: 16, tileY: 0, solid: true },
  { kind: 'tree', tileX: 22, tileY: 0, solid: true },
  { kind: 'tree', tileX: 0, tileY: 4, solid: true },
  { kind: 'tree', tileX: 23, tileY: 4, solid: true },
  { kind: 'tree', tileX: 0, tileY: 10, solid: true },
  { kind: 'tree', tileX: 23, tileY: 10, solid: true },
  { kind: 'tree', tileX: 0, tileY: 17, solid: true },
  { kind: 'tree', tileX: 2, tileY: 18, solid: true },
  { kind: 'tree', tileX: 6, tileY: 18, solid: true },
  { kind: 'tree', tileX: 17, tileY: 18, solid: true },
  { kind: 'tree', tileX: 21, tileY: 18, solid: true },
  { kind: 'tree', tileX: 23, tileY: 17, solid: true },
];

export type TileKind = 'grass' | 'plaza' | 'sidewalk' | 'road' | 'crosswalk';

export function getTileKind(x: number, y: number): TileKind {
  // Horizontal east-west boulevard (rows 8–9)
  if (y === 8 || y === 9) {
    if (x === 10 || x === 11 || x === 12 || x === 13) return 'crosswalk';
    if (x === 4 || x === 5 || x === 18 || x === 19) return 'crosswalk';
    return 'road';
  }
  // Vertical central NP plaza leading from CLW HQ down to spawn
  if (x >= 8 && x <= 15 && y >= 4 && y <= 16) return 'plaza';
  // Sidewalks flanking boulevard & leading to all 4 side stations
  if (y === 7 || y === 10) {
    if (x >= 1 && x <= 22) return 'sidewalk';
  }
  if (y >= 6 && y <= 16 && (x >= 2 && x <= 6)) return 'sidewalk';
  if (y >= 6 && y <= 16 && (x >= 17 && x <= 21)) return 'sidewalk';
  // Entryway aprons directly in front of HQ and side kiosks
  if (y === 16 && x >= 6 && x <= 17) return 'sidewalk';
  return 'grass';
}

export function buildCollisionGrid(): boolean[][] {
  const blocked: boolean[][] = Array.from({ length: MAP_ROWS }, () =>
    Array.from({ length: MAP_COLS }, () => false),
  );

  // Outer perimeter hedge/fence margin
  for (let x = 0; x < MAP_COLS; x++) {
    blocked[0][x] = true;
    blocked[MAP_ROWS - 1][x] = true;
  }
  for (let y = 0; y < MAP_ROWS; y++) {
    blocked[y][0] = true;
    blocked[y][MAP_COLS - 1] = true;
  }

  // Station building footprints + NPC tiles
  for (const s of STATIONS) {
    for (let dy = 0; dy < s.colH; dy++) {
      for (let dx = 0; dx < s.colW; dx++) {
        const tx = s.tileX + dx;
        const ty = s.tileY + dy;
        if (ty >= 0 && ty < MAP_ROWS && tx >= 0 && tx < MAP_COLS) {
          blocked[ty][tx] = true;
        }
      }
    }
    blocked[s.npcTile.y][s.npcTile.x] = true;
  }

  // Props (fountain occupies 2x2 center)
  for (const p of MAP_PROPS) {
    if (!p.solid) continue;
    if (p.kind === 'fountain') {
      blocked[p.tileY][p.tileX] = true;
      blocked[p.tileY][p.tileX + 1] = true;
    } else if (p.tileY >= 0 && p.tileY < MAP_ROWS && p.tileX >= 0 && p.tileX < MAP_COLS) {
      blocked[p.tileY][p.tileX] = true;
    }
  }

  // Guarantee spawn and all station interact tiles stay walkable
  blocked[SPAWN_TILE.y][SPAWN_TILE.x] = false;
  for (const s of STATIONS) {
    blocked[s.interactTile.y][s.interactTile.x] = false;
  }

  return blocked;
}

export interface BakedMapAssets {
  ground: HTMLCanvasElement;
  trees: HTMLCanvasElement[];
  fountain: HTMLCanvasElement[];
  lamp: HTMLCanvasElement;
  bench: HTMLCanvasElement;
}

function hash2d(x: number, y: number): number {
  return Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1;
}

function bakeGround(): HTMLCanvasElement {
  const c = createCanvas(WORLD_WIDTH, WORLD_HEIGHT);
  const ctx = c.getContext('2d')!;

  for (let ty = 0; ty < MAP_ROWS; ty++) {
    for (let tx = 0; tx < MAP_COLS; tx++) {
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;
      const kind = getTileKind(tx, ty);
      const r = hash2d(tx, ty);

      if (kind === 'grass') {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? PALETTE.grassBase : '#58A863';
        ctx.fillRect(px, py, 16, 16);
        // Subtle grass tufts & flowers
        if (r > 0.65) {
          ctx.fillStyle = PALETTE.grassLight;
          ctx.fillRect(px + 3, py + 5, 2, 1);
          ctx.fillRect(px + 4, py + 4, 1, 2);
          ctx.fillRect(px + 10, py + 11, 2, 1);
        } else if (r < 0.14) {
          ctx.fillStyle = r < 0.07 ? '#FFF2A6' : '#FFB5C2';
          ctx.fillRect(px + 6, py + 7, 3, 2);
          ctx.fillRect(px + 7, py + 6, 1, 4);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px + 7, py + 7, 1, 1);
        }
        if (r > 0.3 && r < 0.4) {
          ctx.fillStyle = PALETTE.grassDark;
          ctx.fillRect(px + 11, py + 3, 2, 1);
        }
      } else if (kind === 'plaza') {
        // Warm sunlit interlocking brick plaza
        ctx.fillStyle = PALETTE.plazaEdge;
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = (tx + ty) % 2 === 0 ? PALETTE.plazaLight : PALETTE.plazaMid;
        ctx.fillRect(px + 1, py + 1, 14, 14);
        ctx.fillStyle = '#FAF6EB';
        ctx.fillRect(px + 1, py + 1, 14, 1);
        // Decorative blue diamond border along plaza edges
        if (tx === 8 || tx === 15) {
          ctx.fillStyle = PALETTE.cobaltLight;
          ctx.fillRect(px + 6, py + 6, 4, 4);
          ctx.fillStyle = PALETTE.cobaltDark;
          ctx.fillRect(px + 7, py + 7, 2, 2);
        }
      } else if (kind === 'sidewalk') {
        ctx.fillStyle = PALETTE.sidewalkShadow;
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = PALETTE.sidewalk;
        ctx.fillRect(px + 1, py + 1, 14, 14);
        ctx.fillStyle = PALETTE.sidewalkLight;
        ctx.fillRect(px + 1, py + 1, 14, 2);
        // Curb edge along road
        if (ty === 7) {
          ctx.fillStyle = '#8F9AA8';
          ctx.fillRect(px, py + 14, 16, 2);
        }
        if (ty === 10) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px, py, 16, 1);
        }
      } else if (kind === 'road' || kind === 'crosswalk') {
        ctx.fillStyle = PALETTE.asphalt;
        ctx.fillRect(px, py, 16, 16);
        if (r > 0.72) {
          ctx.fillStyle = PALETTE.asphaltDark;
          ctx.fillRect(px + 3, py + 6, 2, 1);
          ctx.fillRect(px + 11, py + 12, 2, 1);
        }
        if (kind === 'crosswalk') {
          ctx.fillStyle = PALETTE.asphaltStripe;
          ctx.fillRect(px + 2, py + 2, 12, 3);
          ctx.fillRect(px + 2, py + 9, 12, 3);
        } else if (ty === 8) {
          // Dashed center line
          ctx.fillStyle = '#F3D37A';
          ctx.fillRect(px + 2, py + 14, 8, 2);
        }
      }
    }
  }

  // Charming inlaid cobalt plaza diamond emblem at spawn
  const cx = 11 * 16 + 8;
  const cy = 15 * 16 + 8;
  ctx.fillStyle = PALETTE.cobaltLight;
  ctx.fillRect(cx - 5, cy - 1, 10, 2);
  ctx.fillRect(cx - 3, cy - 3, 6, 6);
  ctx.fillRect(cx - 1, cy - 5, 2, 10);
  ctx.fillStyle = PALETTE.goldLight;
  ctx.fillRect(cx - 2, cy - 2, 4, 4);

  return c;
}

function bakeTree(frame: number): HTMLCanvasElement {
  const c = createCanvas(26, 30);
  const ctx = c.getContext('2d')!;
  const sway = frame === 1 ? 1 : 0;

  // Ground shadow
  ctx.fillStyle = 'rgba(26, 30, 46, 0.22)';
  ctx.fillRect(5, 25, 16, 4);

  // Trunk
  drawRectOutline(ctx, 10, 18, 6, 10, PALETTE.bark);
  ctx.fillStyle = PALETTE.barkDark;
  ctx.fillRect(14, 19, 1, 8);

  // Layered tropical rain-tree canopy
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(3 + sway, 6, 20, 14);
  ctx.fillRect(5 + sway, 3, 16, 18);
  ctx.fillRect(1 + sway, 9, 24, 9);

  ctx.fillStyle = PALETTE.treeDark;
  ctx.fillRect(4 + sway, 7, 18, 12);
  ctx.fillRect(6 + sway, 17, 14, 3);

  ctx.fillStyle = PALETTE.treeMid;
  ctx.fillRect(4 + sway, 5, 18, 11);
  ctx.fillRect(2 + sway, 10, 22, 6);

  ctx.fillStyle = PALETTE.treeLight;
  ctx.fillRect(6 + sway, 4, 12, 6);
  ctx.fillRect(4 + sway, 8, 7, 4);
  ctx.fillRect(15 + sway, 7, 5, 3);

  return c;
}

function bakeFountain(frame: number): HTMLCanvasElement {
  const c = createCanvas(36, 30);
  const ctx = c.getContext('2d')!;

  // Base shadow
  ctx.fillStyle = 'rgba(26,30,46,0.22)';
  ctx.fillRect(2, 25, 32, 4);

  // Outer stone rim
  drawRectOutline(ctx, 2, 10, 32, 16, '#E4D8C1');
  ctx.fillStyle = '#C3B59B';
  ctx.fillRect(3, 22, 30, 3);

  // Water basin
  ctx.fillStyle = PALETTE.waterDeep;
  ctx.fillRect(5, 12, 26, 10);
  ctx.fillStyle = PALETTE.waterMid;
  ctx.fillRect(6, 13, 24, 7);

  // Animated ripples
  ctx.fillStyle = PALETTE.waterFoam;
  const r = frame % 3;
  ctx.fillRect(8 + r * 2, 15, 5, 1);
  ctx.fillRect(22 - r * 2, 17, 6, 1);
  ctx.fillRect(14, 18 - (r === 1 ? 1 : 0), 8, 1);

  // Center pillar & spout
  drawRectOutline(ctx, 14, 5, 8, 11, '#F2E9D8');
  ctx.fillStyle = PALETTE.waterMid;
  const jetH = frame === 1 ? 4 : frame === 2 ? 3 : 2;
  ctx.fillRect(17, 4 - jetH, 2, jetH + 2);
  ctx.fillStyle = PALETTE.waterFoam;
  ctx.fillRect(16 - (frame % 2), 6, 1, 2);
  ctx.fillRect(19 + (frame % 2), 6, 1, 2);

  // Falling water arcs
  ctx.fillStyle = '#CBEEFF';
  ctx.fillRect(12, 8 + (frame % 2), 2, 4);
  ctx.fillRect(22, 9 - (frame % 2), 2, 4);

  return c;
}

function bakeLamp(): HTMLCanvasElement {
  const c = createCanvas(12, 28);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(26,30,46,0.2)';
  ctx.fillRect(3, 25, 6, 3);
  drawRectOutline(ctx, 4, 8, 4, 18, PALETTE.inkSoft);
  drawRectOutline(ctx, 2, 2, 8, 7, PALETTE.goldLight);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(4, 3, 4, 4);
  ctx.fillStyle = PALETTE.cobaltDark;
  ctx.fillRect(1, 1, 10, 2);
  return c;
}

function bakeBench(): HTMLCanvasElement {
  const c = createCanvas(20, 14);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(26,30,46,0.2)';
  ctx.fillRect(1, 11, 18, 3);
  drawRectOutline(ctx, 2, 2, 16, 4, PALETTE.woodLight);
  drawRectOutline(ctx, 1, 6, 18, 4, PALETTE.wood);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillRect(3, 10, 2, 3);
  ctx.fillRect(15, 10, 2, 3);
  return c;
}

let cachedMapAssets: BakedMapAssets | null = null;

export function getMapAssets(): BakedMapAssets {
  if (cachedMapAssets) return cachedMapAssets;
  cachedMapAssets = {
    ground: bakeGround(),
    trees: [bakeTree(0), bakeTree(1)],
    fountain: [bakeFountain(0), bakeFountain(1), bakeFountain(2)],
    lamp: bakeLamp(),
    bench: bakeBench(),
  };
  return cachedMapAssets;
}
