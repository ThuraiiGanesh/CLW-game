import type { MissionId } from '../data/missions';
import { PALETTE } from './palette';
import { createCanvas, drawRectOutline } from './pixelArt';
import type { Facing } from './sprites';

export const TILE_SIZE = 16;
export const MAP_COLS = 22;
export const MAP_ROWS = 54;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE;
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE;

export interface TileCoord {
  x: number;
  y: number;
}

export interface StationDef {
  id: MissionId;
  order: number;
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

export interface RouteGateDef {
  id: string;
  requires: MissionId;
  y: number;
  xStart: number;
  xEnd: number;
  label: string;
}

export const SPAWN_TILE: TileCoord = { x: 10, y: 50 };

/**
 * 6 sequential stops ascending a winding Pokémon-style route:
 * South Entrance → Stop 1 (SW) → Gate 1 → Stop 2 (SE) → Gate 2 → Stop 3 (W)
 * → Gate 3 (Crosswalk) → Stop 4 (E) → Gate 4 → Stop 5 (NW) → Gate 5 → Stop 6 (Summit HQ).
 */
export const STATIONS: StationDef[] = [
  {
    id: 'boba',
    order: 1,
    tileX: 2,
    tileY: 42,
    colW: 4,
    colH: 3,
    drawX: 2 * 16,
    drawY: 41 * 16 + 8,
    sortY: 45 * 16,
    npcTile: { x: 4, y: 45 },
    interactTile: { x: 4, y: 46 },
    faceOnArrive: 'up',
    label: 'BobaDrop',
  },
  {
    id: 'arcade',
    order: 2,
    tileX: 16,
    tileY: 34,
    colW: 4,
    colH: 3,
    drawX: 16 * 16,
    drawY: 33 * 16 + 8,
    sortY: 37 * 16,
    npcTile: { x: 17, y: 37 },
    interactTile: { x: 17, y: 38 },
    faceOnArrive: 'up',
    label: 'Arcade',
  },
  {
    id: 'esports',
    order: 3,
    tileX: 2,
    tileY: 26,
    colW: 4,
    colH: 3,
    drawX: 2 * 16,
    drawY: 25 * 16 + 8,
    sortY: 29 * 16,
    npcTile: { x: 4, y: 29 },
    interactTile: { x: 4, y: 30 },
    faceOnArrive: 'up',
    label: 'Esports',
  },
  {
    id: 'server',
    order: 4,
    tileX: 16,
    tileY: 17,
    colW: 4,
    colH: 3,
    drawX: 16 * 16,
    drawY: 16 * 16 + 8,
    sortY: 20 * 16,
    npcTile: { x: 17, y: 20 },
    interactTile: { x: 17, y: 21 },
    faceOnArrive: 'up',
    label: 'Server',
  },
  {
    id: 'ai',
    order: 5,
    tileX: 4,
    tileY: 10,
    colW: 3,
    colH: 2,
    drawX: 4 * 16 - 4,
    drawY: 9 * 16 + 4,
    sortY: 12 * 16,
    npcTile: { x: 5, y: 12 },
    interactTile: { x: 5, y: 13 },
    faceOnArrive: 'up',
    label: 'AI Desk',
  },
  {
    id: 'hq',
    order: 6,
    tileX: 8,
    tileY: 1,
    colW: 5,
    colH: 3,
    drawX: 8 * 16,
    drawY: 4,
    sortY: 4 * 16,
    npcTile: { x: 10, y: 4 },
    interactTile: { x: 10, y: 5 },
    faceOnArrive: 'up',
    label: 'CLW HQ',
  },
];

export const STATION_MAP: Record<MissionId, StationDef> = Object.fromEntries(
  STATIONS.map((s) => [s.id, s]),
) as Record<MissionId, StationDef>;

export const ROUTE_GATES: RouteGateDef[] = [
  { id: 'gate1', requires: 'boba', y: 42, xStart: 9, xEnd: 11, label: 'STOP 1' },
  { id: 'gate2', requires: 'arcade', y: 34, xStart: 10, xEnd: 12, label: 'STOP 2' },
  { id: 'gate3', requires: 'esports', y: 25, xStart: 9, xEnd: 11, label: 'STOP 3' },
  { id: 'gate4', requires: 'server', y: 17, xStart: 10, xEnd: 12, label: 'STOP 4' },
  { id: 'gate5', requires: 'ai', y: 9, xStart: 9, xEnd: 12, label: 'STOP 5' },
];

/**
 * Animated ground chevrons guiding players smoothly along each leg of the trail.
 */
export interface RouteArrow {
  legIndex: number; // 0 = before Stop 1, 1 = Stop 1 -> Stop 2, ..., 5 = Stop 5 -> Stop 6
  x: number;
  y: number;
  dir: Facing;
}

export const ROUTE_ARROWS: RouteArrow[] = [
  // Leg 0: Spawn -> BobaDrop (SW)
  { legIndex: 0, x: 10, y: 48, dir: 'up' },
  { legIndex: 0, x: 7, y: 47, dir: 'left' },
  { legIndex: 0, x: 5, y: 47, dir: 'left' },
  // Leg 1: BobaDrop -> Gate 1 -> Arcade (SE)
  { legIndex: 1, x: 7, y: 47, dir: 'right' },
  { legIndex: 1, x: 10, y: 44, dir: 'up' },
  { legIndex: 1, x: 10, y: 40, dir: 'up' },
  { legIndex: 1, x: 13, y: 39, dir: 'right' },
  { legIndex: 1, x: 15, y: 39, dir: 'right' },
  // Leg 2: Arcade -> Gate 2 -> Esports (W)
  { legIndex: 2, x: 14, y: 39, dir: 'left' },
  { legIndex: 2, x: 11, y: 36, dir: 'up' },
  { legIndex: 2, x: 11, y: 32, dir: 'up' },
  { legIndex: 2, x: 8, y: 31, dir: 'left' },
  { legIndex: 2, x: 6, y: 31, dir: 'left' },
  // Leg 3: Esports -> Gate 3 -> Crosswalk -> Server (E)
  { legIndex: 3, x: 7, y: 31, dir: 'right' },
  { legIndex: 3, x: 10, y: 28, dir: 'up' },
  { legIndex: 3, x: 10, y: 23, dir: 'up' },
  { legIndex: 3, x: 14, y: 22, dir: 'right' },
  { legIndex: 3, x: 16, y: 22, dir: 'right' },
  // Leg 4: Server -> Gate 4 -> AI Desk (NW)
  { legIndex: 4, x: 14, y: 22, dir: 'left' },
  { legIndex: 4, x: 11, y: 19, dir: 'up' },
  { legIndex: 4, x: 11, y: 15, dir: 'up' },
  { legIndex: 4, x: 8, y: 14, dir: 'left' },
  { legIndex: 4, x: 6, y: 14, dir: 'left' },
  // Leg 5: AI Desk -> Gate 5 -> CLW HQ Summit
  { legIndex: 5, x: 8, y: 14, dir: 'right' },
  { legIndex: 5, x: 10, y: 11, dir: 'up' },
  { legIndex: 5, x: 10, y: 7, dir: 'up' },
];

export type TileKind = 'grass' | 'plaza' | 'sidewalk' | 'road' | 'crosswalk';

export function getTileKind(x: number, y: number): TileKind {
  // Scenic east-west campus road cutting cleanly between Gate 3 and Stop 4
  if (y === 22 || y === 23) {
    if (x >= 9 && x <= 11) return 'crosswalk';
    return 'road';
  }

  // Summit Plaza in front of CLW HQ (Stop 6)
  if (x >= 6 && x <= 14 && y >= 4 && y <= 8) return 'plaza';
  // Gate 5 connector north of AI Desk
  if (x >= 9 && x <= 12 && y >= 9 && y <= 15) return 'sidewalk';
  // West wing to AI Desk (Stop 5)
  if (x >= 3 && x <= 12 && y >= 13 && y <= 15) return 'sidewalk';
  // Gate 4 vertical trail between Server & AI bend
  if (x >= 10 && x <= 12 && y >= 15 && y <= 21) return 'sidewalk';
  // East wing to KopiGo Server Room (Stop 4)
  if (x >= 10 && x <= 19 && y >= 21 && y <= 21) return 'sidewalk';
  // Gate 3 vertical trail (under road crosswalk)
  if (x >= 9 && x <= 11 && y >= 24 && y <= 32) return 'sidewalk';
  // West wing to Esports Booth (Stop 3)
  if (x >= 2 && x <= 11 && y >= 30 && y <= 32) return 'sidewalk';
  // Gate 2 vertical trail
  if (x >= 10 && x <= 12 && y >= 32 && y <= 40) return 'sidewalk';
  // East wing to PixelForge Arcade (Stop 2)
  if (x >= 10 && x <= 19 && y >= 38 && y <= 40) return 'sidewalk';
  // Gate 1 vertical trail
  if (x >= 9 && x <= 11 && y >= 40 && y <= 48) return 'sidewalk';
  // West wing to BobaDrop (Stop 1)
  if (x >= 2 && x <= 11 && y >= 46 && y <= 48) return 'sidewalk';
  // South Entrance Welcome Courtyard
  if (x >= 8 && x <= 12 && y >= 49 && y <= 51) return 'plaza';

  return 'grass';
}

export function isWalkableTerrain(x: number, y: number): boolean {
  if (x <= 0 || x >= MAP_COLS - 1 || y <= 0 || y >= MAP_ROWS - 1) return false;
  const kind = getTileKind(x, y);
  // Keep players neatly on the winding trail & courtyards — grass edges are scenic walls
  return kind !== 'grass';
}

export interface PropPlacement {
  kind: 'tree' | 'lamp' | 'bench' | 'fountain';
  tileX: number;
  tileY: number;
  solid: boolean;
}

export const MAP_PROPS: PropPlacement[] = [
  // Scenic campus fountain beside summit plaza entrance
  { kind: 'fountain', tileX: 15, tileY: 6, solid: true },
  // Cozy rest benches flanking checkpoints
  { kind: 'bench', tileX: 13, tileY: 48, solid: true },
  { kind: 'bench', tileX: 14, tileY: 32, solid: true },
  { kind: 'bench', tileX: 6, tileY: 18, solid: true },
  // Campus lampposts guiding the S-curve trail at night/day
  { kind: 'lamp', tileX: 12, tileY: 50, solid: true },
  { kind: 'lamp', tileX: 7, tileY: 45, solid: true },
  { kind: 'lamp', tileX: 13, tileY: 37, solid: true },
  { kind: 'lamp', tileX: 7, tileY: 29, solid: true },
  { kind: 'lamp', tileX: 13, tileY: 20, solid: true },
  { kind: 'lamp', tileX: 8, tileY: 12, solid: true },
  { kind: 'lamp', tileX: 7, tileY: 5, solid: true },
  { kind: 'lamp', tileX: 13, tileY: 5, solid: true },
  // Lush tropical rain trees framing the winding route
  { kind: 'tree', tileX: 1, tileY: 50, solid: true },
  { kind: 'tree', tileX: 4, tileY: 50, solid: true },
  { kind: 'tree', tileX: 15, tileY: 50, solid: true },
  { kind: 'tree', tileX: 18, tileY: 49, solid: true },
  { kind: 'tree', tileX: 14, tileY: 44, solid: true },
  { kind: 'tree', tileX: 18, tileY: 44, solid: true },
  { kind: 'tree', tileX: 1, tileY: 36, solid: true },
  { kind: 'tree', tileX: 5, tileY: 36, solid: true },
  { kind: 'tree', tileX: 7, tileY: 35, solid: true },
  { kind: 'tree', tileX: 14, tileY: 28, solid: true },
  { kind: 'tree', tileX: 18, tileY: 28, solid: true },
  { kind: 'tree', tileX: 1, tileY: 18, solid: true },
  { kind: 'tree', tileX: 4, tileY: 19, solid: true },
  { kind: 'tree', tileX: 15, tileY: 12, solid: true },
  { kind: 'tree', tileX: 18, tileY: 11, solid: true },
  { kind: 'tree', tileX: 1, tileY: 4, solid: true },
  { kind: 'tree', tileX: 4, tileY: 3, solid: true },
  { kind: 'tree', tileX: 16, tileY: 2, solid: true },
  { kind: 'tree', tileX: 19, tileY: 4, solid: true },
];

export function buildCollisionGrid(completedIds: Iterable<MissionId> = []): boolean[][] {
  const doneSet = new Set<MissionId>(completedIds);
  const blocked: boolean[][] = Array.from({ length: MAP_ROWS }, (_, y) =>
    Array.from({ length: MAP_COLS }, (_, x) => !isWalkableTerrain(x, y)),
  );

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

  // Keep player on the main east-west crossing rather than wandering to map edges on asphalt
  for (let x = 0; x < MAP_COLS; x++) {
    if (x < 9 || x > 19) {
      blocked[22][x] = true;
      blocked[23][x] = true;
    }
  }
  // North half of road west of crosswalk is closed; east side feeds KopiGo cleanly
  for (let x = 1; x <= 8; x++) {
    blocked[22][x] = true;
    blocked[23][x] = true;
  }

  // Solid decorative props
  for (const p of MAP_PROPS) {
    if (!p.solid) continue;
    if (p.kind === 'fountain') {
      blocked[p.tileY][p.tileX] = true;
      blocked[p.tileY][p.tileX + 1] = true;
    } else if (p.tileY >= 0 && p.tileY < MAP_ROWS && p.tileX >= 0 && p.tileX < MAP_COLS) {
      blocked[p.tileY][p.tileX] = true;
    }
  }

  // Unlockable route gates block progress until their prerequisite stop is cleared!
  for (const gate of ROUTE_GATES) {
    if (doneSet.has(gate.requires)) continue;
    for (let x = gate.xStart; x <= gate.xEnd; x++) {
      blocked[gate.y][x] = true;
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
        ctx.fillStyle = (tx + ty) % 2 === 0 ? PALETTE.grassBase : '#56A460';
        ctx.fillRect(px, py, 16, 16);
        // Subtle grass tufts & flowers
        if (r > 0.62) {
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
        if (r > 0.28 && r < 0.36) {
          ctx.fillStyle = PALETTE.grassDark;
          ctx.fillRect(px + 11, py + 3, 2, 1);
        }
      } else if (kind === 'plaza') {
        ctx.fillStyle = PALETTE.plazaEdge;
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = (tx + ty) % 2 === 0 ? PALETTE.plazaLight : PALETTE.plazaMid;
        ctx.fillRect(px + 1, py + 1, 14, 14);
        ctx.fillStyle = '#FAF6EB';
        ctx.fillRect(px + 1, py + 1, 14, 1);
        if (tx === 6 || tx === 14) {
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
        // Subtle trail border edging where sidewalk meets grass
        if (tx > 0 && getTileKind(tx - 1, ty) === 'grass') {
          ctx.fillStyle = '#7E8899';
          ctx.fillRect(px, py, 2, 16);
        }
        if (tx < MAP_COLS - 1 && getTileKind(tx + 1, ty) === 'grass') {
          ctx.fillStyle = '#7E8899';
          ctx.fillRect(px + 14, py, 2, 16);
        }
        if (ty > 0 && getTileKind(tx, ty - 1) === 'grass') {
          ctx.fillStyle = '#7E8899';
          ctx.fillRect(px, py, 16, 2);
        }
        if (ty < MAP_ROWS - 1 && getTileKind(tx, ty + 1) === 'grass') {
          ctx.fillStyle = '#7E8899';
          ctx.fillRect(px, py + 14, 16, 2);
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
        } else if (ty === 22) {
          ctx.fillStyle = '#F3D37A';
          ctx.fillRect(px + 2, py + 14, 8, 2);
        }
      }
    }
  }

  // Charming inlaid cobalt plaza diamond emblem at South Entrance spawn
  const cx = SPAWN_TILE.x * 16 + 8;
  const cy = SPAWN_TILE.y * 16 + 8;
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

  ctx.fillStyle = 'rgba(26, 30, 46, 0.22)';
  ctx.fillRect(5, 25, 16, 4);

  drawRectOutline(ctx, 10, 18, 6, 10, PALETTE.bark);
  ctx.fillStyle = PALETTE.barkDark;
  ctx.fillRect(14, 19, 1, 8);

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

  ctx.fillStyle = 'rgba(26,30,46,0.22)';
  ctx.fillRect(2, 25, 32, 4);

  drawRectOutline(ctx, 2, 10, 32, 16, '#E4D8C1');
  ctx.fillStyle = '#C3B59B';
  ctx.fillRect(3, 22, 30, 3);

  ctx.fillStyle = PALETTE.waterDeep;
  ctx.fillRect(5, 12, 26, 10);
  ctx.fillStyle = PALETTE.waterMid;
  ctx.fillRect(6, 13, 24, 7);

  ctx.fillStyle = PALETTE.waterFoam;
  const r = frame % 3;
  ctx.fillRect(8 + r * 2, 15, 5, 1);
  ctx.fillRect(22 - r * 2, 17, 6, 1);
  ctx.fillRect(14, 18 - (r === 1 ? 1 : 0), 8, 1);

  drawRectOutline(ctx, 14, 5, 8, 11, '#F2E9D8');
  ctx.fillStyle = PALETTE.waterMid;
  const jetH = frame === 1 ? 4 : frame === 2 ? 3 : 2;
  ctx.fillRect(17, 4 - jetH, 2, jetH + 2);
  ctx.fillStyle = PALETTE.waterFoam;
  ctx.fillRect(16 - (frame % 2), 6, 1, 2);
  ctx.fillRect(19 + (frame % 2), 6, 1, 2);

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
