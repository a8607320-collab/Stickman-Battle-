// Procedural Web Audio API sound effects + retro chiptune music loop

class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private musicVolume = 0.35;
  private sfxVolume = 0.7;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;
  private isPlayingMusic = false;

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtor) return null;
      this.ctx = new AudioCtor();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setVolumes(music: number, sfx: number) {
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    if (this.musicVolume <= 0.01) {
      this.stopMusic();
    } else if (this.isPlayingMusic && !this.musicTimer) {
      this.startMusicLoop();
    }
  }

  unlock() {
    this.ensureCtx();
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volumeMul = 1,
    delay = 0
  ) {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    const peak = 0.16 * this.sfxVolume * volumeMul;
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.tone(520, 740, 0.06, 'square', 0.55);
  }

  playConfirm() {
    this.tone(440, 440, 0.07, 'square', 0.55);
    this.tone(660, 660, 0.11, 'square', 0.6, 0.06);
  }

  playJump(isDouble = false) {
    if (isDouble) {
      this.tone(320, 690, 0.13, 'square', 0.55);
    } else {
      this.tone(210, 460, 0.11, 'square', 0.5);
    }
  }

  playShoot(weapon: string) {
    if (weapon === 'shotgun') {
      this.tone(180, 45, 0.14, 'sawtooth', 0.85);
      this.tone(320, 70, 0.08, 'square', 0.5);
    } else if (weapon === 'blaster') {
      this.tone(920, 260, 0.12, 'sawtooth', 0.65);
    } else if (weapon === 'sword') {
      this.tone(480, 140, 0.09, 'triangle', 0.7);
    } else {
      this.tone(660, 180, 0.08, 'square', 0.55);
    }
  }

  playHit() {
    this.tone(190, 60, 0.09, 'sawtooth', 0.75);
  }

  playKO() {
    this.tone(300, 65, 0.25, 'sawtooth', 0.9);
    this.tone(520, 120, 0.18, 'square', 0.65, 0.05);
  }

  playSpecial() {
    this.tone(360, 980, 0.22, 'sawtooth', 0.75);
    this.tone(720, 1240, 0.18, 'square', 0.5, 0.08);
  }

  playPickup() {
    this.tone(523, 523, 0.06, 'square', 0.55);
    this.tone(659, 659, 0.06, 'square', 0.55, 0.05);
    this.tone(784, 988, 0.12, 'square', 0.6, 0.1);
  }

  playVictory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => {
      this.tone(n, n, 0.16, 'square', 0.65, i * 0.1);
    });
  }

  playDefeat() {
    const notes = [392, 330, 262, 196];
    notes.forEach((n, i) => {
      this.tone(n, n * 0.95, 0.18, 'sawtooth', 0.5, i * 0.12);
    });
  }

  playBounce() {
    this.tone(240, 820, 0.18, 'triangle', 0.75);
  }

  startMusic() {
    this.isPlayingMusic = true;
    if (this.musicVolume <= 0.01) return;
    if (!this.musicTimer) this.startMusicLoop();
  }

  private startMusicLoop() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    // Upbeat retro arcade melody loop (C minor pentatonic / action vibe)
    const melody = [262, 0, 311, 349, 392, 0, 349, 311, 262, 0, 233, 262, 311, 0, 233, 196];
    const bass = [131, 131, 131, 131, 155, 155, 155, 155, 175, 175, 175, 175, 117, 117, 98, 98];

    this.musicTimer = setInterval(() => {
      if (!this.isPlayingMusic || this.musicVolume <= 0.01) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;

      const idx = this.musicStep % melody.length;
      const m = melody[idx];
      const b = bass[idx];
      const now = ctx.currentTime;

      if (m > 0) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(m, now);
        g.gain.setValueAtTime(0.032 * this.musicVolume, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
      }

      if (b > 0) {
        const oscB = ctx.createOscillator();
        const gB = ctx.createGain();
        oscB.type = 'triangle';
        oscB.frequency.setValueAtTime(b, now);
        gB.gain.setValueAtTime(0.045 * this.musicVolume, now);
        gB.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        oscB.connect(gB);
        gB.connect(ctx.destination);
        oscB.start(now);
        oscB.stop(now + 0.18);
      }

      this.musicStep++;
    }, 185);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const arcadeAudio = new ArcadeAudio();
