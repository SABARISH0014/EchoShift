import { FxEventKind } from './types';

class SynthAudioEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private ambientEnabled = false;
  private ambientGain: GainNode | null = null;
  private ambientOscs: OscillatorNode[] = [];
  private ambientPulseTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public configure(sfxEnabled: boolean, ambientEnabled: boolean): void {
    this.sfxEnabled = sfxEnabled;
    if (ambientEnabled !== this.ambientEnabled) {
      this.ambientEnabled = ambientEnabled;
      if (ambientEnabled) {
        this.startAmbient();
      } else {
        this.stopAmbient();
      }
    }
  }

  public unlockFromGesture(): void {
    const ctx = this.ensureContext();
    if (ctx && this.ambientEnabled && this.ambientOscs.length === 0) {
      this.startAmbient();
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    endFreq?: number,
    delay = 0
  ): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playFx(kind: FxEventKind): void {
    if (!this.sfxEnabled) return;
    switch (kind) {
      case 'move':
        this.playTone(320, 0.065, 'triangle', 0.055, 460);
        break;
      case 'blocked':
        this.playTone(135, 0.09, 'sawtooth', 0.05, 85);
        break;
      case 'plate':
        this.playTone(523.25, 0.11, 'sine', 0.08, 659.25);
        this.playTone(783.99, 0.14, 'triangle', 0.06, 880, 0.045);
        break;
      case 'door_open':
        this.playTone(260, 0.18, 'triangle', 0.065, 580);
        break;
      case 'door_close':
        this.playTone(440, 0.14, 'triangle', 0.045, 210);
        break;
      case 'portal':
        this.playTone(380, 0.22, 'sine', 0.08, 1120);
        this.playTone(760, 0.2, 'triangle', 0.05, 420, 0.04);
        break;
      case 'energy':
        this.playTone(660, 0.1, 'sine', 0.08, 880);
        this.playTone(990, 0.16, 'sine', 0.075, 1320, 0.07);
        break;
      case 'boost':
        this.playTone(420, 0.14, 'sawtooth', 0.045, 920);
        break;
      case 'phase_break':
        this.playTone(540, 0.12, 'square', 0.035, 190);
        break;
      case 'laser_block':
        this.playTone(820, 0.12, 'sine', 0.065, 1240);
        this.playTone(410, 0.14, 'triangle', 0.05, 620, 0.03);
        break;
      case 'jammer':
        this.playTone(720, 0.28, 'sawtooth', 0.055, 140);
        this.playTone(360, 0.25, 'sine', 0.06, 180, 0.05);
        break;
      case 'boss_telegraph':
        this.playTone(190, 0.11, 'square', 0.03, 210);
        break;
      case 'boss_fire':
        this.playTone(165, 0.26, 'sawtooth', 0.07, 58);
        this.playTone(92, 0.28, 'triangle', 0.065, 45, 0.03);
        break;
      case 'boss_hit':
        this.playTone(340, 0.14, 'sawtooth', 0.085, 880);
        this.playTone(140, 0.24, 'square', 0.075, 60, 0.06);
        this.playTone(780, 0.22, 'triangle', 0.07, 1180, 0.1);
        break;
      case 'boss_defeat': {
        const notes = [220, 330, 440, 660, 880, 1174.66];
        notes.forEach((n, idx) => {
          this.playTone(n, 0.3, 'sawtooth', 0.07, n * 1.04, idx * 0.07);
        });
        this.playTone(110, 0.55, 'triangle', 0.09, 42, 0.05);
        break;
      }
      case 'echo_shift':
        this.playTone(220, 0.34, 'sine', 0.09, 660);
        this.playTone(440, 0.3, 'triangle', 0.07, 880, 0.05);
        this.playTone(880, 0.26, 'sine', 0.055, 1320, 0.11);
        break;
      case 'undo':
        this.playTone(520, 0.12, 'sine', 0.06, 260);
        break;
      case 'victory': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, idx) => {
          this.playTone(n, 0.24, 'triangle', 0.085, n * 1.01, idx * 0.09);
        });
        break;
      }
      case 'gameover':
        this.playTone(260, 0.22, 'sawtooth', 0.07, 130);
        this.playTone(170, 0.3, 'sawtooth', 0.06, 82, 0.12);
        break;
    }
  }

  public playUiClick(): void {
    this.playTone(620, 0.045, 'sine', 0.04, 780);
  }

  private startAmbient(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.ambientOscs.length > 0) return;

    const master = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, ctx.currentTime);

    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.028, ctx.currentTime + 1.2);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(65.41, ctx.currentTime);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(98.0, ctx.currentTime);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(196.0, ctx.currentTime);

    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.22, ctx.currentTime);

    osc1.connect(filter);
    osc2.connect(filter);
    osc3.connect(g3);
    g3.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    osc1.start();
    osc2.start();
    osc3.start();

    this.ambientGain = master;
    this.ambientOscs = [osc1, osc2, osc3];

    let step = 0;
    const chordRoots = [65.41, 73.42, 82.41, 61.74];
    this.ambientPulseTimer = window.setInterval(() => {
      if (!this.ctx || !this.ambientGain || !this.ambientEnabled) return;
      const now = this.ctx.currentTime;
      step = (step + 1) % chordRoots.length;
      const root = chordRoots[step];
      this.ambientOscs[0]?.frequency.setTargetAtTime(root, now, 0.8);
      this.ambientOscs[1]?.frequency.setTargetAtTime(root * 1.5, now, 0.8);
      filter.frequency.setTargetAtTime(step % 2 === 0 ? 420 : 280, now, 0.9);
    }, 3600);
  }

  private stopAmbient(): void {
    if (this.ambientPulseTimer !== null) {
      window.clearInterval(this.ambientPulseTimer);
      this.ambientPulseTimer = null;
    }
    if (this.ambientGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setTargetAtTime(0.0001, now, 0.15);
    }
    const toStop = this.ambientOscs;
    this.ambientOscs = [];
    this.ambientGain = null;
    window.setTimeout(() => {
      toStop.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore
        }
      });
    }, 280);
  }
}

export const audioEngine = new SynthAudioEngine();
