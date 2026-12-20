/**
 * Zero-dependency Web Audio API chiptune SFX + gentle upbeat Pokémon-town loop.
 * Single masterGain cleanly mutes/unmutes both SFX and background music together.
 */

// 32-step sunny C-major / F-major / G-major pentatonic town loop (~112 BPM, 0.268s per step)
const BGM_STEP_SEC = 0.268;
const BGM_MELODY: number[] = [
  523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 523.25,
  440.0, 0, 523.25, 659.25, 587.33, 0, 0, 523.25,
  587.33, 0, 659.25, 783.99, 880.0, 0, 783.99, 659.25,
  587.33, 523.25, 440.0, 523.25, 523.25, 0, 0, 0,
];
const BGM_BASS: number[] = [
  130.81, 0, 196.0, 0, 130.81, 0, 196.0, 0,
  174.61, 0, 220.0, 0, 174.61, 0, 220.0, 0,
  196.0, 0, 246.94, 0, 196.0, 0, 246.94, 0,
  130.81, 0, 196.0, 0, 130.81, 0, 0, 0,
];
const BGM_CHIME: number[] = [
  1046.5, 0, 0, 0, 0, 0, 0, 0,
  880.0, 0, 0, 0, 0, 0, 0, 0,
  783.99, 0, 0, 0, 0, 0, 0, 0,
  1046.5, 0, 0, 0, 0, 0, 0, 0,
];

class SfxEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private bgmWanted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private nextNoteTime = 0;
  private visibilityBound = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.03);
      } catch {
        // ignore if context closed
      }
    }
    if (muted) {
      this.stopScheduler();
    } else if (this.bgmWanted) {
      this.startScheduler();
    }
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
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 1;
        this.masterGain.connect(this.ctx.destination);
      } catch {
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.visibilityBound && typeof document !== 'undefined') {
      this.visibilityBound = true;
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stopScheduler();
        } else if (this.bgmWanted && !this.muted) {
          this.startScheduler();
        }
      });
    }
    if (this.bgmWanted && !this.muted) {
      this.startScheduler();
    }
  }

  startBgm(): void {
    this.bgmWanted = true;
    this.unlock();
    if (!this.muted) {
      this.startScheduler();
    }
  }

  stopBgm(): void {
    this.bgmWanted = false;
    this.stopScheduler();
  }

  private startScheduler(): void {
    if (this.bgmTimer !== null || !this.ctx || !this.masterGain) return;
    this.nextNoteTime = this.ctx.currentTime + 0.06;
    this.bgmTimer = window.setInterval(() => this.pumpBgm(), 120);
  }

  private stopScheduler(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private pumpBgm(): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    // Prevent oscillator burst if resuming a backgrounded mobile tab after several seconds
    if (this.nextNoteTime < this.ctx.currentTime - 0.1) {
      this.nextNoteTime = this.ctx.currentTime + 0.05;
    }
    const lookAhead = 0.25;
    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      const idx = this.bgmStep % BGM_MELODY.length;
      const t = this.nextNoteTime;

      const mFreq = BGM_MELODY[idx];
      if (mFreq > 0) this.scheduleNote(mFreq, t, BGM_STEP_SEC * 0.85, 'triangle', 0.028);

      const bFreq = BGM_BASS[idx];
      if (bFreq > 0) this.scheduleNote(bFreq, t, BGM_STEP_SEC * 0.9, 'sine', 0.032);

      const cFreq = BGM_CHIME[idx];
      if (cFreq > 0) this.scheduleNote(cFreq, t, BGM_STEP_SEC * 1.4, 'sine', 0.014);

      this.nextNoteTime += BGM_STEP_SEC;
      this.bgmStep = (this.bgmStep + 1) % BGM_MELODY.length;
    }
  }

  private scheduleNote(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    volume: number,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.055,
    delay = 0,
  ): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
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
    gain.connect(this.masterGain);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playStep(): void {
    this.tone(175, 130, 0.04, 'triangle', 0.032);
  }

  playInteract(): void {
    this.tone(520, 660, 0.07, 'square', 0.042);
  }

  playScan(): void {
    this.tone(320, 920, 0.22, 'sawtooth', 0.038);
    this.tone(640, 1180, 0.16, 'triangle', 0.032, 0.09);
  }

  playAlert(): void {
    this.tone(540, 520, 0.08, 'square', 0.042);
    this.tone(420, 400, 0.12, 'square', 0.042, 0.09);
  }

  playWrong(): void {
    this.tone(240, 140, 0.14, 'sawtooth', 0.052);
    this.tone(180, 95, 0.2, 'sawtooth', 0.052, 0.12);
  }

  playSuccess(): void {
    this.tone(523.25, 523.25, 0.09, 'square', 0.048, 0);
    this.tone(659.25, 659.25, 0.09, 'square', 0.048, 0.08);
    this.tone(783.99, 783.99, 0.16, 'square', 0.052, 0.16);
  }

  playCombo(streak: number): void {
    const pitchBoost = Math.pow(1.06, Math.min(6, Math.max(0, streak - 2)));
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n * pitchBoost, n * pitchBoost, i === 3 ? 0.22 : 0.08, 'square', 0.052, i * 0.065);
    });
  }

  playFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52];
    const durs = [0.08, 0.08, 0.09, 0.13, 0.09, 0.28];
    notes.forEach((n, i) => {
      this.tone(n, n, durs[i], 'square', 0.052, times[i]);
    });
  }

  playStamp(): void {
    this.tone(160, 55, 0.14, 'square', 0.075);
    this.tone(320, 120, 0.08, 'triangle', 0.055, 0.02);
  }

  playTick(urgent = false): void {
    this.tone(urgent ? 880 : 620, urgent ? 740 : 540, 0.045, 'square', 0.026);
  }
}

export const sfx = new SfxEngine();
