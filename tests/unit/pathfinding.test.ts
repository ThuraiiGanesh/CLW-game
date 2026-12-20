import { describe, expect, it } from 'vitest';
import { MISSIONS, type MissionId } from '../../src/data/missions';
import {
  MAP_COLS,
  MAP_PROPS,
  MAP_ROWS,
  SPAWN_TILE,
  STATION_MAP,
  STATIONS,
  TILE_SIZE,
  buildCollisionGrid,
  getPropFootprint,
  getTileKind,
} from '../../src/game/map';
import { findPath, resolveStationAtPixel } from '../../src/game/pathfinding';

describe('winding sequential route map & gates', () => {
  it('spawns player on a walkable tile and reaches Stop 1 (BobaDrop)', () => {
    const blocked = buildCollisionGrid([]);
    expect(blocked[SPAWN_TILE.y][SPAWN_TILE.x]).toBe(false);

    const stop1 = STATION_MAP.boba.interactTile;
    const path = findPath(SPAWN_TILE, stop1, blocked);
    expect(path.length).toBeGreaterThan(0);
    expect(path[path.length - 1]).toEqual(stop1);
  });

  it('locks Stop 2..6 behind sequential gates and unlocks each stop in order', () => {
    const completed: MissionId[] = [];
    for (let i = 0; i < MISSIONS.length; i++) {
      const currId = MISSIONS[i].id;
      const blockedNow = buildCollisionGrid(completed);
      const from = i === 0 ? SPAWN_TILE : STATION_MAP[MISSIONS[i - 1].id].interactTile;
      const to = STATION_MAP[currId].interactTile;

      // Current stop MUST be reachable
      const pathCurr = findPath(from, to, blockedNow);
      expect(pathCurr.length, `Stop ${i + 1} (${currId}) should be reachable`).toBeGreaterThan(0);

      // Next stop MUST be blocked while current stop is NOT cleared!
      if (i + 1 < MISSIONS.length) {
        const nextId = MISSIONS[i + 1].id;
        const nextTo = STATION_MAP[nextId].interactTile;
        const blockedPath = findPath(from, nextTo, blockedNow);
        expect(blockedPath.length, `Stop ${i + 2} (${nextId}) must be locked before clearing ${currId}`).toBe(0);
      }

      completed.push(currId);
    }

    // With all 6 cleared, full trail Spawn -> CLW HQ Summit is completely unobstructed!
    const allOpen = buildCollisionGrid(completed);
    const summitPath = findPath(SPAWN_TILE, STATION_MAP.hq.interactTile, allOpen);
    expect(summitPath.length).toBeGreaterThan(20);
  });

  it('resolves pixel taps directly on each station building', () => {
    for (const s of STATIONS) {
      const midX = (s.tileX + s.colW / 2) * TILE_SIZE;
      const midY = (s.tileY + s.colH / 2) * TILE_SIZE;
      expect(resolveStationAtPixel(midX, midY)?.id).toBe(s.id);
    }
  });

  it('places every Christmas & winter prop strictly on grass tiles with zero footprint overlaps', () => {
    const occupied = new Map<string, string>();
    // Reserve station building & NPC tiles too so no prop can touch a building!
    for (const s of STATIONS) {
      for (let dy = 0; dy < s.colH; dy++) {
        for (let dx = 0; dx < s.colW; dx++) {
          occupied.set(`${s.tileX + dx},${s.tileY + dy}`, `station:${s.id}`);
        }
      }
      occupied.set(`${s.npcTile.x},${s.npcTile.y}`, `npc:${s.id}`);
    }

    const issues: string[] = [];
    for (const p of MAP_PROPS) {
      const { w, h } = getPropFootprint(p);
      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
          const tx = p.tileX + dx;
          const ty = p.tileY + dy;
          if (!(tx >= 1 && tx < MAP_COLS - 1 && ty >= 1 && ty < MAP_ROWS - 1)) {
            issues.push(`${p.kind}@(${p.tileX},${p.tileY}): (${tx},${ty}) out of bounds`);
            continue;
          }
          const kind = getTileKind(tx, ty);
          if (kind !== 'grass') {
            issues.push(`${p.kind}@(${p.tileX},${p.tileY}): (${tx},${ty}) is on ${kind}`);
          }
          const key = `${tx},${ty}`;
          const prev = occupied.get(key);
          if (prev) {
            issues.push(`${p.kind}@(${p.tileX},${p.tileY}): (${tx},${ty}) overlaps ${prev}`);
          } else {
            occupied.set(key, `${p.kind}@(${p.tileX},${p.tileY})`);
          }
        }
      }
    }
    expect(issues).toEqual([]);
  });
});
