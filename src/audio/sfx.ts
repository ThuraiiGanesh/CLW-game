/**
 * Lightweight zero-dependency Web Audio API chiptune SFX synthesizer.
 */
class SfxEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.06,
    delay = 0,
  ): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playStep(): void {
    this.tone(175, 130, 0.04, 'triangle', 0.035);
  }

  playInteract(): void {
    this.tone(520, 660, 0.07, 'square', 0.045);
  }

  playScan(): void {
    this.tone(320, 920, 0.22, 'sawtooth', 0.04);
    this.tone(640, 1180, 0.16, 'triangle', 0.035, 0.09);
  }

  playAlert(): void {
    this.tone(540, 520, 0.08, 'square', 0.045);
    this.tone(420, 400, 0.12, 'square', 0.045, 0.09);
  }

  playWrong(): void {
    this.tone(240, 140, 0.14, 'sawtooth', 0.055);
    this.tone(180, 95, 0.2, 'sawtooth', 0.055, 0.12);
  }

  playSuccess(): void {
    this.tone(523.25, 523.25, 0.09, 'square', 0.05, 0);
    this.tone(659.25, 659.25, 0.09, 'square', 0.05, 0.08);
    this.tone(783.99, 783.99, 0.16, 'square', 0.055, 0.16);
  }

  playFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52];
    const durs = [0.08, 0.08, 0.09, 0.13, 0.09, 0.28];
    notes.forEach((n, i) => {
      this.tone(n, n, durs[i], 'square', 0.055, times[i]);
    });
  }

  playStamp(): void {
    this.tone(160, 55, 0.14, 'square', 0.08);
    this.tone(320, 120, 0.08, 'triangle', 0.06, 0.02);
  }

  playTick(urgent = false): void {
    this.tone(urgent ? 880 : 620, urgent ? 740 : 540, 0.045, 'square', 0.028);
  }
}

export const sfx = new SfxEngine();
