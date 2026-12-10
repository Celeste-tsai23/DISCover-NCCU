// Lightweight Web Audio API sound synthesizer for Battle Mode feedback
// Zero external audio assets needed; respects mute toggle cleanly.

class BattleSoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // ignore audio errors
    }
  }

  playDeploy() {
    this.playTone(440, 0.09, 'triangle', 0.09, 0);
    this.playTone(587, 0.12, 'triangle', 0.08, 0.06);
  }

  playHit() {
    this.playTone(180, 0.06, 'square', 0.035, 0);
  }

  playBuff() {
    this.playTone(660, 0.1, 'sine', 0.05, 0);
    this.playTone(880, 0.14, 'sine', 0.05, 0.07);
  }

  playDrawTick() {
    this.playTone(520 + Math.random() * 180, 0.05, 'triangle', 0.05, 0);
  }

  playVictory() {
    this.playTone(523.25, 0.14, 'triangle', 0.09, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.09, 0.12);
    this.playTone(783.99, 0.16, 'triangle', 0.09, 0.24);
    this.playTone(1046.5, 0.34, 'triangle', 0.1, 0.38);
  }
}

export const battleSound = new BattleSoundEngine();
