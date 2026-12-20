import { sfx } from '../audio/sfx';
import { MISSION_MAP, type MissionId } from '../data/missions';
import { getBuildings } from './buildings';
import {
  MAP_COLS,
  MAP_PROPS,
  MAP_ROWS,
  SPAWN_TILE,
  STATION_MAP,
  STATIONS,
  TILE_SIZE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  buildCollisionGrid,
  getMapAssets,
  type StationDef,
  type TileCoord,
} from './map';
import { ParticlePool } from './particles';
import { findNearestWalkable, findPath, resolveStationAtPixel } from './pathfinding';
import { drawPixelShadow } from './pixelArt';
import { getSpriteBank, type Facing } from './sprites';

export interface EngineCallbacks {
  onOpenStation: (id: MissionId) => void;
  onNearbyStationChange: (id: MissionId | null) => void;
  onFirstMove: () => void;
}

export interface GameSnapshot {
  playerTile: TileCoord;
  playerPos: { x: number; y: number };
  facing: Facing;
  moving: boolean;
  nearbyStationId: MissionId | null;
  completedIds: MissionId[];
  scale: number;
}

const MOVE_SPEED = 86; // world px/sec (~5.4 tiles/sec, crisp Pokémon run feel)

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private blocked = buildCollisionGrid();
  private mapAssets = getMapAssets();
  private buildings = getBuildings();
  private sprites = getSpriteBank();
  private particles = new ParticlePool();

  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private leafTimer = 0;
  private stepSoundTimer = 0;
  private dustTimer = 0;

  private playerX = SPAWN_TILE.x * TILE_SIZE + TILE_SIZE / 2;
  private playerY = SPAWN_TILE.y * TILE_SIZE + TILE_SIZE / 2;
  private facing: Facing = 'up';
  private walkAnim = 0;
  private isMoving = false;
  private firstMoved = false;

  private path: TileCoord[] = [];
  private pendingStationId: MissionId | null = null;
  private tapReticle: { x: number; y: number; life: number } | null = null;
  private nearbyStationId: MissionId | null = null;

  private completedIds = new Set<MissionId>();
  private inputBlocked = false;
  private keys = new Set<string>();
  private dpadDir: Facing | null = null;

  private viewW = 390;
  private viewH = 844;
  private scale = 3;
  private camX = 0;
  private camY = 0;
  private hasInitCamera = false;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context unavailable');
    this.ctx = context;
    this.callbacks = callbacks;

    this.handleResize();
    this.bindEvents();
    this.exposeDebugHook();
    this.updateNearbyStation();
  }

  private exposeDebugHook(): void {
    (window as unknown as Record<string, unknown>).__CLW_GAME__ = {
      getState: (): GameSnapshot => ({
        playerTile: this.getPlayerTile(),
        playerPos: { x: Math.round(this.playerX), y: Math.round(this.playerY) },
        facing: this.facing,
        moving: this.isMoving,
        nearbyStationId: this.nearbyStationId,
        completedIds: Array.from(this.completedIds),
        scale: this.scale,
      }),
      getStationScreenPoint: (id: MissionId): { x: number; y: number } => {
        const s = STATION_MAP[id];
        const rect = this.canvas.getBoundingClientRect();
        const wx = s.npcTile.x * TILE_SIZE + 8;
        const wy = s.npcTile.y * TILE_SIZE;
        return {
          x: rect.left + (wx - this.camX) * this.scale,
          y: rect.top + (wy - this.camY) * this.scale,
        };
      },
      walkToStation: (id: MissionId) => {
        this.walkToStation(id);
      },
      openStation: (id: MissionId) => {
        this.callbacks.onOpenStation(id);
      },
    };
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
  }

  destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
  }

  start(): void {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  setCompletedIds(ids: MissionId[]): void {
    this.completedIds = new Set(ids);
  }

  setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;
    if (blocked) {
      this.keys.clear();
      this.dpadDir = null;
    }
  }

  setDpadDirection(dir: Facing | null): void {
    this.dpadDir = dir;
    if (dir && !this.inputBlocked) {
      this.path = [];
      this.pendingStationId = null;
      this.notifyFirstMove();
    }
  }

  interactNearby(): boolean {
    if (this.inputBlocked) return false;
    if (!this.nearbyStationId) return false;
    sfx.unlock();
    sfx.playInteract();
    this.callbacks.onOpenStation(this.nearbyStationId);
    return true;
  }

  walkToStation(id: MissionId): void {
    const station = STATION_MAP[id];
    if (!station) return;
    sfx.unlock();
    this.notifyFirstMove();

    const start = this.getPlayerTile();
    if (start.x === station.interactTile.x && start.y === station.interactTile.y) {
      this.facing = station.faceOnArrive;
      this.path = [];
      this.pendingStationId = null;
      sfx.playInteract();
      this.callbacks.onOpenStation(id);
      return;
    }

    const found = findPath(start, station.interactTile, this.blocked);
    this.path = found;
    this.pendingStationId = id;
    this.tapReticle = {
      x: station.interactTile.x * TILE_SIZE + 8,
      y: station.interactTile.y * TILE_SIZE + 8,
      life: 0.75,
    };
  }

  celebrateStation(id: MissionId, isGrandFinale = false): void {
    const s = STATION_MAP[id];
    const cx = s.npcTile.x * TILE_SIZE + 8;
    const cy = s.npcTile.y * TILE_SIZE + 4;
    this.particles.spawnConfetti(cx, cy, isGrandFinale ? 52 : 28);
    this.particles.spawnShockwave(cx, cy + 8, isGrandFinale ? '#FFD166' : '#56D89B', isGrandFinale ? 120 : 60);
    if (isGrandFinale) {
      const hq = STATION_MAP.hq;
      this.particles.spawnConfetti(hq.npcTile.x * TILE_SIZE + 8, hq.npcTile.y * TILE_SIZE, 40);
      this.particles.spawnShockwave(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, '#3C85DE', 180);
    }
  }

  resetPlayer(): void {
    this.playerX = SPAWN_TILE.x * TILE_SIZE + TILE_SIZE / 2;
    this.playerY = SPAWN_TILE.y * TILE_SIZE + TILE_SIZE / 2;
    this.facing = 'up';
    this.path = [];
    this.pendingStationId = null;
    this.tapReticle = null;
    this.updateNearbyStation();
  }

  private notifyFirstMove(): void {
    if (!this.firstMoved) {
      this.firstMoved = true;
      this.callbacks.onFirstMove();
    }
  }

  private getPlayerTile(): TileCoord {
    return {
      x: Math.max(0, Math.min(MAP_COLS - 1, Math.floor(this.playerX / TILE_SIZE))),
      y: Math.max(0, Math.min(MAP_ROWS - 1, Math.floor(this.playerY / TILE_SIZE))),
    };
  }

  private handleResize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.canvas.width = Math.round(this.viewW * dpr);
    this.canvas.height = Math.round(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;

    // Frame the full sunlit campus cleanly on desktop & tablets; crisp neighborhood zoom on phones
    if (this.viewW >= 900) {
      const fitX = this.viewW / WORLD_WIDTH;
      const fitY = this.viewH / WORLD_HEIGHT;
      this.scale = Math.max(2, Math.min(3, Math.min(fitX, fitY)));
    } else if (this.viewW >= 700) {
      const fitX = this.viewW / WORLD_WIDTH;
      const fitY = this.viewH / WORLD_HEIGHT;
      this.scale = Math.max(2, Math.min(2.6, Math.min(fitX, fitY)));
    } else if (this.viewW >= 360) {
      this.scale = 2.4;
    } else {
      this.scale = 2;
    }

    this.snapCamera();
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.dpadDir = null;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.inputBlocked) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
      e.preventDefault();
      sfx.unlock();
      this.keys.add(k);
      this.path = [];
      this.pendingStationId = null;
      this.notifyFirstMove();
    } else if (k === 'enter' || k === ' ' || k === 'e') {
      if (this.nearbyStationId) {
        e.preventDefault();
        this.interactNearby();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key.toLowerCase());
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.inputBlocked) return;
    sfx.unlock();
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const wx = sx / this.scale + this.camX;
    const wy = sy / this.scale + this.camY;

    this.notifyFirstMove();

    // Direct tap on a building / NPC / floating ! marker
    const hitStation = resolveStationAtPixel(wx, wy);
    if (hitStation) {
      this.walkToStation(hitStation.id);
      return;
    }

    // Tap ground tile to walk
    const tx = Math.max(0, Math.min(MAP_COLS - 1, Math.floor(wx / TILE_SIZE)));
    const ty = Math.max(0, Math.min(MAP_ROWS - 1, Math.floor(wy / TILE_SIZE)));
    const goal = findNearestWalkable({ x: tx, y: ty }, this.blocked, 2);
    if (!goal) return;

    const start = this.getPlayerTile();
    const found = findPath(start, goal, this.blocked);
    this.path = found;
    this.pendingStationId = null;
    this.tapReticle = {
      x: goal.x * TILE_SIZE + 8,
      y: goal.y * TILE_SIZE + 8,
      life: 0.65,
    };
  };

  private getManualDir(): { dx: number; dy: number } | null {
    if (this.dpadDir) {
      if (this.dpadDir === 'up') return { dx: 0, dy: -1 };
      if (this.dpadDir === 'down') return { dx: 0, dy: 1 };
      if (this.dpadDir === 'left') return { dx: -1, dy: 0 };
      if (this.dpadDir === 'right') return { dx: 1, dy: 0 };
    }
    let dx = 0;
    let dy = 0;
    if (this.keys.has('arrowup') || this.keys.has('w')) dy -= 1;
    if (this.keys.has('arrowdown') || this.keys.has('s')) dy += 1;
    if (this.keys.has('arrowleft') || this.keys.has('a')) dx -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d')) dx += 1;
    if (dx === 0 && dy === 0) return null;
    const len = Math.hypot(dx, dy);
    return { dx: dx / len, dy: dy / len };
  }

  private canOccupy(px: number, py: number): boolean {
    const r = 4.5;
    const corners = [
      { x: px - r, y: py - r },
      { x: px + r, y: py - r },
      { x: px - r, y: py + r },
      { x: px + r, y: py + r },
    ];
    for (const c of corners) {
      const tx = Math.floor(c.x / TILE_SIZE);
      const ty = Math.floor(c.y / TILE_SIZE);
      if (tx < 0 || tx >= MAP_COLS || ty < 0 || ty >= MAP_ROWS) return false;
      if (this.blocked[ty][tx]) return false;
    }
    return true;
  }

  private update(dt: number): void {
    this.elapsed += dt;

    // Gentle drifting campus leaves & sunlight motes
    this.leafTimer += dt;
    if (this.leafTimer > 1.35) {
      this.leafTimer = 0;
      this.particles.spawnLeaf(Math.random() * WORLD_WIDTH, Math.random() * (WORLD_HEIGHT * 0.55));
    }

    if (this.tapReticle) {
      this.tapReticle.life -= dt;
      if (this.tapReticle.life <= 0) this.tapReticle = null;
    }

    let moved = false;

    if (!this.inputBlocked) {
      const manual = this.getManualDir();
      if (manual) {
        const vx = manual.dx * MOVE_SPEED * dt;
        const vy = manual.dy * MOVE_SPEED * dt;

        // Axis-separated collision for smooth wall sliding
        if (this.canOccupy(this.playerX + vx, this.playerY)) {
          this.playerX += vx;
          moved = true;
        }
        if (this.canOccupy(this.playerX, this.playerY + vy)) {
          this.playerY += vy;
          moved = true;
        }

        if (Math.abs(manual.dx) > Math.abs(manual.dy)) {
          this.facing = manual.dx > 0 ? 'right' : 'left';
        } else {
          this.facing = manual.dy > 0 ? 'down' : 'up';
        }
      } else if (this.path.length > 0) {
        const nextTile = this.path[0];
        const tx = nextTile.x * TILE_SIZE + TILE_SIZE / 2;
        const ty = nextTile.y * TILE_SIZE + TILE_SIZE / 2;
        const dx = tx - this.playerX;
        const dy = ty - this.playerY;
        const dist = Math.hypot(dx, dy);

        if (dist <= MOVE_SPEED * dt + 1) {
          this.playerX = tx;
          this.playerY = ty;
          this.path.shift();
          moved = true;
          if (this.path.length === 0 && this.pendingStationId) {
            const targetId = this.pendingStationId;
            this.pendingStationId = null;
            this.facing = STATION_MAP[targetId].faceOnArrive;
            this.isMoving = false;
            this.updateNearbyStation();
            sfx.playInteract();
            this.callbacks.onOpenStation(targetId);
          }
        } else {
          this.playerX += (dx / dist) * MOVE_SPEED * dt;
          this.playerY += (dy / dist) * MOVE_SPEED * dt;
          if (Math.abs(dx) > Math.abs(dy)) {
            this.facing = dx > 0 ? 'right' : 'left';
          } else {
            this.facing = dy > 0 ? 'down' : 'up';
          }
          moved = true;
        }
      }
    }

    this.isMoving = moved;
    if (moved) {
      this.walkAnim += dt * 8.5;
      this.dustTimer += dt;
      if (this.dustTimer > 0.16) {
        this.dustTimer = 0;
        this.particles.spawnDust(this.playerX, this.playerY + 5);
      }
      this.stepSoundTimer += dt;
      if (this.stepSoundTimer > 0.28) {
        this.stepSoundTimer = 0;
        sfx.playStep();
      }
    } else {
      this.walkAnim = 0;
      this.stepSoundTimer = 0.2;
    }

    this.particles.update(dt);
    this.updateNearbyStation();
    this.updateCamera(dt);
  }

  private updateNearbyStation(): void {
    const pt = this.getPlayerTile();
    let best: MissionId | null = null;
    for (const s of STATIONS) {
      const distNpc = Math.abs(pt.x - s.npcTile.x) + Math.abs(pt.y - s.npcTile.y);
      const distInteract = Math.abs(pt.x - s.interactTile.x) + Math.abs(pt.y - s.interactTile.y);
      if (distNpc <= 1 || distInteract === 0) {
        best = s.id;
        break;
      }
    }
    if (best !== this.nearbyStationId) {
      this.nearbyStationId = best;
      this.callbacks.onNearbyStationChange(best);
    }
  }

  private getTargetCamera(): { x: number; y: number } {
    const visibleW = this.viewW / this.scale;
    const visibleH = this.viewH / this.scale;
    let tx = this.playerX - visibleW / 2;
    let ty = this.playerY - visibleH / 2;

    if (visibleW >= WORLD_WIDTH) {
      tx = -(visibleW - WORLD_WIDTH) / 2;
    } else {
      tx = Math.max(0, Math.min(WORLD_WIDTH - visibleW, tx));
    }
    if (visibleH >= WORLD_HEIGHT) {
      ty = -(visibleH - WORLD_HEIGHT) / 2;
    } else {
      ty = Math.max(0, Math.min(WORLD_HEIGHT - visibleH, ty));
    }
    return { x: tx, y: ty };
  }

  private snapCamera(): void {
    const target = this.getTargetCamera();
    this.camX = target.x;
    this.camY = target.y;
    this.hasInitCamera = true;
  }

  private updateCamera(dt: number): void {
    if (!this.hasInitCamera) {
      this.snapCamera();
      return;
    }
    const target = this.getTargetCamera();
    const t = Math.min(1, dt * 8);
    this.camX += (target.x - this.camX) * t;
    this.camY += (target.y - this.camY) * t;
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    // Outer sunlit grass backdrop when viewport is larger than world
    ctx.fillStyle = '#38764C';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    ctx.save();
    ctx.scale(this.scale, this.scale);
    ctx.translate(-Math.round(this.camX), -Math.round(this.camY));

    // 1. Baked ground tilemap
    ctx.drawImage(this.mapAssets.ground, 0, 0);

    // 2. Subtle glowing highlight ring under walkable tap target or nearby interact tile
    if (this.nearbyStationId) {
      const s = STATION_MAP[this.nearbyStationId];
      const pulse = 0.35 + Math.sin(this.elapsed * 6) * 0.16;
      ctx.fillStyle = this.completedIds.has(s.id)
        ? `rgba(31, 157, 104, ${pulse})`
        : `rgba(255, 209, 102, ${pulse})`;
      ctx.fillRect(s.interactTile.x * 16 + 1, s.interactTile.y * 16 + 1, 14, 14);
      ctx.strokeStyle = this.completedIds.has(s.id) ? '#146E48' : '#1A1E2E';
      ctx.lineWidth = 1;
      ctx.strokeRect(s.interactTile.x * 16 + 1.5, s.interactTile.y * 16 + 1.5, 13, 13);
    }

    if (this.tapReticle) {
      const alpha = Math.max(0, this.tapReticle.life / 0.75);
      const r = 4 + (1 - alpha) * 6;
      ctx.save();
      ctx.strokeStyle = '#FFD166';
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        Math.round(this.tapReticle.x - r),
        Math.round(this.tapReticle.y - r),
        Math.round(r * 2),
        Math.round(r * 2),
      );
      ctx.restore();
    }

    // 3. Collect all depth-sorted world drawables
    interface Drawable {
      sortY: number;
      draw: () => void;
    }
    const items: Drawable[] = [];
    const completedCount = this.completedIds.size;

    // Buildings
    for (const s of STATIONS) {
      const renderer = this.buildings[s.id];
      const cleared = this.completedIds.has(s.id);
      items.push({
        sortY: s.sortY,
        draw: () => {
          ctx.drawImage(renderer.base, s.drawX, s.drawY);
          renderer.drawOverlay(ctx, s.drawX, s.drawY, this.elapsed, cleared, completedCount);
        },
      });
    }

    // Props (fountain, trees, lamps, benches)
    const treeFrame = Math.floor(this.elapsed * 1.4) % 2;
    const fountainFrame = Math.floor(this.elapsed * 5) % 3;
    for (const p of MAP_PROPS) {
      const px = p.tileX * TILE_SIZE;
      const py = p.tileY * TILE_SIZE;
      if (p.kind === 'tree') {
        items.push({
          sortY: py + 15,
          draw: () => ctx.drawImage(this.mapAssets.trees[treeFrame], px - 5, py - 14),
        });
      } else if (p.kind === 'fountain') {
        items.push({
          sortY: py + 16,
          draw: () => ctx.drawImage(this.mapAssets.fountain[fountainFrame], px - 2, py - 11),
        });
      } else if (p.kind === 'lamp') {
        items.push({
          sortY: py + 14,
          draw: () => ctx.drawImage(this.mapAssets.lamp, px + 2, py - 12),
        });
      } else if (p.kind === 'bench') {
        items.push({
          sortY: py + 12,
          draw: () => ctx.drawImage(this.mapAssets.bench, px - 2, py + 2),
        });
      }
    }

    // NPCs
    const npcIdleFrame = Math.floor(this.elapsed * 2.5) % 2;
    for (const s of STATIONS) {
      const cleared = this.completedIds.has(s.id);
      const set = this.sprites.npcs[s.id];
      const sprite = cleared ? set.cleared[npcIdleFrame] : set.idle[npcIdleFrame];
      const hover = s.id === 'ai' ? Math.round(Math.sin(this.elapsed * 4.5) * 1.5) : 0;
      const nx = s.npcTile.x * TILE_SIZE;
      const ny = s.npcTile.y * TILE_SIZE - 8;
      items.push({
        sortY: s.npcTile.y * TILE_SIZE + 14,
        draw: () => {
          drawPixelShadow(ctx, nx + 8, s.npcTile.y * TILE_SIZE + 13, 5, 2.5, 0.3);
          ctx.drawImage(sprite, nx, ny + hover);
        },
      });
    }

    // Player
    items.push({
      sortY: this.playerY + 5,
      draw: () => {
        const frames = this.sprites.player[this.facing];
        let sprite = frames[0];
        if (this.isMoving) {
          sprite = frames[Math.floor(this.walkAnim) % frames.length];
        } else if (this.facing === 'down' && Math.floor(this.elapsed * 1.2) % 6 === 0) {
          sprite = this.sprites.player.blinkDown;
        }
        drawPixelShadow(ctx, this.playerX, this.playerY + 5, 5.5, 2.6, 0.34);
        ctx.drawImage(sprite, Math.round(this.playerX - 8), Math.round(this.playerY - 18));
      },
    });

    items.sort((a, b) => a.sortY - b.sortY);
    for (const item of items) item.draw();

    // 4. Floating quest markers (! / ✓) and crisp station pills drawn on top for instant clarity
    for (const s of STATIONS) {
      this.drawStationMarker(ctx, s);
    }

    // 5. Particles & compliance shockwaves
    this.particles.render(ctx);

    ctx.restore();
  }

  private drawStationMarker(ctx: CanvasRenderingContext2D, s: StationDef): void {
    const cleared = this.completedIds.has(s.id);
    const cx = s.npcTile.x * TILE_SIZE + 8;
    const bob = Math.round(Math.sin(this.elapsed * 4.5 + s.tileX) * 2);

    if (cleared) {
      const m = this.sprites.questDone;
      ctx.drawImage(m, Math.round(cx - m.width / 2), Math.round(s.npcTile.y * TILE_SIZE - 20 + bob * 0.5));
    } else {
      const frame = Math.floor(this.elapsed * 3) % this.sprites.questAlert.length;
      const m = this.sprites.questAlert[frame];
      ctx.drawImage(m, Math.round(cx - m.width / 2), Math.round(s.npcTile.y * TILE_SIZE - 24 + bob));
    }

    // Subtle crisp topic tag under building only when nearby (keeps map uncluttered)
    if (this.nearbyStationId === s.id) {
      const label = MISSION_MAP[s.id].shortName;
      ctx.font = 'bold 5.5px "Space Grotesk", sans-serif';
      const w = ctx.measureText(label).width + 6;
      const lx = Math.round(cx - w / 2);
      const ly = Math.round(s.drawY - 8);
      ctx.fillStyle = '#1A1E2E';
      ctx.fillRect(lx, ly, Math.round(w), 9);
      ctx.fillStyle = cleared ? '#56D89B' : '#FFD166';
      ctx.fillRect(lx + 1, ly + 1, Math.round(w) - 2, 7);
      ctx.fillStyle = '#1A1E2E';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, ly + 4.8);
    }
  }
}
