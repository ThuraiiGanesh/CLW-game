import { describe, expect, it } from 'vitest';
import { SPAWN_TILE, STATIONS, TILE_SIZE, buildCollisionGrid } from '../../src/game/map';
import { findNearestWalkable, findPath, resolveStationAtPixel } from '../../src/game/pathfinding';

describe('map & pathfinding', () => {
  const blocked = buildCollisionGrid();

  it('spawns player on a walkable tile', () => {
    expect(blocked[SPAWN_TILE.y][SPAWN_TILE.x]).toBe(false);
  });

  it('finds unobstructed A* paths from spawn to all 6 station interact tiles', () => {
    for (const s of STATIONS) {
      expect(blocked[s.interactTile.y][s.interactTile.x]).toBe(false);
      if (s.interactTile.x === SPAWN_TILE.x && s.interactTile.y === SPAWN_TILE.y) {
        continue;
      }
      const path = findPath(SPAWN_TILE, s.interactTile, blocked);
      expect(path.length, `path to ${s.id} should exist`).toBeGreaterThan(0);
      const last = path[path.length - 1];
      expect(last).toEqual(s.interactTile);

      for (const step of path) {
        expect(blocked[step.y][step.x]).toBe(false);
      }
    }
  });

  it('resolves taps directly on each building sprite to the matching station', () => {
    for (const s of STATIONS) {
      const midX = (s.tileX + s.colW / 2) * TILE_SIZE;
      const midY = (s.tileY + s.colH / 2) * TILE_SIZE;
      const resolved = resolveStationAtPixel(midX, midY);
      expect(resolved?.id).toBe(s.id);
    }
  });

  it('finds nearest walkable tile when tapping inside a blocked footprint', () => {
    const insideHq = { x: 11, y: 2 };
    expect(blocked[insideHq.y][insideHq.x]).toBe(true);
    const nearest = findNearestWalkable(insideHq, blocked, 3);
    expect(nearest).not.toBeNull();
    expect(blocked[nearest!.y][nearest!.x]).toBe(false);
  });
});
