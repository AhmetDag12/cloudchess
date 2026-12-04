export type SoundEvent =
  | 'move'
  | 'capture'
  | 'check'
  | 'castle'
  | 'promote'
  | 'premove'
  | 'lowTime'
  | 'gameEnd';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;

  constructor() {
    this.muted =
      typeof localStorage !== 'undefined' && localStorage.getItem('chess_muted') === '1';
  }

  isMuted() {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    localStorage.setItem('chess_muted', this.muted ? '1' : '0');
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  play(event: SoundEvent) {
    switch (event) {
      case 'move':
        this.tone(180, 0.065, 'triangle', 0.28, 0, 95);
        break;
      case 'capture':
        this.tone(260, 0.055, 'sawtooth', 0.22, 0, 80);
        this.tone(140, 0.07, 'triangle', 0.25, 0.025, 65);
        break;
      case 'castle':
        this.tone(185, 0.055, 'triangle', 0.24, 0, 100);
        this.tone(215, 0.06, 'triangle', 0.24, 0.08, 110);
        break;
      case 'check':
        this.tone(620, 0.14, 'sine', 0.22, 0, 480);
        this.tone(930, 0.11, 'triangle', 0.14, 0.02, 740);
        break;
      case 'promote':
        this.tone(440, 0.09, 'sine', 0.2, 0);
        this.tone(660, 0.14, 'sine', 0.22, 0.07);
        break;
      case 'premove':
        this.tone(520, 0.035, 'sine', 0.12, 0, 380);
        break;
      case 'lowTime':
        this.tone(880, 0.09, 'square', 0.12, 0);
        break;
      case 'gameEnd':
        this.tone(330, 0.16, 'triangle', 0.2, 0);
        this.tone(262, 0.28, 'triangle', 0.22, 0.14);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
