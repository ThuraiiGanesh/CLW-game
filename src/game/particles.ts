interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
}

interface Shockwave {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

const POOL_SIZE = 160;
const CONFETTI_COLORS = ['#FFD166', '#1F9D68', '#3C85DE', '#E85D52', '#1CC6E3', '#FFFFFF'];

/**
 * Object-pooled particle + shockwave renderer for zero GC churn in 60fps loop.
 */
export class ParticlePool {
  private particles: Particle[];
  private waves: Shockwave[] = [];
  private texts: FloatingText[] = [];

  constructor() {
    this.particles = Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 2,
      life: 0,
      maxLife: 1,
      color: '#FFFFFF',
      gravity: 0,
    }));
  }

  private acquire(): Particle | null {
    for (let i = 0; i < this.particles.length; i++) {
      if (!this.particles[i].active) return this.particles[i];
    }
    return null;
  }

  spawnDust(x: number, y: number): void {
    const p = this.acquire();
    if (!p) return;
    p.active = true;
    p.x = x + (Math.random() - 0.5) * 4;
    p.y = y;
    p.vx = (Math.random() - 0.5) * 10;
    p.vy = -8 - Math.random() * 8;
    p.size = 2;
    p.life = 0;
    p.maxLife = 0.28;
    p.color = '#F2F8FF';
    p.gravity = 0;
  }

  spawnSnowflake(x: number, y: number): void {
    const p = this.acquire();
    if (!p) return;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = -6 + Math.random() * 14;
    p.vy = 13 + Math.random() * 12;
    p.size = Math.random() > 0.65 ? 2 : 1.5;
    p.life = 0;
    p.maxLife = 3.2 + Math.random() * 1.8;
    p.color = Math.random() > 0.35 ? '#FFFFFF' : '#CBE4F7';
    p.gravity = 0;
  }

  spawnConfetti(x: number, y: number, count = 28): void {
    for (let i = 0; i < count; i++) {
      const p = this.acquire();
      if (!p) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 28 + Math.random() * 58;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 35;
      p.size = Math.random() > 0.4 ? 3 : 2;
      p.life = 0;
      p.maxLife = 0.75 + Math.random() * 0.5;
      p.color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      p.gravity = 110;
    }
  }

  spawnShockwave(x: number, y: number, color = '#56D89B', maxRadius = 64): void {
    this.waves.push({
      active: true,
      x,
      y,
      radius: 4,
      maxRadius,
      life: 0,
      maxLife: 0.7,
      color,
    });
  }

  spawnFloatingText(x: number, y: number, text: string, color = '#FFD166'): void {
    this.texts.push({
      x,
      y,
      vy: -22,
      text,
      color,
      life: 0,
      maxLife: 1.4,
    });
  }

  update(dt: number): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.life += dt;
      if (w.life >= w.maxLife) {
        this.waves.splice(i, 1);
        continue;
      }
      w.radius = 4 + (w.life / w.maxLife) * w.maxRadius;
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const ft = this.texts[i];
      ft.life += dt;
      if (ft.life >= ft.maxLife) {
        this.texts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= 0.96;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    for (const w of this.waves) {
      const alpha = Math.max(0, 1 - w.life / w.maxLife);
      ctx.save();
      ctx.strokeStyle = w.color;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(Math.round(w.x), Math.round(w.y), Math.round(w.radius), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      ctx.restore();
    }

    for (const ft of this.texts) {
      const alpha = Math.max(0, 1 - Math.pow(ft.life / ft.maxLife, 1.8));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 6.5px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#172438';
      ctx.strokeText(ft.text, Math.round(ft.x), Math.round(ft.y));
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      ctx.restore();
    }
  }
}
