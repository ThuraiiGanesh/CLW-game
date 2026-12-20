import { sfx } from '../audio/sfx';
import { MISSION_MAP, MISSIONS, type MissionId } from '../data/missions';
import { getBuildings } from './buildings';
import {
  MAP_COLS,
  MAP_PROPS,
  MAP_ROWS,
  ROUTE_ARROWS,
  ROUTE_GATES,
  SPAWN_TILE,
  STATION_MAP,
  STATIONS,
  TILE_SIZE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  buildCollisionGrid,
  getMapAssets,
  type RouteGateDef,
  type StationDef,
  type TileCoord,
} from './map';
import { ParticlePool } from './particles';
import { resolveStationAtPixel } from './pathfinding';
import { drawPixelShadow } from './pixelArt';
import { getSpriteBank, type Facing } from './sprites';

export interface EngineCallbacks {
  onOpenStation: (id: MissionId) => void;
  onNearbyStationChange: (id: MissionId | null) => void;
  onGateBlocked: (requiredMissionId: MissionId) => void;
  onFirstMove: () => void;
}

export interface GameSnapshot {
  playerTile: TileCoord;
  playerPos: { x: number; y: number };
  facing: Facing;
  moving: boolean;
  nearbyStationId: MissionId | null;
  completedIds: MissionId[];
  currentStopIndex: number;
  joystickActive: boolean;
  scale: number;
}

interface FloatingJoystick {
  pointerId: number;
  originX: number;
  originY: number;
  currX: number;
  currY: number;
  dx: number;
  dy: number;
}

interface SnowFlake {
  x: number; // normalized [0..1] viewport space
  y: number; // normalized [0..1] viewport space
  speed: number; // screen px/sec
  drift: number; // horizontal sway amplitude px
  freq: number; // sway angular frequency
  phase: number;
  layer: 0 | 1; // 0 = far crisp dot w/ shadow, 1 = hero 5-px '+' crystal flake
  size: number;
}

const SNOW_COUNT = 92;
const FROST_SPARKLES: Array<{ x: number; y: number; phase: number }> = [
  { x: 46, y: 786, phase: 0.2 },
  { x: 248, y: 718, phase: 1.4 },
  { x: 282, y: 726, phase: 2.8 },
  { x: 112, y: 696, phase: 0.9 },
  { x: 224, y: 620, phase: 3.7 },
  { x: 48, y: 540, phase: 2.1 },
  { x: 274, y: 492, phase: 4.5 },
  { x: 76, y: 312, phase: 1.7 },
  { x: 96, y: 300, phase: 3.3 },
  { x: 238, y: 248, phase: 0.5 },
  { x: 52, y: 120, phase: 2.9 },
  { x: 280, y: 116, phase: 4.1 },
];

const MOVE_SPEED = 96; // world px/sec — snappy finger-joystick movement
const JOYSTICK_MAX_RADIUS = 42;
const JOYSTICK_DEADZONE = 6;

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private completedIds = new Set<MissionId>();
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
  private gateBumpCooldown = 0;

  private playerX = SPAWN_TILE.x * TILE_SIZE + TILE_SIZE / 2;
  private playerY = SPAWN_TILE.y * TILE_SIZE + TILE_SIZE / 2;
  private facing: Facing = 'up';
  private walkAnim = 0;
  private isMoving = false;
  private firstMoved = false;

  private nearbyStationId: MissionId | null = null;
  private inputBlocked = false;
  private keys = new Set<string>();
  private dpadDir: Facing | null = null;
  private joystick: FloatingJoystick | null = null;

  private viewW = 390;
  private viewH = 844;
  private scale = 2.6;
  private camX = 0;
  private camY = 0;
  private hasInitCamera = false;
  private snowFlakes: SnowFlake[] = [];
  private reducedMotion = false;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context unavailable');
    this.ctx = context;
    this.callbacks = callbacks;

    try {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      this.reducedMotion = false;
    }

    // Pre-allocate 92 crisp 2-layer parallax snowflakes (zero GC churn)
    for (let i = 0; i < SNOW_COUNT; i++) {
      const hero = i >= 56;
      this.snowFlakes.push({
        x: Math.random(),
        y: Math.random(),
        speed: hero ? 34 + Math.random() * 28 : 22 + Math.random() * 20,
        drift: hero ? 10 + Math.random() * 14 : 5 + Math.random() * 8,
        freq: hero ? 1.1 + Math.random() * 1.1 : 0.7 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        layer: hero ? 1 : 0,
        size: hero ? 1 : Math.random() > 0.55 ? 3 : 2,
      });
    }

    this.handleResize();
    this.bindEvents();
    if (import.meta.env.DEV) {
      this.exposeDebugHook();
    }
    this.updateNearbyStation();

    // Seed initial gentle snowfall across the viewport so frame #1 looks magical!
    for (let i = 0; i < 24; i++) {
      this.particles.spawnSnowflake(
        this.camX + Math.random() * (this.viewW / this.scale),
        this.camY + Math.random() * (this.viewH / this.scale),
      );
    }
  }

  private getCurrentStopIndex(): number {
    for (let i = 0; i < MISSIONS.length; i++) {
      if (!this.completedIds.has(MISSIONS[i].id)) return i;
    }
    return MISSIONS.length;
  }

  private isStationUnlocked(id: MissionId): boolean {
    const idx = MISSIONS.findIndex((m) => m.id === id);
    if (idx <= 0) return true;
    return this.completedIds.has(MISSIONS[idx - 1].id);
  }

  private exposeDebugHook(): void {
    if (!import.meta.env.DEV) return;
    (window as unknown as Record<string, unknown>).__CLW_GAME__ = {
      getState: (): GameSnapshot => ({
        playerTile: this.getPlayerTile(),
        playerPos: { x: Math.round(this.playerX), y: Math.round(this.playerY) },
        facing: this.facing,
        moving: this.isMoving,
        nearbyStationId: this.nearbyStationId,
        completedIds: Array.from(this.completedIds),
        currentStopIndex: this.getCurrentStopIndex(),
        joystickActive: this.joystick !== null,
        scale: this.scale,
      }),
      openStation: (id: MissionId) => {
        if (this.isStationUnlocked(id)) {
          this.callbacks.onOpenStation(id);
        }
      },
      placeNearStation: (id: MissionId) => {
        const s = STATION_MAP[id];
        this.playerX = s.interactTile.x * TILE_SIZE + TILE_SIZE / 2;
        this.playerY = s.interactTile.y * TILE_SIZE + TILE_SIZE / 2;
        this.facing = s.faceOnArrive;
        this.snapCamera();
        this.updateNearbyStation();
      },
    };
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerUp);
  }

  destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerUp);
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
    const prev = this.completedIds;
    const next = new Set(ids);
    this.completedIds = next;
    this.blocked = buildCollisionGrid(next);

    // Trigger emerald gate-open burst whenever a gate newly unlocks!
    for (const gate of ROUTE_GATES) {
      if (!prev.has(gate.requires) && next.has(gate.requires)) {
        const gx = ((gate.xStart + gate.xEnd + 1) / 2) * TILE_SIZE;
        const gy = gate.y * TILE_SIZE + 8;
        this.particles.spawnConfetti(gx, gy, 24);
        this.particles.spawnShockwave(gx, gy, '#56D89B', 52);
      }
    }
  }

  setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;
    if (blocked) {
      this.keys.clear();
      this.dpadDir = null;
      this.joystick = null;
    }
  }

  setDpadDirection(dir: Facing | null): void {
    this.dpadDir = dir;
    if (dir && !this.inputBlocked) {
      this.notifyFirstMove();
    }
  }

  interactNearby(): boolean {
    if (this.inputBlocked || !this.nearbyStationId) return false;
    sfx.unlock();
    sfx.playInteract();
    this.callbacks.onOpenStation(this.nearbyStationId);
    return true;
  }

  celebrateStation(id: MissionId, isGrandFinale = false, streak = 0, streakBonus = 0): void {
    const s = STATION_MAP[id];
    const cx = s.npcTile.x * TILE_SIZE + 8;
    const cy = s.npcTile.y * TILE_SIZE + 4;
    this.particles.spawnConfetti(cx, cy, isGrandFinale ? 56 : streak >= 2 ? 38 : 28);
    this.particles.spawnShockwave(cx, cy + 8, isGrandFinale || streak >= 2 ? '#FFD166' : '#56D89B', isGrandFinale ? 110 : 56);
    if (streak >= 2 && streakBonus > 0) {
      this.particles.spawnFloatingText(cx, cy - 16, `${streak}x +${streakBonus}!`, '#FFD166');
    } else if (isGrandFinale) {
      this.particles.spawnFloatingText(cx, cy - 16, '6/6 CLEAR!', '#56D89B');
    }
    if (isGrandFinale) {
      this.particles.spawnShockwave(this.playerX, this.playerY, '#3C85DE', 160);
    }
  }

  resetPlayer(): void {
    this.playerX = SPAWN_TILE.x * TILE_SIZE + TILE_SIZE / 2;
    this.playerY = SPAWN_TILE.y * TILE_SIZE + TILE_SIZE / 2;
    this.facing = 'up';
    this.joystick = null;
    this.snapCamera();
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

    // Close-up Pokémon route zoom: player sees one scenic trail zone at a time!
    if (this.viewW >= 1000) {
      this.scale = 3;
    } else if (this.viewW >= 600) {
      this.scale = 2.8;
    } else {
      this.scale = 2.55;
    }

    this.snapCamera();
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.dpadDir = null;
    this.joystick = null;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.inputBlocked) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
      e.preventDefault();
      sfx.unlock();
      this.keys.add(k);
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

    // Tapping a nearby unlocked station opens it directly (no auto-walking across the map!)
    const hitStation = resolveStationAtPixel(wx, wy);
    if (hitStation && this.isStationUnlocked(hitStation.id)) {
      const distTiles = Math.hypot(
        this.playerX / TILE_SIZE - (hitStation.npcTile.x + 0.5),
        this.playerY / TILE_SIZE - (hitStation.npcTile.y + 0.5),
      );
      if (distTiles <= 2.6) {
        sfx.playInteract();
        this.callbacks.onOpenStation(hitStation.id);
        return;
      }
    }

    // Start floating virtual joystick anchored right where the player placed their finger!
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
    this.joystick = {
      pointerId: e.pointerId,
      originX: sx,
      originY: sy,
      currX: sx,
      currY: sy,
      dx: 0,
      dy: 0,
    };
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.joystick || e.pointerId !== this.joystick.pointerId) return;
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const rawX = sx - this.joystick.originX;
    const rawY = sy - this.joystick.originY;
    const dist = Math.hypot(rawX, rawY);

    if (dist > JOYSTICK_MAX_RADIUS) {
      this.joystick.currX = this.joystick.originX + (rawX / dist) * JOYSTICK_MAX_RADIUS;
      this.joystick.currY = this.joystick.originY + (rawY / dist) * JOYSTICK_MAX_RADIUS;
      this.joystick.dx = rawX / dist;
      this.joystick.dy = rawY / dist;
    } else {
      this.joystick.currX = sx;
      this.joystick.currY = sy;
      if (dist < JOYSTICK_DEADZONE) {
        this.joystick.dx = 0;
        this.joystick.dy = 0;
      } else {
        this.joystick.dx = rawX / JOYSTICK_MAX_RADIUS;
        this.joystick.dy = rawY / JOYSTICK_MAX_RADIUS;
        this.notifyFirstMove();
      }
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.joystick || e.pointerId !== this.joystick.pointerId) return;
    this.joystick = null;
  };

  private getManualDir(): { dx: number; dy: number } | null {
    if (this.joystick && (this.joystick.dx !== 0 || this.joystick.dy !== 0)) {
      const mag = Math.hypot(this.joystick.dx, this.joystick.dy);
      const scale = Math.min(1, mag * 1.15);
      return {
        dx: (this.joystick.dx / mag) * scale,
        dy: (this.joystick.dy / mag) * scale,
      };
    }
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

  private getLockedGateAtPixel(px: number, py: number): RouteGateDef | null {
    const tx = Math.floor(px / TILE_SIZE);
    const ty = Math.floor(py / TILE_SIZE);
    for (const gate of ROUTE_GATES) {
      if (this.completedIds.has(gate.requires)) continue;
      if (ty === gate.y && tx >= gate.xStart && tx <= gate.xEnd) return gate;
    }
    return null;
  }

  private canOccupy(px: number, py: number): { ok: boolean; blockedGate: RouteGateDef | null } {
    const r = 4.2;
    const corners = [
      { x: px - r, y: py - r },
      { x: px + r, y: py - r },
      { x: px - r, y: py + r },
      { x: px + r, y: py + r },
    ];
    for (const c of corners) {
      const tx = Math.floor(c.x / TILE_SIZE);
      const ty = Math.floor(c.y / TILE_SIZE);
      if (tx < 0 || tx >= MAP_COLS || ty < 0 || ty >= MAP_ROWS) {
        return { ok: false, blockedGate: null };
      }
      if (this.blocked[ty][tx]) {
        return { ok: false, blockedGate: this.getLockedGateAtPixel(c.x, c.y) };
      }
    }
    return { ok: true, blockedGate: null };
  }

  private update(dt: number): void {
    this.elapsed += dt;
    if (this.gateBumpCooldown > 0) this.gateBumpCooldown -= dt;

    // Update 2-layer parallax screen-space snowfall
    if (!this.reducedMotion) {
      const h = Math.max(1, this.viewH);
      for (let i = 0; i < this.snowFlakes.length; i++) {
        const f = this.snowFlakes[i];
        f.y += (f.speed * dt) / h;
        if (f.y > 1.03) {
          f.y = -0.03;
          f.x = Math.random();
        }
      }
    }

    // Gentle world-space snow flurries alongside crisp screen snowfall
    this.leafTimer += dt;
    if (this.leafTimer > 0.22) {
      this.leafTimer = 0;
      this.particles.spawnSnowflake(
        this.camX + Math.random() * (this.viewW / this.scale + 24) - 12,
        this.camY - 6 + Math.random() * 14,
      );
    }

    let moved = false;
    if (!this.inputBlocked) {
      const manual = this.getManualDir();
      if (manual) {
        const vx = manual.dx * MOVE_SPEED * dt;
        const vy = manual.dy * MOVE_SPEED * dt;

        const checkX = this.canOccupy(this.playerX + vx, this.playerY);
        if (checkX.ok) {
          this.playerX += vx;
          moved = true;
        } else if (checkX.blockedGate && this.gateBumpCooldown <= 0) {
          this.gateBumpCooldown = 2.2;
          sfx.playAlert();
          this.callbacks.onGateBlocked(checkX.blockedGate.requires);
        }

        const checkY = this.canOccupy(this.playerX, this.playerY + vy);
        if (checkY.ok) {
          this.playerY += vy;
          moved = true;
        } else if (checkY.blockedGate && this.gateBumpCooldown <= 0) {
          this.gateBumpCooldown = 2.2;
          sfx.playAlert();
          this.callbacks.onGateBlocked(checkY.blockedGate.requires);
        }

        if (Math.abs(manual.dx) > Math.abs(manual.dy)) {
          this.facing = manual.dx > 0 ? 'right' : 'left';
        } else {
          this.facing = manual.dy > 0 ? 'down' : 'up';
        }
      }
    }

    this.isMoving = moved;
    if (moved) {
      this.walkAnim += dt * 9;
      this.dustTimer += dt;
      if (this.dustTimer > 0.15) {
        this.dustTimer = 0;
        this.particles.spawnDust(this.playerX, this.playerY + 5);
      }
      this.stepSoundTimer += dt;
      if (this.stepSoundTimer > 0.27) {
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
      if (!this.isStationUnlocked(s.id)) continue;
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
    const t = Math.min(1, dt * 8.5);
    this.camX += (target.x - this.camX) * t;
    this.camY += (target.y - this.camY) * t;
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#B8D4EE';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    ctx.save();
    ctx.scale(this.scale, this.scale);
    ctx.translate(-Math.round(this.camX), -Math.round(this.camY));

    // 1. Baked winter ground tilemap
    ctx.drawImage(this.mapAssets.ground, 0, 0);

    // 1b. Flat ice ponds & cozy golden lantern snow pools underneath depth-sorted actors
    const pondFrame = Math.floor(this.elapsed * 2.2) % 2;
    for (const p of MAP_PROPS) {
      const px = p.tileX * TILE_SIZE;
      const py = p.tileY * TILE_SIZE;
      if (p.kind === 'icePond') {
        ctx.drawImage(this.mapAssets.icePond[pondFrame], px, py);
      } else if (p.kind === 'lamp') {
        const pulse = 0.24 + 0.06 * Math.sin(this.elapsed * 2.8 + p.tileX);
        ctx.save();
        ctx.fillStyle = `rgba(255, 224, 130, ${pulse})`;
        ctx.beginPath();
        ctx.ellipse(px + 8, py + 11, 16, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 2. Animated golden directional chevrons along the ACTIVE leg of the route!
    const currentLeg = this.getCurrentStopIndex();
    if (currentLeg < MISSIONS.length) {
      const pulse = 0.72 + 0.28 * Math.sin(this.elapsed * 5.5);
      ctx.save();
      ctx.globalAlpha = pulse;
      for (const a of ROUTE_ARROWS) {
        if (a.legIndex !== currentLeg) continue;
        this.drawChevron(ctx, a.x * 16 + 8, a.y * 16 + 8, a.dir);
      }
      ctx.restore();
    }

    // 3. Subtle glowing interact tile highlight when standing next to current/unlocked NPC
    if (this.nearbyStationId) {
      const s = STATION_MAP[this.nearbyStationId];
      const pulse = 0.35 + Math.sin(this.elapsed * 6) * 0.16;
      ctx.fillStyle = this.completedIds.has(s.id)
        ? `rgba(31, 157, 104, ${pulse})`
        : `rgba(255, 209, 102, ${pulse})`;
      ctx.fillRect(s.interactTile.x * 16 + 1, s.interactTile.y * 16 + 1, 14, 14);
      ctx.strokeStyle = this.completedIds.has(s.id) ? '#116B51' : '#172438';
      ctx.lineWidth = 1;
      ctx.strokeRect(s.interactTile.x * 16 + 1.5, s.interactTile.y * 16 + 1.5, 13, 13);
    }

    // 4. Depth-sorted world drawables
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

    // Props
    const treeFrame = Math.floor(this.elapsed * 1.4) % 2;
    const fountainFrame = Math.floor(this.elapsed * 5) % 3;
    const fairyFrame = Math.floor(this.elapsed * 2.4) % 2;
    for (const p of MAP_PROPS) {
      const px = p.tileX * TILE_SIZE;
      const py = p.tileY * TILE_SIZE;
      if (p.kind === 'tree') {
        items.push({
          sortY: py + 15,
          draw: () => ctx.drawImage(this.mapAssets.trees[treeFrame], px - 5, py - 16),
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
      } else if (p.kind === 'snowman') {
        items.push({
          sortY: py + 14,
          draw: () => ctx.drawImage(this.mapAssets.snowmen[fairyFrame], px, py - 6),
        });
      } else if (p.kind === 'hedge') {
        items.push({
          sortY: py + 13,
          draw: () => ctx.drawImage(this.mapAssets.hedges[fairyFrame], px, py + 1),
        });
      } else if (p.kind === 'cabin') {
        items.push({
          sortY: py + 31,
          draw: () => ctx.drawImage(this.mapAssets.cabin, px, py - 2),
        });
      } else if (p.kind === 'cafeTable') {
        items.push({
          sortY: py + 14,
          draw: () => ctx.drawImage(this.mapAssets.cafeTable, px - 3, py - 3),
        });
      } else if (p.kind === 'vending') {
        items.push({
          sortY: py + 14,
          draw: () => ctx.drawImage(this.mapAssets.vending, px + 1, py - 6),
        });
      } else if (p.kind === 'bikeRack') {
        items.push({
          sortY: py + 12,
          draw: () => ctx.drawImage(this.mapAssets.bikeRack, px - 2, py + 4),
        });
      } else if (p.kind === 'hollyBush') {
        items.push({
          sortY: py + 12,
          draw: () => ctx.drawImage(this.mapAssets.hollyBush, px, py + 2),
        });
      } else if (p.kind === 'sign' && p.label) {
        const signCanvas = this.mapAssets.signs[p.label];
        if (signCanvas) {
          items.push({
            sortY: py + 13,
            draw: () => ctx.drawImage(signCanvas, Math.round(px + 8 - signCanvas.width / 2), py - 4),
          });
        }
      } else if (p.kind === 'xmasTree') {
        items.push({
          sortY: py + 30,
          draw: () => ctx.drawImage(this.mapAssets.xmasTree[fairyFrame], px, py - 10),
        });
      } else if (p.kind === 'giftPile') {
        items.push({
          sortY: py + 13,
          draw: () => ctx.drawImage(this.mapAssets.giftPile, px - 1, py),
        });
      } else if (p.kind === 'candyCane') {
        items.push({
          sortY: py + 14,
          draw: () => ctx.drawImage(this.mapAssets.candyCane, px + 2, py - 6),
        });
      } else if (p.kind === 'reindeer') {
        items.push({
          sortY: py + 14,
          draw: () => ctx.drawImage(this.mapAssets.reindeer[fairyFrame], px - 2, py - 4),
        });
      } else if (p.kind === 'sleigh') {
        items.push({
          sortY: py + 15,
          draw: () => ctx.drawImage(this.mapAssets.sleigh[fairyFrame], px - 1, py - 6),
        });
      } else if (p.kind === 'gingerbread') {
        items.push({
          sortY: py + 31,
          draw: () => ctx.drawImage(this.mapAssets.gingerbread[fairyFrame], px - 1, py - 2),
        });
      }
    }

    // Route Gates (holographic barriers until unlocked!)
    for (const gate of ROUTE_GATES) {
      const unlocked = this.completedIds.has(gate.requires);
      items.push({
        sortY: gate.y * TILE_SIZE + 14,
        draw: () => this.drawGate(ctx, gate, unlocked),
      });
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

    // 5. Floating quest markers (! / ✓)
    for (const s of STATIONS) {
      this.drawStationMarker(ctx, s);
    }

    // 5b. Twinkling ground snow-sparkle glints across snowfields & frozen ponds
    for (const sp of FROST_SPARKLES) {
      const wave = Math.sin(this.elapsed * 3.2 + sp.phase);
      if (wave < 0.55) continue;
      const sx = Math.round(sp.x);
      const sy = Math.round(sp.y);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(sx - 2, sy, 5, 1);
      ctx.fillRect(sx, sy - 2, 1, 5);
      ctx.fillStyle = '#BCE0FA';
      ctx.fillRect(sx, sy, 1, 1);
    }

    // 6. Particles
    this.particles.render(ctx);

    ctx.restore();

    // 6b. Crisp 2-layer parallax screen-space snowfall (with shadow pixels so flakes pop on bright snow!)
    this.drawParallaxSnow(ctx);

    // 7. Floating Virtual Thumbstick rendered crisp in screen space while dragging!
    if (this.joystick) {
      this.drawFloatingJoystick(ctx, this.joystick);
    }
  }

  private drawParallaxSnow(ctx: CanvasRenderingContext2D): void {
    const w = this.viewW;
    const h = this.viewH;
    const camOffX = this.camX;
    ctx.save();
    for (let i = 0; i < this.snowFlakes.length; i++) {
      const f = this.snowFlakes[i];
      const parallax = f.layer === 1 ? 0.35 : 0.14;
      const sway = this.reducedMotion ? 0 : Math.sin(this.elapsed * f.freq + f.phase) * f.drift;
      const rawX = f.x * w + sway - camOffX * parallax;
      const sx = Math.round(((rawX % w) + w) % w);
      const sy = Math.round(f.y * h);

      if (f.layer === 0) {
        // Cool sky-blue shadow pixel underneath so flake reads crisply on bright white snowfields
        ctx.fillStyle = 'rgba(127, 178, 216, 0.72)';
        ctx.fillRect(sx, sy + f.size, f.size, 1);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.fillRect(sx, sy, f.size, f.size);
      } else {
        // Charming 5-pixel '+' crystal snowflake
        ctx.fillStyle = 'rgba(127, 178, 216, 0.65)';
        ctx.fillRect(sx, sy + 2, 2, 2);
        ctx.fillStyle = '#B8DDF7';
        ctx.fillRect(sx - 2, sy, 6, 2);
        ctx.fillRect(sx, sy - 2, 2, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx, sy, 2, 2);
        ctx.fillRect(sx - 1, sy, 4, 1);
        ctx.fillRect(sx, sy - 1, 1, 4);
      }
    }
    ctx.restore();
  }

  private drawChevron(ctx: CanvasRenderingContext2D, cx: number, cy: number, dir: Facing): void {
    const bob = Math.sin(this.elapsed * 6) * 1.6;
    let ox = 0;
    let oy = 0;
    if (dir === 'up') oy = -bob;
    if (dir === 'down') oy = bob;
    if (dir === 'left') ox = -bob;
    if (dir === 'right') ox = bob;

    const x = Math.round(cx + ox);
    const y = Math.round(cy + oy);
    const drawShape = (dx: number, dy: number, color: string) => {
      ctx.fillStyle = color;
      if (dir === 'up') {
        ctx.fillRect(x + dx - 1, y + dy - 3, 2, 2);
        ctx.fillRect(x + dx - 3, y + dy - 1, 6, 2);
        ctx.fillRect(x + dx - 4, y + dy + 1, 2, 2);
        ctx.fillRect(x + dx + 2, y + dy + 1, 2, 2);
      } else if (dir === 'right') {
        ctx.fillRect(x + dx + 1, y + dy - 1, 2, 2);
        ctx.fillRect(x + dx - 1, y + dy - 3, 2, 6);
        ctx.fillRect(x + dx - 3, y + dy - 4, 2, 2);
        ctx.fillRect(x + dx - 3, y + dy + 2, 2, 2);
      } else if (dir === 'left') {
        ctx.fillRect(x + dx - 3, y + dy - 1, 2, 2);
        ctx.fillRect(x + dx - 1, y + dy - 3, 2, 6);
        ctx.fillRect(x + dx + 1, y + dy - 4, 2, 2);
        ctx.fillRect(x + dx + 1, y + dy + 2, 2, 2);
      } else {
        ctx.fillRect(x + dx - 1, y + dy + 1, 2, 2);
        ctx.fillRect(x + dx - 3, y + dy - 1, 6, 2);
      }
    };
    drawShape(0, 1, 'rgba(23, 36, 56, 0.72)');
    drawShape(0, 0, '#FFD166');
  }

  private drawGate(ctx: CanvasRenderingContext2D, gate: RouteGateDef, unlocked: boolean): void {
    const leftX = gate.xStart * TILE_SIZE;
    const rightX = (gate.xEnd + 1) * TILE_SIZE;
    const y = gate.y * TILE_SIZE;

    // Twin festive sapphire security pylons with candy-cane stripes & snow caps flanking the trail
    for (const px of [leftX - 3, rightX - 5]) {
      ctx.fillStyle = '#172438';
      ctx.fillRect(px, y - 4, 8, 18);
      ctx.fillStyle = '#23588C';
      ctx.fillRect(px + 1, y - 3, 6, 16);
      // Festive candy-cane accent band below beacon light
      ctx.fillStyle = '#D6334A';
      ctx.fillRect(px + 1, y + 3, 6, 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(px + 1, y + 5, 6, 2);
      ctx.fillStyle = '#D6334A';
      ctx.fillRect(px + 1, y + 7, 6, 2);
      // Fluffy snow cap on top of pylon
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(px + 1, y - 4, 6, 1);
      ctx.fillStyle = unlocked ? '#56D8B0' : '#FF6B7D';
      ctx.fillRect(px + 2, y - 2, 4, 4);
    }

    if (!unlocked) {
      // Pulsing amber/crimson laser barrier
      const pulse = 0.6 + 0.35 * Math.sin(this.elapsed * 7);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#D6334A';
      ctx.fillRect(leftX + 5, y + 4, rightX - leftX - 10, 4);
      ctx.fillStyle = '#FFD166';
      ctx.fillRect(leftX + 5, y + 5, rightX - leftX - 10, 2);
      ctx.restore();

      // Compact lock tag floating at center
      const midX = (leftX + rightX) / 2;
      ctx.fillStyle = '#172438';
      ctx.fillRect(Math.round(midX - 16), y - 8, 32, 9);
      ctx.fillStyle = '#FFD166';
      ctx.fillRect(Math.round(midX - 15), y - 7, 30, 7);
      ctx.fillStyle = '#172438';
      ctx.font = 'bold 4.8px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(gate.label, midX, y - 3.3);
    }
  }

  private drawStationMarker(ctx: CanvasRenderingContext2D, s: StationDef): void {
    const cleared = this.completedIds.has(s.id);
    const unlocked = this.isStationUnlocked(s.id);
    const cx = s.npcTile.x * TILE_SIZE + 8;
    const bob = Math.round(Math.sin(this.elapsed * 4.5 + s.tileX) * 2);

    if (cleared) {
      const m = this.sprites.questDone;
      ctx.drawImage(m, Math.round(cx - m.width / 2), Math.round(s.npcTile.y * TILE_SIZE - 20 + bob * 0.5));
    } else if (unlocked) {
      const frame = Math.floor(this.elapsed * 3) % this.sprites.questAlert.length;
      const m = this.sprites.questAlert[frame];
      ctx.drawImage(m, Math.round(cx - m.width / 2), Math.round(s.npcTile.y * TILE_SIZE - 24 + bob));
    }

    if (this.nearbyStationId === s.id) {
      const label = MISSION_MAP[s.id].shortName;
      ctx.font = 'bold 5.5px "Space Grotesk", sans-serif';
      const w = ctx.measureText(label).width + 6;
      const lx = Math.round(cx - w / 2);
      const ly = Math.round(s.drawY - 8);
      ctx.fillStyle = '#172438';
      ctx.fillRect(lx, ly, Math.round(w), 9);
      ctx.fillStyle = cleared ? '#56D8B0' : '#FFD166';
      ctx.fillRect(lx + 1, ly + 1, Math.round(w) - 2, 7);
      ctx.fillStyle = '#172438';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, ly + 4.8);
    }
  }

  private drawFloatingJoystick(ctx: CanvasRenderingContext2D, joy: FloatingJoystick): void {
    ctx.save();
    // Frosted ice outer ring
    ctx.fillStyle = 'rgba(246, 250, 255, 0.3)';
    ctx.strokeStyle = 'rgba(23, 36, 56, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(joy.originX, joy.originY, JOYSTICK_MAX_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner ice guide ring
    ctx.strokeStyle = 'rgba(133, 196, 232, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(joy.originX, joy.originY, JOYSTICK_MAX_RADIUS - 10, 0, Math.PI * 2);
    ctx.stroke();

    // Cozy golden lantern thumb knob
    ctx.fillStyle = '#FFD166';
    ctx.strokeStyle = '#172438';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(joy.currX, joy.currY, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
