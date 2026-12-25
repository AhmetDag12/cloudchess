import { uiText } from '../i18n/language.ts';
/**
 * CloudChess Ses Motoru — tamamen Web Audio ile sentezlenir (lisans derdi yok, 0 KB indirme).
 *
 * Her taş sesi katmanlıdır:
 *   1) "Darbe"   : çok kısa, bant geçiren filtreli beyaz gürültü (taşın tahtaya değdiği an)
 *   2) "Gövde"   : hızla pesleşen düşük sinüs (ahşap tahtanın tok rezonansı)
 *   3) "Tını"    : yüksek Q'lu rezonans filtresi (ahşabın kısa çınlaması)
 * Her çalışta küçük rastgele sapmalar eklenir; böylece hiçbir hamle birebir aynı duyulmaz.
 */
export type SoundEvent =
  | 'move'
  | 'capture'
  | 'check'
  | 'castle'
  | 'promote'
  | 'premove'
  | 'lowTime'
  | 'gameStart'
  | 'gameEnd'
  | 'victory'
  | 'defeat'
  | 'draw'
  | 'notify'
  | 'correct'
  | 'wrong'
  | 'solved'
  | 'tick'
  | 'select';

export type SoundTheme = 'wood' | 'crisp' | 'soft';

export const SOUND_THEMES: Array<{ id: SoundTheme; label: string; desc: string }> = [
  { id: 'wood', get label() { return uiText("Klasik Ahşap", "Classic wood"); }, get desc() { return uiText("Tok, sıcak ahşap tahta", "Warm wooden board"); } },
  { id: 'crisp', get label() { return uiText("Turnuva", "Tournament"); }, get desc() { return uiText("Net, kuru vinil tahta tıkı", "Crisp vinyl board"); } },
  { id: 'soft', get label() { return uiText("Sakin", "Quiet"); }, get desc() { return uiText("Keçe tabanlı, yumuşak", "Soft felt pieces"); } },
];

interface ThemeProfile {
  /** Darbe gürültüsünün merkez frekansı (Hz) */
  clickFreq: number;
  clickQ: number;
  clickGain: number;
  clickDecay: number;
  /** Gövde rezonansı */
  bodyFreq: number;
  bodyGain: number;
  bodyDecay: number;
  /** Ahşap tınısı */
  ringFreq: number;
  ringQ: number;
  ringGain: number;
  /** Genel alçak geçiren filtre */
  lowpass: number;
}

const PROFILES: Record<SoundTheme, ThemeProfile> = {
  wood: {
    clickFreq: 2200,
    clickQ: 0.9,
    clickGain: 0.55,
    clickDecay: 0.03,
    bodyFreq: 170,
    bodyGain: 0.5,
    bodyDecay: 0.09,
    ringFreq: 820,
    ringQ: 14,
    ringGain: 0.32,
    lowpass: 6000,
  },
  crisp: {
    clickFreq: 3600,
    clickQ: 1.4,
    clickGain: 0.6,
    clickDecay: 0.02,
    bodyFreq: 260,
    bodyGain: 0.32,
    bodyDecay: 0.05,
    ringFreq: 1500,
    ringQ: 18,
    ringGain: 0.22,
    lowpass: 9000,
  },
  soft: {
    clickFreq: 1100,
    clickQ: 0.7,
    clickGain: 0.28,
    clickDecay: 0.035,
    bodyFreq: 140,
    bodyGain: 0.42,
    bodyDecay: 0.1,
    ringFreq: 520,
    ringQ: 8,
    ringGain: 0.14,
    lowpass: 2400,
  },
};

const LS_MUTED = 'chess_muted';
const LS_THEME = 'chess_sound_theme';
const LS_VOLUME = 'chess_sound_volume';

function lsGet(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}
function lsSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // gizli sekme vb.
  }
}

const jitter = (v: number, amount = 0.06) => v * (1 + (Math.random() * 2 - 1) * amount);

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private muted: boolean;
  private theme: SoundTheme;
  private volume: number;
  private lastPlayAt: Record<string, number> = {};

  constructor() {
    this.muted = lsGet(LS_MUTED) === '1';
    const t = lsGet(LS_THEME) as SoundTheme | null;
    this.theme = t && t in PROFILES ? t : 'wood';
    const v = Number(lsGet(LS_VOLUME));
    this.volume = Number.isFinite(v) && lsGet(LS_VOLUME) !== null ? Math.max(0, Math.min(1, v)) : 0.8;

    // Mobil tarayıcılar sesi ancak bir kullanıcı etkileşiminden sonra açar:
    // ilk dokunuşta bağlamı hazırla ki ilk hamle sesi gecikmesin.
    if (typeof window !== 'undefined') {
      const unlock = () => {
        if (!this.muted) this.ensureContext();
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock);
    }
  }

  reload() {
    this.muted = lsGet(LS_MUTED) === '1';
    const t = lsGet(LS_THEME) as SoundTheme | null;
    this.theme = t && t in PROFILES ? t : 'wood';
    const v = Number(lsGet(LS_VOLUME));
    this.volume = Number.isFinite(v) && lsGet(LS_VOLUME) !== null ? Math.max(0, Math.min(1, v)) : 0.8;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.01);
    }
  }

  isMuted() {
    return this.muted;
  }
  setMuted(value: boolean) {
    this.muted = value;
    lsSet(LS_MUTED, value ? '1' : '0');
  }
  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }
  getTheme(): SoundTheme {
    return this.theme;
  }
  setTheme(theme: SoundTheme) {
    this.theme = theme;
    lsSet(LS_THEME, theme);
  }
  getVolume(): number {
    return this.volume;
  }
  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    lsSet(LS_VOLUME, String(this.volume));
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC({ latencyHint: 'interactive' });
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.002;
      comp.release.value = 0.12;
      const master = ctx.createGain();
      master.gain.value = this.volume;
      master.connect(comp);
      comp.connect(ctx.destination);

      // 1 sn'lik beyaz gürültü bir kez üretilir ve tekrar kullanılır
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      this.ctx = ctx;
      this.master = master;
      this.noise = buf;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  // ---------- Yapı taşları ----------

  /** Filtrelenmiş gürültü patlaması */
  private burst(
    at: number,
    opts: { freq: number; q: number; gain: number; decay: number; type?: BiquadFilterType }
  ) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = opts.type ?? 'bandpass';
    filter.frequency.value = opts.freq;
    filter.Q.value = opts.q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(opts.gain, at + 0.0015);
    g.gain.exponentialRampToValueAtTime(0.0001, at + opts.decay);
    src.connect(filter).connect(g).connect(this.master!);
    src.start(at, Math.random() * 0.5, opts.decay + 0.05);
  }

  /** Zarflı osilatör */
  private osc(
    at: number,
    opts: {
      freq: number;
      endFreq?: number;
      type?: OscillatorType;
      gain: number;
      attack?: number;
      decay: number;
      lowpass?: number;
    }
  ) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = opts.type ?? 'sine';
    o.frequency.setValueAtTime(opts.freq, at);
    if (opts.endFreq) o.frequency.exponentialRampToValueAtTime(opts.endFreq, at + opts.decay);
    const g = ctx.createGain();
    const attack = opts.attack ?? 0.004;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(opts.gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + opts.decay);
    let node: AudioNode = o.connect(g);
    if (opts.lowpass) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = opts.lowpass;
      node = node.connect(lp);
    }
    node.connect(this.master!);
    o.start(at);
    o.stop(at + attack + opts.decay + 0.05);
  }

  /** Çan / zil benzeri tını (uyumsuz kısmi frekanslar) */
  private bell(at: number, freq: number, gain: number, decay = 0.6) {
    const partials: Array<[number, number]> = [
      [1, 1],
      [2.01, 0.42],
      [3.02, 0.2],
      [4.18, 0.09],
    ];
    for (const [ratio, amp] of partials) {
      this.osc(at, {
        freq: freq * ratio,
        gain: gain * amp,
        attack: 0.003,
        decay: decay / (1 + (ratio - 1) * 0.6),
      });
    }
  }

  /** Taşın tahtaya konma sesi */
  private thud(at: number, strength = 1, pitch = 1) {
    const p = PROFILES[this.theme];
    const s = strength;
    this.burst(at, {
      freq: jitter(p.clickFreq * pitch, 0.08),
      q: p.clickQ,
      gain: p.clickGain * s,
      decay: p.clickDecay,
    });
    this.osc(at, {
      freq: jitter(p.bodyFreq * pitch, 0.05),
      endFreq: p.bodyFreq * pitch * 0.55,
      gain: p.bodyGain * s,
      attack: 0.002,
      decay: p.bodyDecay,
      lowpass: p.lowpass,
    });
    this.burst(at + 0.001, {
      freq: jitter(p.ringFreq * pitch, 0.04),
      q: p.ringQ,
      gain: p.ringGain * s,
      decay: p.bodyDecay * 1.4,
    });
  }

  private throttle(key: string, ms: number): boolean {
    const now = performance.now();
    if (now - (this.lastPlayAt[key] ?? 0) < ms) return false;
    this.lastPlayAt[key] = now;
    return true;
  }

  /** Mobilde kısa dokunsal geri bildirim (sessizdeyken ve hareket azaltma tercihinde kapalı). */
  private haptic(event: SoundEvent) {
    if (this.isMuted() || typeof navigator === 'undefined' || !navigator.vibrate) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const pattern: Partial<Record<SoundEvent, number | number[]>> = {
      move: 8,
      capture: 14,
      castle: 10,
      promote: [12, 30, 12],
      check: [18, 40, 18],
      victory: [20, 50, 20, 50, 40],
      defeat: [40, 60, 40],
      wrong: 25,
    };
    const p = pattern[event];
    if (p) navigator.vibrate(p);
  }

  play(event: SoundEvent) {
    this.haptic(event);
    const ctx = this.ensureContext();
    if (!ctx || !this.master || !this.noise) return;
    // Aynı olay çok sık tetiklenirse (ör. yeniden bağlanma) sesleri üst üste bindirme
    if (!this.throttle(event, event === 'tick' || event === 'select' ? 30 : 60)) return;

    const t = ctx.currentTime + 0.005;
    const soft = this.theme === 'soft';

    switch (event) {
      case 'move':
        this.thud(t, 1);
        break;

      case 'capture':
        // Önce taşların birbirine çarpması (kuru tık), ardından tok ve daha güçlü konma
        this.burst(t, { freq: jitter(4200), q: 2.5, gain: soft ? 0.18 : 0.42, decay: 0.018 });
        this.thud(t + 0.012, 1.35, 0.9);
        this.burst(t + 0.03, { freq: jitter(1600), q: 6, gain: soft ? 0.06 : 0.14, decay: 0.06 });
        break;

      case 'castle':
        // Şah ve kale: iki ayrı konma
        this.thud(t, 0.95, 1.04);
        this.thud(t + 0.11, 1.05, 0.94);
        break;

      case 'check':
        this.thud(t, 1.15);
        this.bell(t + 0.015, soft ? 660 : 880, soft ? 0.06 : 0.11, 0.45);
        break;

      case 'promote':
        this.thud(t, 1.1);
        [523.25, 659.25, 783.99].forEach((f, i) => this.bell(t + 0.06 + i * 0.07, f, 0.07, 0.5));
        break;

      case 'premove':
        this.burst(t, { freq: 3000, q: 3, gain: 0.12, decay: 0.015 });
        break;

      case 'select':
        this.burst(t, { freq: 2600, q: 2, gain: 0.08, decay: 0.012 });
        break;

      case 'tick':
        this.burst(t, { freq: 3800, q: 5, gain: 0.2, decay: 0.02 });
        this.osc(t, { freq: 1900, gain: 0.05, decay: 0.03 });
        break;

      case 'lowTime':
        // Saat tik-tak ikilisi
        this.burst(t, { freq: 4200, q: 6, gain: 0.32, decay: 0.022 });
        this.burst(t + 0.16, { freq: 3300, q: 6, gain: 0.26, decay: 0.022 });
        this.osc(t, { freq: 1046.5, gain: 0.06, decay: 0.08 });
        break;

      case 'gameStart':
        this.bell(t, 587.33, 0.08, 0.5);
        this.bell(t + 0.12, 880, 0.09, 0.7);
        break;

      case 'victory':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          this.bell(t + i * 0.09, f, 0.085, i === 3 ? 1.1 : 0.55)
        );
        this.osc(t, { freq: 130.81, gain: 0.08, attack: 0.02, decay: 0.9, lowpass: 900 });
        break;

      case 'defeat':
        [392, 349.23, 293.66].forEach((f, i) =>
          this.osc(t + i * 0.16, {
            freq: f,
            type: 'triangle',
            gain: 0.09,
            attack: 0.01,
            decay: i === 2 ? 0.8 : 0.3,
            lowpass: 1600,
          })
        );
        break;

      case 'draw':
      case 'gameEnd':
        this.bell(t, 440, 0.08, 0.6);
        this.bell(t + 0.14, 659.25, 0.07, 0.8);
        break;

      case 'notify':
        this.bell(t, 783.99, 0.06, 0.35);
        this.bell(t + 0.09, 1174.66, 0.06, 0.5);
        break;

      case 'correct':
        this.thud(t, 0.9);
        this.bell(t + 0.03, 987.77, 0.06, 0.35);
        break;

      case 'wrong':
        this.osc(t, {
          freq: 155.56,
          endFreq: 110,
          type: 'sawtooth',
          gain: 0.1,
          attack: 0.004,
          decay: 0.22,
          lowpass: 700,
        });
        this.osc(t + 0.01, { freq: 233, endFreq: 165, type: 'triangle', gain: 0.06, decay: 0.2 });
        break;

      case 'solved':
        [659.25, 830.61, 987.77, 1318.51].forEach((f, i) =>
          this.bell(t + i * 0.065, f, 0.07, i === 3 ? 0.9 : 0.4)
        );
        break;
    }
  }

  /** Oynanan hamleye göre doğru sesi seçer (şah > terfi > rok > alma > normal). */
  playForMove(move: { san: string; captured?: string; promotion?: string } | undefined, isCheck?: boolean) {
    if (!move) return;
    const check = isCheck ?? (move.san.includes('+') || move.san.includes('#'));
    if (check) this.play('check');
    else if (move.promotion || move.san.includes('=')) this.play('promote');
    else if (move.san.startsWith('O-O')) this.play('castle');
    else if (move.captured || move.san.includes('x')) this.play('capture');
    else this.play('move');
  }

  /** Ayarlar ekranında tema seçilince kısa önizleme: hamle → alma → şah */
  preview(theme: SoundTheme) {
    this.setTheme(theme);
    this.lastPlayAt = {};
    this.play('move');
    window.setTimeout(() => this.play('capture'), 280);
    window.setTimeout(() => this.play('check'), 620);
  }
}

export const soundEngine = new SoundEngine();
