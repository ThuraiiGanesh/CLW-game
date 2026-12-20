import { MAP_COLS, MAP_ROWS, STATIONS, type StationDef, type TileCoord } from './map';

interface Node {
  x: number;
  y: number;
  g: number;
  f: number;
  parent: Node | null;
}

const DIRS: TileCoord[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

export function isInBounds(x: number, y: number): boolean {
  return x >= 0 && x < MAP_COLS && y >= 0 && y < MAP_ROWS;
}

export function findNearestWalkable(
  target: TileCoord,
  blocked: boolean[][],
  maxRadius = 3,
): TileCoord | null {
  if (isInBounds(target.x, target.y) && !blocked[target.y][target.x]) {
    return { x: target.x, y: target.y };
  }
  for (let r = 1; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const nx = target.x + dx;
        const ny = target.y + dy;
        if (isInBounds(nx, ny) && !blocked[ny][nx]) {
          return { x: nx, y: ny };
        }
      }
    }
  }
  return null;
}

/**
 * 4-directional A* pathfinder returning tiles AFTER start up to and including goal.
 */
export function findPath(
  start: TileCoord,
  goal: TileCoord,
  blocked: boolean[][],
): TileCoord[] {
  if (!isInBounds(start.x, start.y) || !isInBounds(goal.x, goal.y)) return [];
  if (blocked[goal.y][goal.x]) return [];
  if (start.x === goal.x && start.y === goal.y) return [];

  const open: Node[] = [
    {
      x: start.x,
      y: start.y,
      g: 0,
      f: Math.abs(goal.x - start.x) + Math.abs(goal.y - start.y),
      parent: null,
    },
  ];
  const closed = new Set<string>();
  const bestG = new Map<string, number>();
  bestG.set(`${start.x},${start.y}`, 0);

  while (open.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const curr = open.splice(bestIdx, 1)[0];
    const key = `${curr.x},${curr.y}`;
    if (closed.has(key)) continue;
    closed.add(key);

    if (curr.x === goal.x && curr.y === goal.y) {
      const path: TileCoord[] = [];
      let n: Node | null = curr;
      while (n && !(n.x === start.x && n.y === start.y)) {
        path.push({ x: n.x, y: n.y });
        n = n.parent;
      }
      return path.reverse();
    }

    for (const d of DIRS) {
      const nx = curr.x + d.x;
      const ny = curr.y + d.y;
      if (!isInBounds(nx, ny) || blocked[ny][nx]) continue;
      const nKey = `${nx},${ny}`;
      if (closed.has(nKey)) continue;
      const g = curr.g + 1;
      const prevG = bestG.get(nKey);
      if (prevG !== undefined && g >= prevG) continue;
      bestG.set(nKey, g);
      const h = Math.abs(goal.x - nx) + Math.abs(goal.y - ny);
      open.push({ x: nx, y: ny, g, f: g + h, parent: curr });
    }
  }

  return [];
}

/**
 * Checks if a world pixel tap hits a station building, NPC, or quest marker.
 */
export function resolveStationAtPixel(worldX: number, worldY: number): StationDef | null {
  for (const s of STATIONS) {
    const minX = s.drawX - 4;
    const minY = s.drawY - 20; // include floating ! marker above building
    const maxX = s.tileX * 16 + s.colW * 16 + 4;
    const maxY = (s.npcTile.y + 1) * 16 + 4;
    if (worldX >= minX && worldX <= maxX && worldY >= minY && worldY <= maxY) {
      return s;
    }
  }
  return null;
}
