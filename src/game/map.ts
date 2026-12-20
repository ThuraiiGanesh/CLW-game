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

export type PropKind =
  | 'tree'
  | 'lamp'
  | 'bench'
  | 'fountain'
  | 'snowman'
  | 'hedge'
  | 'icePond'
  | 'cabin'
  | 'cafeTable'
  | 'vending'
  | 'bikeRack'
  | 'hollyBush'
  | 'sign'
  | 'xmasTree'
  | 'giftPile'
  | 'candyCane'
  | 'reindeer'
  | 'sleigh'
  | 'gingerbread';

export interface PropPlacement {
  kind: PropKind;
  tileX: number;
  tileY: number;
  solid: boolean;
  /** Optional text label for signboard props */
  label?: string;
}

export function getPropFootprint(p: PropPlacement): { w: number; h: number } {
  switch (p.kind) {
    case 'icePond':
      return { w: 4, h: 2 };
    case 'hedge':
      return { w: 3, h: 1 };
    case 'fountain':
    case 'sleigh':
      return { w: 2, h: 1 };
    case 'cabin':
    case 'xmasTree':
    case 'gingerbread':
      return { w: 2, h: 2 };
    default:
      return { w: 1, h: 1 };
  }
}

/**
 * Rich Christmas Snowy Frost Campus scenery placed exclusively on scenic snowfields
 * with zero overlapping footprints (verified by unit tests in pathfinding.test.ts).
 */
export const MAP_PROPS: PropPlacement[] = [
  // === GRAND CHRISTMAS TREES (2x2 footprint: star, garland, blinking ornaments, gifts) ===
  { kind: 'xmasTree', tileX: 3, tileY: 49, solid: true },
  { kind: 'xmasTree', tileX: 18, tileY: 42, solid: true },
  { kind: 'xmasTree', tileX: 6, tileY: 36, solid: true },
  { kind: 'xmasTree', tileX: 3, tileY: 4, solid: true },
  { kind: 'xmasTree', tileX: 17, tileY: 6, solid: true },

  // === SANTA SLEIGHS (2x1 footprint: crimson/gold runners & gift sack) ===
  { kind: 'sleigh', tileX: 15, tileY: 47, solid: true },
  { kind: 'sleigh', tileX: 15, tileY: 14, solid: true },

  // === RUDOLPH REINDEER (1x1 footprint: antlers, bell collar, blinking red nose) ===
  { kind: 'reindeer', tileX: 14, tileY: 49, solid: true },
  { kind: 'reindeer', tileX: 7, tileY: 41, solid: true },
  { kind: 'reindeer', tileX: 14, tileY: 31, solid: true },
  { kind: 'reindeer', tileX: 17, tileY: 15, solid: true },

  // === GINGERBREAD CHRISTMAS STALLS (2x2 footprint: gumdrop icing & chimney smoke) ===
  { kind: 'gingerbread', tileX: 1, tileY: 35, solid: true },
  { kind: 'gingerbread', tileX: 17, tileY: 12, solid: true },

  // === WRAPPED GIFT PILES (1x1 footprint: crimson/jade/sapphire presents) ===
  { kind: 'giftPile', tileX: 5, tileY: 50, solid: true },
  { kind: 'giftPile', tileX: 18, tileY: 44, solid: true },
  { kind: 'giftPile', tileX: 14, tileY: 41, solid: true },
  { kind: 'giftPile', tileX: 6, tileY: 38, solid: true },
  { kind: 'giftPile', tileX: 17, tileY: 30, solid: true },
  { kind: 'giftPile', tileX: 14, tileY: 17, solid: true },
  { kind: 'giftPile', tileX: 5, tileY: 6, solid: true },
  { kind: 'giftPile', tileX: 17, tileY: 8, solid: true },

  // === PEPPERMINT CANDY CANES (1x1 footprint: red/white striped with holly bow) ===
  { kind: 'candyCane', tileX: 7, tileY: 51, solid: true },
  { kind: 'candyCane', tileX: 13, tileY: 52, solid: true },
  { kind: 'candyCane', tileX: 6, tileY: 44, solid: true },
  { kind: 'candyCane', tileX: 12, tileY: 41, solid: true },
  { kind: 'candyCane', tileX: 13, tileY: 36, solid: true },
  { kind: 'candyCane', tileX: 8, tileY: 29, solid: true },
  { kind: 'candyCane', tileX: 12, tileY: 26, solid: true },
  { kind: 'candyCane', tileX: 13, tileY: 18, solid: true },
  { kind: 'candyCane', tileX: 7, tileY: 12, solid: true },
  { kind: 'candyCane', tileX: 15, tileY: 8, solid: true },

  // === LANDMARK WATER & FOUNTAIN ===
  { kind: 'fountain', tileX: 15, tileY: 6, solid: true },
  { kind: 'icePond', tileX: 14, tileY: 44, solid: true },
  { kind: 'icePond', tileX: 2, tileY: 18, solid: true },

  // === MINI ALPINE CAMPUS CABINS (2x2 footprint) ===
  { kind: 'cabin', tileX: 1, tileY: 4, solid: true },
  { kind: 'cabin', tileX: 17, tileY: 1, solid: true },
  { kind: 'cabin', tileX: 16, tileY: 48, solid: true },

  // === ZONE SIGNBOARDS (crisp 3x5 pixel bitmap font) ===
  { kind: 'sign', tileX: 13, tileY: 50, solid: true, label: 'NP N16' },
  { kind: 'sign', tileX: 7, tileY: 43, solid: true, label: 'PDPA' },
  { kind: 'sign', tileX: 14, tileY: 35, solid: true, label: 'IP' },
  { kind: 'sign', tileX: 7, tileY: 27, solid: true, label: 'TOS' },
  { kind: 'sign', tileX: 14, tileY: 19, solid: true, label: 'BREACH' },
  { kind: 'sign', tileX: 2, tileY: 11, solid: true, label: 'AI' },
  { kind: 'sign', tileX: 6, tileY: 3, solid: true, label: 'CLW' },

  // === ADORABLE SNOWMEN (2-frame fluttering scarf) ===
  { kind: 'snowman', tileX: 6, tileY: 50, solid: true },
  { kind: 'snowman', tileX: 15, tileY: 42, solid: true },
  { kind: 'snowman', tileX: 7, tileY: 34, solid: true },
  { kind: 'snowman', tileX: 13, tileY: 26, solid: true },
  { kind: 'snowman', tileX: 14, tileY: 14, solid: true },
  { kind: 'snowman', tileX: 15, tileY: 3, solid: true },

  // === TWINKLING FAIRY-LIGHT HEDGES (3x1 footprint) ===
  { kind: 'hedge', tileX: 2, tileY: 51, solid: true },
  { kind: 'hedge', tileX: 15, tileY: 52, solid: true },
  { kind: 'hedge', tileX: 3, tileY: 39, solid: true },
  { kind: 'hedge', tileX: 15, tileY: 32, solid: true },
  { kind: 'hedge', tileX: 13, tileY: 29, solid: true },
  { kind: 'hedge', tileX: 2, tileY: 16, solid: true },
  { kind: 'hedge', tileX: 16, tileY: 9, solid: true },
  { kind: 'hedge', tileX: 3, tileY: 7, solid: true },

  // === COZY CAFÉ TABLES (snow-dusted crimson umbrellas) ===
  { kind: 'cafeTable', tileX: 6, tileY: 45, solid: true },
  { kind: 'cafeTable', tileX: 13, tileY: 47, solid: true },
  { kind: 'cafeTable', tileX: 1, tileY: 44, solid: true },
  { kind: 'cafeTable', tileX: 13, tileY: 42, solid: true },
  { kind: 'cafeTable', tileX: 6, tileY: 29, solid: true },
  { kind: 'cafeTable', tileX: 16, tileY: 8, solid: true },

  // === HOT-COCOA VENDING MACHINES ===
  { kind: 'vending', tileX: 15, tileY: 35, solid: true },
  { kind: 'vending', tileX: 1, tileY: 27, solid: true },
  { kind: 'vending', tileX: 15, tileY: 18, solid: true },
  { kind: 'vending', tileX: 15, tileY: 4, solid: true },

  // === SNOW-DUSTED BIKE / SLED RACKS ===
  { kind: 'bikeRack', tileX: 16, tileY: 41, solid: true },
  { kind: 'bikeRack', tileX: 4, tileY: 36, solid: true },
  { kind: 'bikeRack', tileX: 14, tileY: 24, solid: true },
  { kind: 'bikeRack', tileX: 3, tileY: 10, solid: true },

  // === FROSTED REST BENCHES ===
  { kind: 'bench', tileX: 13, tileY: 48, solid: true },
  { kind: 'bench', tileX: 1, tileY: 49, solid: true },
  { kind: 'bench', tileX: 13, tileY: 33, solid: true },
  { kind: 'bench', tileX: 6, tileY: 33, solid: true },
  { kind: 'bench', tileX: 13, tileY: 27, solid: true },
  { kind: 'bench', tileX: 7, tileY: 18, solid: true },
  { kind: 'bench', tileX: 8, tileY: 10, solid: true },

  // === WARM GOLDEN LANTERN LAMPPOSTS (with glowing snow pools!) ===
  { kind: 'lamp', tileX: 12, tileY: 52, solid: true },
  { kind: 'lamp', tileX: 7, tileY: 49, solid: true },
  { kind: 'lamp', tileX: 8, tileY: 45, solid: true },
  { kind: 'lamp', tileX: 12, tileY: 43, solid: true },
  { kind: 'lamp', tileX: 13, tileY: 37, solid: true },
  { kind: 'lamp', tileX: 8, tileY: 37, solid: true },
  { kind: 'lamp', tileX: 7, tileY: 29, solid: true },
  { kind: 'lamp', tileX: 12, tileY: 29, solid: true },
  { kind: 'lamp', tileX: 13, tileY: 20, solid: true },
  { kind: 'lamp', tileX: 8, tileY: 20, solid: true },
  { kind: 'lamp', tileX: 8, tileY: 12, solid: true },
  { kind: 'lamp', tileX: 13, tileY: 11, solid: true },
  { kind: 'lamp', tileX: 5, tileY: 5, solid: true },
  { kind: 'lamp', tileX: 15, tileY: 5, solid: true },

  // === SNOW-CAPPED HOLLY BUSHES ===
  { kind: 'hollyBush', tileX: 5, tileY: 52, solid: false },
  { kind: 'hollyBush', tileX: 15, tileY: 49, solid: false },
  { kind: 'hollyBush', tileX: 1, tileY: 42, solid: false },
  { kind: 'hollyBush', tileX: 18, tileY: 45, solid: false },
  { kind: 'hollyBush', tileX: 13, tileY: 44, solid: false },
  { kind: 'hollyBush', tileX: 6, tileY: 42, solid: false },
  { kind: 'hollyBush', tileX: 8, tileY: 39, solid: false },
  { kind: 'hollyBush', tileX: 4, tileY: 34, solid: false },
  { kind: 'hollyBush', tileX: 19, tileY: 32, solid: false },
  { kind: 'hollyBush', tileX: 1, tileY: 32, solid: false },
  { kind: 'hollyBush', tileX: 17, tileY: 29, solid: false },
  { kind: 'hollyBush', tileX: 12, tileY: 24, solid: false },
  { kind: 'hollyBush', tileX: 6, tileY: 24, solid: false },
  { kind: 'hollyBush', tileX: 19, tileY: 16, solid: false },
  { kind: 'hollyBush', tileX: 14, tileY: 16, solid: false },
  { kind: 'hollyBush', tileX: 1, tileY: 13, solid: false },
  { kind: 'hollyBush', tileX: 7, tileY: 11, solid: false },
  { kind: 'hollyBush', tileX: 13, tileY: 9, solid: false },
  { kind: 'hollyBush', tileX: 19, tileY: 8, solid: false },
  { kind: 'hollyBush', tileX: 2, tileY: 8, solid: false },

  // === SNOW-CAPPED ALPINE EVERGREEN PINES (spaced strictly with zero overlap!) ===
  { kind: 'tree', tileX: 1, tileY: 52, solid: true },
  { kind: 'tree', tileX: 5, tileY: 49, solid: true },
  { kind: 'tree', tileX: 19, tileY: 51, solid: true },
  { kind: 'tree', tileX: 19, tileY: 47, solid: true },
  { kind: 'tree', tileX: 19, tileY: 41, solid: true },
  { kind: 'tree', tileX: 1, tileY: 39, solid: true },
  { kind: 'tree', tileX: 7, tileY: 39, solid: true },
  { kind: 'tree', tileX: 2, tileY: 40, solid: true },
  { kind: 'tree', tileX: 1, tileY: 33, solid: true },
  { kind: 'tree', tileX: 5, tileY: 34, solid: true },
  { kind: 'tree', tileX: 8, tileY: 34, solid: true },
  { kind: 'tree', tileX: 16, tileY: 31, solid: true },
  { kind: 'tree', tileX: 19, tileY: 30, solid: true },
  { kind: 'tree', tileX: 15, tileY: 27, solid: true },
  { kind: 'tree', tileX: 18, tileY: 26, solid: true },
  { kind: 'tree', tileX: 1, tileY: 24, solid: true },
  { kind: 'tree', tileX: 4, tileY: 24, solid: true },
  { kind: 'tree', tileX: 16, tileY: 24, solid: true },
  { kind: 'tree', tileX: 19, tileY: 24, solid: true },
  { kind: 'tree', tileX: 1, tileY: 20, solid: true },
  { kind: 'tree', tileX: 7, tileY: 20, solid: true },
  { kind: 'tree', tileX: 1, tileY: 16, solid: true },
  { kind: 'tree', tileX: 6, tileY: 16, solid: true },
  { kind: 'tree', tileX: 15, tileY: 11, solid: true },
  { kind: 'tree', tileX: 19, tileY: 10, solid: true },
  { kind: 'tree', tileX: 1, tileY: 9, solid: true },
  { kind: 'tree', tileX: 19, tileY: 5, solid: true },
  { kind: 'tree', tileX: 16, tileY: 2, solid: true },
  { kind: 'tree', tileX: 4, tileY: 2, solid: true },
  { kind: 'tree', tileX: 1, tileY: 1, solid: true },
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

  // Solid decorative props (single source of truth via getPropFootprint!)
  for (const p of MAP_PROPS) {
    if (!p.solid) continue;
    const { w, h } = getPropFootprint(p);
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const ty = p.tileY + dy;
        const tx = p.tileX + dx;
        if (ty >= 0 && ty < MAP_ROWS && tx >= 0 && tx < MAP_COLS) {
          blocked[ty][tx] = true;
        }
      }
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
  snowmen: HTMLCanvasElement[];
  hedges: HTMLCanvasElement[];
  icePond: HTMLCanvasElement[];
  cabin: HTMLCanvasElement;
  cafeTable: HTMLCanvasElement;
  vending: HTMLCanvasElement;
  bikeRack: HTMLCanvasElement;
  hollyBush: HTMLCanvasElement;
  signs: Record<string, HTMLCanvasElement>;
  xmasTree: HTMLCanvasElement[];
  giftPile: HTMLCanvasElement;
  candyCane: HTMLCanvasElement;
  reindeer: HTMLCanvasElement[];
  sleigh: HTMLCanvasElement[];
  gingerbread: HTMLCanvasElement[];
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
        // Crisp powder-blue snowfield checkerboard
        ctx.fillStyle = (tx + ty) % 2 === 0 ? PALETTE.grassBase : PALETTE.grassDark;
        ctx.fillRect(px, py, 16, 16);

        // Soft drifting snow mounds & highlights
        if (r > 0.66) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px + 2, py + 5, 6, 2);
          ctx.fillRect(px + 3, py + 4, 4, 1);
          ctx.fillStyle = '#D5E7F7';
          ctx.fillRect(px + 3, py + 7, 5, 1);
        } else if (r < 0.16) {
          // Sparkling ice crystal glint
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px + 7, py + 6, 1, 3);
          ctx.fillRect(px + 6, py + 7, 3, 1);
          ctx.fillStyle = '#B8D6EF';
          ctx.fillRect(px + 7, py + 7, 1, 1);
        }
        // Subtle blue-frost shadow specks
        if (r > 0.3 && r < 0.42) {
          ctx.fillStyle = PALETTE.grassDeep;
          ctx.fillRect(px + 11, py + 11, 2, 1);
        }
        if (r > 0.85) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px + 12, py + 3, 2, 2);
        }
      } else if (kind === 'plaza') {
        ctx.fillStyle = PALETTE.plazaEdge;
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = (tx + ty) % 2 === 0 ? PALETTE.plazaLight : PALETTE.plazaMid;
        ctx.fillRect(px + 1, py + 1, 14, 14);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(px + 1, py + 1, 14, 1);
        if (tx === 6 || tx === 14 || (ty === 49 && (tx === 8 || tx === 12))) {
          ctx.fillStyle = PALETTE.cobaltLight;
          ctx.fillRect(px + 6, py + 6, 4, 4);
          ctx.fillStyle = PALETTE.gold;
          ctx.fillRect(px + 7, py + 7, 2, 2);
        }
      } else if (kind === 'sidewalk') {
        // Frosted slate tiles with crisp winter blue curbs
        ctx.fillStyle = '#92B0CD';
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = (tx + ty) % 2 === 0 ? PALETTE.sidewalk : '#B0C4DA';
        ctx.fillRect(px + 1, py + 1, 14, 14);
        ctx.fillStyle = PALETTE.sidewalkLight;
        ctx.fillRect(px + 1, py + 1, 14, 2);

        // Crisp winter sapphire-blue curb where trail meets snow
        if (tx > 0 && getTileKind(tx - 1, ty) === 'grass') {
          ctx.fillStyle = PALETTE.sidewalkShadow;
          ctx.fillRect(px, py, 2, 16);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px + 2, py + 3, 1, 4);
        }
        if (tx < MAP_COLS - 1 && getTileKind(tx + 1, ty) === 'grass') {
          ctx.fillStyle = PALETTE.sidewalkShadow;
          ctx.fillRect(px + 14, py, 2, 16);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px + 13, py + 8, 1, 4);
        }
        if (ty > 0 && getTileKind(tx, ty - 1) === 'grass') {
          ctx.fillStyle = PALETTE.sidewalkShadow;
          ctx.fillRect(px, py, 16, 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px + 4, py + 2, 5, 1);
        }
        if (ty < MAP_ROWS - 1 && getTileKind(tx, ty + 1) === 'grass') {
          ctx.fillStyle = PALETTE.sidewalkShadow;
          ctx.fillRect(px, py + 14, 16, 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px + 6, py + 13, 5, 1);
        }
      } else if (kind === 'road' || kind === 'crosswalk') {
        ctx.fillStyle = PALETTE.asphalt;
        ctx.fillRect(px, py, 16, 16);
        if (r > 0.65) {
          ctx.fillStyle = PALETTE.asphaltDark;
          ctx.fillRect(px + 3, py + 6, 2, 1);
          ctx.fillRect(px + 11, py + 12, 2, 1);
        }
        // Drifted snow edging along road shoulders
        if (ty === 22) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px, py, 16, 1);
          if (r > 0.5) ctx.fillRect(px + 3, py + 1, 5, 1);
        }
        if (ty === 23) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px, py + 15, 16, 1);
          if (r < 0.5) ctx.fillRect(px + 7, py + 14, 5, 1);
        }
        if (kind === 'crosswalk') {
          ctx.fillStyle = PALETTE.asphaltStripe;
          ctx.fillRect(px + 2, py + 2, 12, 3);
          ctx.fillRect(px + 2, py + 9, 12, 3);
        } else if (ty === 22) {
          ctx.fillStyle = PALETTE.gold;
          ctx.fillRect(px + 2, py + 14, 8, 2);
        }
      }
    }
  }

  // Inlaid winter sapphire & gold compass diamond at South Entrance spawn
  const cx = SPAWN_TILE.x * 16 + 8;
  const cy = SPAWN_TILE.y * 16 + 8;
  ctx.fillStyle = PALETTE.cobalt;
  ctx.fillRect(cx - 5, cy - 1, 10, 2);
  ctx.fillRect(cx - 3, cy - 3, 6, 6);
  ctx.fillRect(cx - 1, cy - 5, 2, 10);
  ctx.fillStyle = PALETTE.goldLight;
  ctx.fillRect(cx - 2, cy - 2, 4, 4);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(cx - 1, cy - 1, 2, 2);

  return c;
}

function bakeTree(frame: number): HTMLCanvasElement {
  // Crisp snow-capped alpine evergreen pine tree (26x32)
  const c = createCanvas(26, 32);
  const ctx = c.getContext('2d')!;
  const sway = frame === 1 ? 1 : 0;

  ctx.fillStyle = 'rgba(23, 36, 56, 0.18)';
  ctx.fillRect(5, 27, 16, 4);

  // Trunk
  drawRectOutline(ctx, 10, 21, 6, 9, PALETTE.bark);
  ctx.fillStyle = PALETTE.barkDark;
  ctx.fillRect(14, 22, 1, 7);

  // Bottom evergreen tier
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(1 + sway, 15, 24, 9);
  ctx.fillStyle = PALETTE.treeDark;
  ctx.fillRect(2 + sway, 16, 22, 7);
  ctx.fillStyle = PALETTE.treeMid;
  ctx.fillRect(3 + sway, 16, 20, 4);
  // Snow frosting on bottom tips
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(2 + sway, 16, 5, 2);
  ctx.fillRect(19 + sway, 16, 5, 2);
  ctx.fillRect(8 + sway, 16, 10, 1);

  // Middle evergreen tier
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(3 + sway, 9, 20, 9);
  ctx.fillStyle = PALETTE.treeDark;
  ctx.fillRect(4 + sway, 10, 18, 7);
  ctx.fillStyle = PALETTE.treeMid;
  ctx.fillRect(5 + sway, 10, 16, 4);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(4 + sway, 10, 6, 2);
  ctx.fillRect(16 + sway, 10, 6, 2);
  ctx.fillRect(9 + sway, 9, 8, 2);

  // Top snowy crown
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(6 + sway, 3, 14, 8);
  ctx.fillRect(9 + sway, 1, 8, 3);
  ctx.fillStyle = PALETTE.treeMid;
  ctx.fillRect(7 + sway, 4, 12, 6);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(8 + sway, 4, 10, 3);
  ctx.fillRect(10 + sway, 2, 6, 2);
  ctx.fillStyle = '#DCEAF7';
  ctx.fillRect(7 + sway, 7, 12, 1);

  // Little festive warm fairy lights dotted on pine!
  ctx.fillStyle = frame === 0 ? PALETTE.goldLight : PALETTE.redBright;
  ctx.fillRect(6 + sway, 19, 2, 2);
  ctx.fillRect(17 + sway, 13, 2, 2);
  ctx.fillStyle = frame === 0 ? PALETTE.redBright : PALETTE.goldLight;
  ctx.fillRect(18 + sway, 19, 2, 2);
  ctx.fillRect(8 + sway, 13, 2, 2);

  return c;
}

function bakeFountain(frame: number): HTMLCanvasElement {
  // Sparkling crystalline winter ice fountain (36x30)
  const c = createCanvas(36, 30);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(23,36,56,0.2)';
  ctx.fillRect(2, 25, 32, 4);

  drawRectOutline(ctx, 2, 10, 32, 16, '#E4EFFA');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(3, 11, 30, 1);
  ctx.fillStyle = '#A6C4DF';
  ctx.fillRect(3, 22, 30, 3);

  ctx.fillStyle = PALETTE.waterDeep;
  ctx.fillRect(5, 12, 26, 10);
  ctx.fillStyle = PALETTE.waterMid;
  ctx.fillRect(6, 13, 24, 7);

  // Shimmering ice ripples
  ctx.fillStyle = '#FFFFFF';
  const r = frame % 3;
  ctx.fillRect(8 + r * 2, 15, 5, 1);
  ctx.fillRect(22 - r * 2, 17, 6, 1);
  ctx.fillRect(14, 18 - (r === 1 ? 1 : 0), 8, 1);

  // Frosted stone pedestal & crystalline spire
  drawRectOutline(ctx, 14, 5, 8, 11, '#F3F8FD');
  ctx.fillStyle = '#9CE4FF';
  const jetH = frame === 1 ? 4 : frame === 2 ? 3 : 2;
  ctx.fillRect(17, 4 - jetH, 2, jetH + 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(16 - (frame % 2), 6, 1, 2);
  ctx.fillRect(19 + (frame % 2), 6, 1, 2);
  ctx.fillStyle = '#D9F4FF';
  ctx.fillRect(12, 8 + (frame % 2), 2, 4);
  ctx.fillRect(22, 9 - (frame % 2), 2, 4);

  return c;
}

function bakeLamp(): HTMLCanvasElement {
  // Cozy wrought-iron winter lantern with warm amber glass (12x28)
  const c = createCanvas(12, 28);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(23,36,56,0.2)';
  ctx.fillRect(3, 25, 6, 3);
  drawRectOutline(ctx, 4, 8, 4, 18, '#2C3F5A');
  drawRectOutline(ctx, 2, 2, 8, 7, '#FFE49E');
  ctx.fillStyle = '#FFF9DE';
  ctx.fillRect(4, 3, 4, 4);
  ctx.fillStyle = PALETTE.cobaltDark;
  ctx.fillRect(1, 1, 10, 2);
  // Cute puff of snow on top of lantern cap!
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(2, 0, 8, 1);
  return c;
}

function bakeBench(): HTMLCanvasElement {
  // Snow-dusted alpine timber bench (20x14)
  const c = createCanvas(20, 14);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(23,36,56,0.18)';
  ctx.fillRect(1, 11, 18, 3);
  drawRectOutline(ctx, 2, 2, 16, 4, PALETTE.woodLight);
  drawRectOutline(ctx, 1, 6, 18, 4, PALETTE.wood);
  // Snow strip across backrest & seat corner
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(3, 2, 14, 1);
  ctx.fillRect(2, 6, 6, 1);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillRect(3, 10, 2, 3);
  ctx.fillRect(15, 10, 2, 3);
  return c;
}

function bakeSnowman(frame: number): HTMLCanvasElement {
  // Adorable 16-bit snowman with top hat, carrot nose & fluttering crimson scarf (16x22)
  const c = createCanvas(16, 22);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(23,36,56,0.18)';
  ctx.fillRect(3, 18, 10, 3);

  // Twig arms
  ctx.fillStyle = PALETTE.barkDark;
  ctx.fillRect(0, 10, 3, 1);
  ctx.fillRect(13, 10, 3, 1);
  ctx.fillRect(1, 9, 1, 1);
  ctx.fillRect(14, 9, 1, 1);

  // Bottom snowball
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(3, 12, 10, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(4, 13, 8, 6);
  ctx.fillStyle = '#DCEAF7';
  ctx.fillRect(4, 17, 8, 2);
  // Coal buttons
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(7, 14, 2, 1);
  ctx.fillRect(7, 16, 2, 1);

  // Head snowball
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(4, 5, 8, 7);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(5, 6, 6, 5);
  // Coal eyes + carrot nose
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(6, 7, 1, 1);
  ctx.fillRect(9, 7, 1, 1);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(8, 8, 3, 1);

  // Crimson scarf + fluttering tail
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(4, 11, 8, 2);
  ctx.fillStyle = PALETTE.redBright;
  ctx.fillRect(5, 11, 6, 1);
  const wave = frame === 1 ? 1 : 0;
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(10, 12, 2, 3);
  ctx.fillRect(11, 14 + wave, 2, 2);

  // Top hat with crimson band & snow tuft
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(3, 4, 10, 2);
  ctx.fillRect(5, 1, 6, 4);
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(5, 3, 6, 1);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(6, 1, 3, 1);

  return c;
}

function bakeHedge(frame: number): HTMLCanvasElement {
  // Frosted evergreen hedge row wrapped in twinkling warm fairy lights (48x16)
  const c = createCanvas(48, 16);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(23,36,56,0.18)';
  ctx.fillRect(1, 12, 46, 3);

  drawRectOutline(ctx, 0, 3, 48, 11, PALETTE.treeDark);
  ctx.fillStyle = PALETTE.treeMid;
  ctx.fillRect(1, 4, 46, 5);
  // Thick fluffy snow cap across top of hedge
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(1, 3, 46, 3);
  ctx.fillStyle = '#DCEAF7';
  ctx.fillRect(1, 5, 46, 1);

  // Twinkling warm golden & crimson fairy bulbs
  for (let i = 0; i < 8; i++) {
    const bx = 4 + i * 5;
    const goldOn = (i + frame) % 2 === 0;
    ctx.fillStyle = goldOn ? '#FFD166' : '#FF6B7D';
    ctx.fillRect(bx, 7 + (i % 2), 2, 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(bx, 7 + (i % 2), 1, 1);
  }

  return c;
}

function bakeIcePond(frame: number): HTMLCanvasElement {
  // Frozen icy pond with snow-rimmed banks & wooden plank footbridge (64x32)
  const c = createCanvas(64, 32);
  const ctx = c.getContext('2d')!;

  // Stone/snow border rim
  drawRectOutline(ctx, 0, 1, 64, 30, '#92B0CD');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(1, 1, 62, 2);
  ctx.fillRect(1, 29, 62, 2);

  // Icy water basin
  ctx.fillStyle = PALETTE.waterDeep;
  ctx.fillRect(2, 3, 60, 26);
  ctx.fillStyle = PALETTE.waterMid;
  ctx.fillRect(4, 5, 56, 22);
  ctx.fillStyle = '#A8DAF5';
  ctx.fillRect(6, 7, 18, 10);
  ctx.fillRect(40, 14, 18, 9);

  // Animated diagonal ice sheen streaks
  ctx.fillStyle = '#FFFFFF';
  const shift = frame === 1 ? 2 : 0;
  ctx.fillRect(8 + shift, 8, 9, 1);
  ctx.fillRect(10 + shift, 10, 6, 1);
  ctx.fillRect(43 - shift, 18, 10, 1);
  ctx.fillRect(46 - shift, 20, 6, 1);

  // Charming wooden plank bridge straight across center
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(25, 0, 14, 32);
  for (let py = 1; py < 31; py += 4) {
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(26, py, 12, 3);
    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(26, py, 12, 1);
  }
  // Bridge snow-topped handrails
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(25, 0, 2, 32);
  ctx.fillRect(37, 0, 2, 32);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(25, 0, 2, 5);
  ctx.fillRect(37, 14, 2, 6);
  ctx.fillRect(25, 25, 2, 5);

  return c;
}

function bakeCabin(): HTMLCanvasElement {
  // Mini alpine campus pavilion / snow-topped cottage (32x34)
  const c = createCanvas(32, 34);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(23,36,56,0.2)';
  ctx.fillRect(2, 29, 28, 4);

  // Cabin walls
  drawRectOutline(ctx, 3, 12, 26, 19, '#EDF5FD');
  ctx.fillStyle = '#D0E0F1';
  ctx.fillRect(4, 26, 24, 4);

  // Crimson roof + fluffy white snow cap
  drawRectOutline(ctx, 1, 5, 30, 8, PALETTE.coral);
  ctx.fillStyle = PALETTE.coralLight;
  ctx.fillRect(2, 6, 28, 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(1, 3, 30, 4);
  ctx.fillStyle = '#DCEAF7';
  ctx.fillRect(2, 6, 28, 1);
  // Icicles
  for (let i = 4; i < 28; i += 6) {
    ctx.fillStyle = '#85C4E8';
    ctx.fillRect(i, 12, 1, 3);
  }

  // Warm cozy glowing windows
  for (const wx of [6, 18]) {
    drawRectOutline(ctx, wx, 16, 8, 8, '#B87B1F');
    ctx.fillStyle = '#FFE49E';
    ctx.fillRect(wx + 1, 17, 6, 6);
    ctx.fillStyle = '#FFF9DF';
    ctx.fillRect(wx + 2, 18, 2, 2);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillRect(wx + 4, 17, 1, 6);
  }

  return c;
}

function bakeCafeTable(): HTMLCanvasElement {
  // Snow-dusted crimson/white striped umbrella table with 2 stools (22x20)
  const c = createCanvas(22, 20);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(23,36,56,0.18)';
  ctx.fillRect(3, 15, 16, 3);

  // Tiny white stools
  drawRectOutline(ctx, 1, 13, 5, 5, '#FFFFFF');
  drawRectOutline(ctx, 16, 13, 5, 5, '#FFFFFF');

  // Table pedestal
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(10, 9, 2, 9);
  drawRectOutline(ctx, 6, 12, 10, 3, PALETTE.woodLight);

  // Striped umbrella canopy with snow dusting
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(2, 2, 18, 8);
  ctx.fillRect(5, 0, 12, 3);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.coral : '#FFFFFF';
    ctx.fillRect(3 + i * 4, 3, 4, 6);
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(6, 1, 10, 2);

  return c;
}

function bakeVending(): HTMLCanvasElement {
  // Glowing hot-cocoa / winter drink vending machine (14x22)
  const c = createCanvas(14, 22);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(23,36,56,0.2)';
  ctx.fillRect(1, 19, 12, 3);

  drawRectOutline(ctx, 1, 2, 12, 18, PALETTE.coral);
  ctx.fillStyle = PALETTE.coralDark;
  ctx.fillRect(2, 15, 10, 4);
  // Snow puff on top
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(1, 1, 12, 2);
  // Illuminated drink display
  drawRectOutline(ctx, 3, 4, 8, 9, '#172438');
  ctx.fillStyle = '#FFE08A';
  ctx.fillRect(4, 5, 6, 3);
  ctx.fillStyle = '#85C4E8';
  ctx.fillRect(4, 9, 6, 3);
  // Tiny bottles
  ctx.fillStyle = PALETTE.coral;
  ctx.fillRect(5, 6, 1, 2);
  ctx.fillRect(8, 6, 1, 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(6, 10, 2, 2);
  // Pickup slot
  ctx.fillStyle = '#172438';
  ctx.fillRect(4, 16, 6, 2);

  return c;
}

function bakeBikeRack(): HTMLCanvasElement {
  // Snow-dusted bike/sled rack (20x12)
  const c = createCanvas(20, 12);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(23,36,56,0.16)';
  ctx.fillRect(1, 9, 18, 2);

  // Steel base bar
  drawRectOutline(ctx, 1, 6, 18, 4, '#5B8FB9');
  // Twin colored bike seats/frames sticking up
  drawRectOutline(ctx, 3, 2, 5, 5, PALETTE.cobalt);
  drawRectOutline(ctx, 12, 2, 5, 5, PALETTE.gold);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(4, 2, 3, 1);
  ctx.fillRect(13, 2, 3, 1);

  return c;
}

function bakeHollyBush(): HTMLCanvasElement {
  // Fluffy snow-capped evergreen bush with red holly berries (16x14)
  const c = createCanvas(16, 14);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(23,36,56,0.15)';
  ctx.fillRect(2, 10, 12, 3);

  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(2, 4, 12, 8);
  ctx.fillRect(4, 2, 8, 3);
  ctx.fillStyle = PALETTE.treeDark;
  ctx.fillRect(3, 5, 10, 6);
  ctx.fillStyle = PALETTE.treeMid;
  ctx.fillRect(4, 4, 8, 4);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(4, 3, 8, 2);
  ctx.fillRect(3, 5, 3, 1);
  ctx.fillRect(10, 5, 3, 1);
  // Holly berries
  ctx.fillStyle = PALETTE.redBright;
  ctx.fillRect(5, 7, 2, 2);
  ctx.fillRect(10, 8, 2, 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(5, 7, 1, 1);

  return c;
}

const SIGN_GLYPHS: Record<string, string[]> = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  L: ['100', '100', '100', '100', '111'],
  N: ['101', '111', '111', '111', '101'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  W: ['101', '101', '111', '111', '101'],
  '1': ['010', '110', '010', '010', '111'],
  '6': ['011', '100', '110', '101', '010'],
  ' ': ['00', '00', '00', '00', '00'],
};

function bakeSign(label: string): HTMLCanvasElement {
  // Timber campus signboard with razor-sharp 3x5 pixel bitmap font & snow cap
  const upper = label.toUpperCase();
  let totalW = 0;
  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i];
    totalW += (ch === ' ' ? 2 : 3) + (i < upper.length - 1 ? 1 : 0);
  }
  const plaqueW = Math.max(22, totalW + 6);
  const c = createCanvas(plaqueW, 20);
  const ctx = c.getContext('2d')!;
  const midX = Math.floor(plaqueW / 2);

  ctx.fillStyle = 'rgba(23,36,56,0.18)';
  ctx.fillRect(midX - 4, 17, 8, 2);

  // Timber post
  drawRectOutline(ctx, midX - 2, 10, 4, 9, PALETTE.woodDark);
  // Snow-trimmed cream sign plaque
  drawRectOutline(ctx, 0, 2, plaqueW, 10, '#F6FAFF');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(1, 1, plaqueW - 2, 2);

  // Crisp 3x5 pixel text
  ctx.fillStyle = PALETTE.ink;
  let sx = Math.floor((plaqueW - totalW) / 2);
  for (const ch of upper) {
    const g = SIGN_GLYPHS[ch] ?? SIGN_GLYPHS[' '];
    const gw = g[0].length;
    for (let r = 0; r < 5; r++) {
      for (let col = 0; col < gw; col++) {
        if (g[r][col] === '1') {
          ctx.fillRect(sx + col, 5 + r, 1, 1);
        }
      }
    }
    sx += gw + 1;
  }

  return c;
}

function bakeXmasTree(frame: number): HTMLCanvasElement {
  // Grand snow-dusted Christmas tree with golden star, tinsel garland, blinking ornaments & gifts (32x42)
  const c = createCanvas(32, 42);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(23,36,56,0.2)';
  ctx.fillRect(4, 36, 24, 5);

  // Trunk
  drawRectOutline(ctx, 13, 30, 6, 9, PALETTE.bark);

  // Bottom tier (wide lush spruce)
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(1, 22, 30, 10);
  ctx.fillStyle = PALETTE.treeDark;
  ctx.fillRect(2, 23, 28, 8);
  ctx.fillStyle = PALETTE.treeMid;
  ctx.fillRect(3, 23, 26, 5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(2, 23, 6, 2);
  ctx.fillRect(24, 23, 6, 2);

  // Middle tier
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(4, 14, 24, 10);
  ctx.fillStyle = PALETTE.treeDark;
  ctx.fillRect(5, 15, 22, 8);
  ctx.fillStyle = PALETTE.treeMid;
  ctx.fillRect(6, 15, 20, 5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(5, 15, 5, 2);
  ctx.fillRect(22, 15, 5, 2);

  // Upper tier
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(8, 7, 16, 9);
  ctx.fillStyle = PALETTE.treeMid;
  ctx.fillRect(9, 8, 14, 7);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(10, 8, 12, 2);

  // Golden tinsel garlands across tiers
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(8, 12, 15, 1);
  ctx.fillRect(6, 19, 19, 1);
  ctx.fillRect(4, 27, 23, 1);

  // Alternating blinking colorful ornaments
  const baubleCols = frame === 0
    ? ['#FF5C72', '#FFD166', '#9EE8FA', '#FF5C72', '#FFD166', '#56D8B0', '#9EE8FA']
    : ['#FFD166', '#9EE8FA', '#FF5C72', '#56D8B0', '#FF5C72', '#FFD166', '#FF5C72'];
  const spots: Array<[number, number]> = [
    [13, 11], [19, 11],
    [9, 18], [16, 17], [22, 19],
    [6, 26], [13, 25], [20, 26], [25, 28],
  ];
  spots.forEach(([sx, sy], i) => {
    ctx.fillStyle = baubleCols[i % baubleCols.length];
    ctx.fillRect(sx, sy, 2, 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(sx, sy, 1, 1);
  });

  // Glowing 5-pixel golden topper star
  ctx.fillStyle = frame === 0 ? '#FFE49E' : '#FFFFFF';
  ctx.fillRect(15, 0, 2, 7);
  ctx.fillRect(12, 3, 8, 2);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(14, 2, 4, 4);

  // Two tiny wrapped presents nestled under the tree base!
  drawRectOutline(ctx, 4, 33, 8, 7, PALETTE.red);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(7, 34, 2, 5);
  ctx.fillRect(5, 36, 6, 1);

  drawRectOutline(ctx, 20, 34, 8, 6, PALETTE.jade);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(23, 35, 2, 4);
  ctx.fillRect(21, 36, 6, 1);

  return c;
}

function bakeGiftPile(): HTMLCanvasElement {
  // Stack of 3 festive snow-dusted wrapped presents (18x16)
  const c = createCanvas(18, 16);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(23,36,56,0.18)';
  ctx.fillRect(1, 13, 16, 3);

  // Crimson gift (bottom left)
  drawRectOutline(ctx, 1, 6, 9, 8, PALETTE.red);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(5, 7, 1, 6);
  ctx.fillRect(2, 9, 7, 1);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(2, 6, 4, 1);

  // Jade gift (bottom right)
  drawRectOutline(ctx, 9, 7, 8, 7, PALETTE.jade);
  ctx.fillStyle = PALETTE.redBright;
  ctx.fillRect(12, 8, 2, 5);
  ctx.fillRect(10, 10, 6, 1);

  // Sapphire gift (top center)
  drawRectOutline(ctx, 5, 1, 8, 7, PALETTE.cobaltLight);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(8, 2, 2, 5);
  ctx.fillRect(6, 4, 6, 1);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(7, 0, 4, 2);

  return c;
}

function bakeCandyCane(): HTMLCanvasElement {
  // Classic red/white peppermint candy cane in a snow drift with holly bow (12x22)
  const c = createCanvas(12, 22);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(23,36,56,0.18)';
  ctx.fillRect(2, 18, 8, 3);

  // Hook outline
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(2, 1, 8, 5);
  ctx.fillRect(1, 3, 4, 5);
  ctx.fillRect(6, 3, 4, 17);

  // Candy cane white core & crimson diagonal stripes
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(2, 3, 2, 4);
  ctx.fillRect(3, 2, 6, 2);
  ctx.fillRect(7, 4, 2, 15);

  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(2, 4, 2, 2);
  ctx.fillRect(4, 2, 2, 2);
  ctx.fillRect(7, 5, 2, 2);
  ctx.fillRect(7, 9, 2, 2);
  ctx.fillRect(7, 13, 2, 2);
  ctx.fillRect(7, 17, 2, 2);

  // Cute green holly bow on shaft
  ctx.fillStyle = PALETTE.jade;
  ctx.fillRect(4, 9, 3, 2);
  ctx.fillRect(9, 9, 2, 2);
  ctx.fillStyle = PALETTE.redBright;
  ctx.fillRect(7, 9, 2, 2);

  // Snow tuft at base
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(3, 18, 6, 2);

  return c;
}

function bakeReindeer(frame: number): HTMLCanvasElement {
  // Cute chestnut Rudolph reindeer with antlers, gold bell collar & blinking red nose (20x20)
  const c = createCanvas(20, 20);
  const ctx = c.getContext('2d')!;
  const earTwitch = frame === 1 ? 1 : 0;

  ctx.fillStyle = 'rgba(23,36,56,0.18)';
  ctx.fillRect(3, 16, 14, 3);

  // Antlers
  ctx.fillStyle = PALETTE.barkDark;
  ctx.fillRect(3, 0, 1, 5);
  ctx.fillRect(2, 1, 1, 2);
  ctx.fillRect(4, 2, 2, 1);
  ctx.fillRect(9, 0, 1, 5);
  ctx.fillRect(10, 1, 1, 2);
  ctx.fillRect(7, 2, 2, 1);

  // Legs
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(6, 14, 3, 5);
  ctx.fillRect(12, 14, 3, 5);
  ctx.fillStyle = '#8A5636';
  ctx.fillRect(7, 14, 1, 4);
  ctx.fillRect(13, 14, 1, 4);

  // Body
  drawRectOutline(ctx, 5, 9, 12, 7, '#A86B43');
  ctx.fillStyle = '#C48A62';
  ctx.fillRect(6, 10, 9, 2);
  // White fluffy tail
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(16, 10, 2, 2);

  // Head + ear
  drawRectOutline(ctx, 2, 4, 8, 7, '#A86B43');
  ctx.fillStyle = '#8A5636';
  ctx.fillRect(9, 4 - earTwitch, 2, 2);
  // Eye
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(4, 6, 1, 1);
  // Glowing Rudolph red nose!
  ctx.fillStyle = frame === 0 ? '#FF4D63' : '#FF8C9B';
  ctx.fillRect(1, 7, 2, 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(1, 7, 1, 1);

  // Red collar & gold bell
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(5, 10, 4, 2);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(5, 12, 2, 2);

  return c;
}

function bakeSleigh(frame: number): HTMLCanvasElement {
  // Crimson & gold Santa sleigh with curled runners & overflowing gift sack (34x22)
  const c = createCanvas(34, 22);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(23,36,56,0.2)';
  ctx.fillRect(3, 18, 28, 3);

  // Overflowing presents & sack behind seat
  drawRectOutline(ctx, 6, 2, 9, 8, '#D6894A');
  drawRectOutline(ctx, 14, 4, 7, 6, PALETTE.jade);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(17, 5, 1, 4);
  drawRectOutline(ctx, 20, 5, 6, 5, PALETTE.cobaltLight);

  // Crimson sleigh body
  drawRectOutline(ctx, 3, 9, 25, 8, PALETTE.red);
  ctx.fillStyle = PALETTE.redBright;
  ctx.fillRect(4, 10, 23, 2);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(4, 14, 23, 2);
  // Curved front lip
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(26, 7, 5, 4);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(27, 8, 3, 2);

  // Gold curled sleigh runners
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(2, 17, 30, 3);
  ctx.fillRect(29, 14, 3, 4);
  ctx.fillStyle = frame === 0 ? PALETTE.gold : '#FFE49E';
  ctx.fillRect(3, 18, 28, 1);
  ctx.fillRect(30, 15, 1, 3);
  // Runner struts
  ctx.fillStyle = PALETTE.goldDark;
  ctx.fillRect(8, 16, 2, 2);
  ctx.fillRect(21, 16, 2, 2);

  return c;
}

function bakeGingerbread(frame: number): HTMLCanvasElement {
  // Cozy gingerbread Christmas stall with icing roof, gumdrops & chimney smoke (34x34)
  const c = createCanvas(34, 34);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(23,36,56,0.2)';
  ctx.fillRect(2, 29, 30, 4);

  // Chimney + animated smoke puff
  drawRectOutline(ctx, 24, 3, 5, 7, PALETTE.red);
  const sy = frame === 0 ? 1 : 0;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillRect(25, sy, 3, 2);
  ctx.fillRect(27, sy - 1 > 0 ? sy - 1 : 0, 2, 2);

  // Warm gingerbread walls
  drawRectOutline(ctx, 3, 13, 28, 18, '#B87240');
  ctx.fillStyle = '#99592E';
  ctx.fillRect(4, 27, 26, 3);

  // Icing-covered pitched roof with colorful gumdrops
  drawRectOutline(ctx, 1, 6, 32, 9, PALETTE.coralDark);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(2, 7, 30, 3);
  for (let i = 3; i < 30; i += 6) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(i, 10, 3, 2);
  }
  const gums = ['#FF5C72', '#56D8B0', '#FFD166', '#9EE8FA'];
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = gums[(i + frame) % gums.length];
    ctx.fillRect(4 + i * 6, 8, 2, 2);
  }

  // Glowing golden window + peppermint door
  drawRectOutline(ctx, 6, 17, 9, 8, '#FFFFFF');
  ctx.fillStyle = '#FFE49E';
  ctx.fillRect(7, 18, 7, 6);
  ctx.fillStyle = '#FFF9DF';
  ctx.fillRect(8, 19, 2, 2);
  drawRectOutline(ctx, 19, 17, 8, 13, '#FFFFFF');
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(20, 18, 6, 11);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(24, 23, 1, 2);

  // Tiny roof wreath
  ctx.fillStyle = PALETTE.jade;
  ctx.fillRect(15, 11, 4, 4);
  ctx.fillStyle = PALETTE.redBright;
  ctx.fillRect(16, 12, 2, 1);

  return c;
}

let cachedMapAssets: BakedMapAssets | null = null;

export function getMapAssets(): BakedMapAssets {
  if (cachedMapAssets) return cachedMapAssets;
  const signLabels = new Set<string>();
  for (const p of MAP_PROPS) {
    if (p.kind === 'sign' && p.label) signLabels.add(p.label);
  }
  const signs: Record<string, HTMLCanvasElement> = {};
  for (const label of signLabels) {
    signs[label] = bakeSign(label);
  }

  cachedMapAssets = {
    ground: bakeGround(),
    trees: [bakeTree(0), bakeTree(1)],
    fountain: [bakeFountain(0), bakeFountain(1), bakeFountain(2)],
    lamp: bakeLamp(),
    bench: bakeBench(),
    snowmen: [bakeSnowman(0), bakeSnowman(1)],
    hedges: [bakeHedge(0), bakeHedge(1)],
    icePond: [bakeIcePond(0), bakeIcePond(1)],
    cabin: bakeCabin(),
    cafeTable: bakeCafeTable(),
    vending: bakeVending(),
    bikeRack: bakeBikeRack(),
    hollyBush: bakeHollyBush(),
    signs,
    xmasTree: [bakeXmasTree(0), bakeXmasTree(1)],
    giftPile: bakeGiftPile(),
    candyCane: bakeCandyCane(),
    reindeer: [bakeReindeer(0), bakeReindeer(1)],
    sleigh: [bakeSleigh(0), bakeSleigh(1)],
    gingerbread: [bakeGingerbread(0), bakeGingerbread(1)],
  };
  return cachedMapAssets;
}
