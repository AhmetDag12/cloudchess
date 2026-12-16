import type { PlayerTitle } from '../../../shared/protocol';
import type { BotDifficulty } from './stockfish';
import type { MaiaBotTraits } from './maiaScoring';
import type { MaiaWorkerRequest, MaiaWorkerResponse } from './maia.worker';

export type BotPersonalityId =
  | 'ece'
  | 'kerem'
  | 'zeynep'
  | 'mert'
  | 'defne'
  | 'kaan'
  | 'elif'
  | 'kaspar';

export interface MaiaBotProfile {
  id: BotPersonalityId;
  name: string;
  elo: number;
  title?: PlayerTitle;
  styleLabel: string;
  styleEn: string;
  bioEn: string;
  shortBio: string;
  avatarBg: string;
  avatarInitials: string;
  avatarImg: string;
  portraitImg: string;
  fallbackDifficulty: BotDifficulty;
  traits: MaiaBotTraits;
  remarks: {
    start: string;
    capture: string;
    check: string;
    advantage: string;
    disadvantage: string;
    win: string;
    lose: string;
    draw: string;
  };
}

export const MAIA_BOTS: MaiaBotProfile[] = [
  {
    id: 'ece',
    name: 'Ece',
    elo: 800,
    styleEn: 'Beginner',
    bioEn: 'Tries basic openings and makes natural mistakes.',
    styleLabel: 'Yeni Başlayan',
    shortBio: 'Doğal insan hataları yapar, temel açılışları dener.',
    avatarBg: 'bg-emerald-700/80 text-emerald-100',
    avatarInitials: 'EC',
    avatarImg: '/art/bots/ece-128.webp',
    portraitImg: '/art/bots/ece-384.webp',
    fallbackDifficulty: 'beginner',
    traits: {
      temperature: 0.95,
      topP: 0.92,
      aggression: 0.05,
      tradeBias: 0.05,
      checkBias: 0.15,
      solidity: 0,
      winWeight: 0,
    },
    remarks: {
      start: 'İyi oyunlar! Umarım vezirimi boşta bırakmam.',
      capture: 'Bu taşı almak güzel görünüyordu!',
      check: 'Şah! Bakalım nasıl kapatacaksın.',
      advantage: 'Sanırım işler benim için iyi gidiyor.',
      disadvantage: 'Eyvah, bunu hiç görmemiştim!',
      win: 'Yaşasın! Çok keyifli bir maçtı.',
      lose: 'Tebrikler, çok iyi oynadın!',
      draw: 'Berabere! İkimiz için de güzel bir ders oldu.',
    },
  },
  {
    id: 'kerem',
    name: 'Kerem',
    elo: 1100,
    styleEn: 'Fast attacker',
    bioEn: 'Likes checks and daring sacrifices.',
    styleLabel: 'Hızlı Saldırgan',
    shortBio: 'Şah çekmeyi ve taş fedâlı hücumları sever.',
    avatarBg: 'bg-amber-700/80 text-amber-100',
    avatarInitials: 'KR',
    avatarImg: '/art/bots/kerem-128.webp',
    portraitImg: '/art/bots/kerem-384.webp',
    fallbackDifficulty: 'easy',
    traits: {
      temperature: 0.72,
      topP: 0.88,
      aggression: 0.45,
      tradeBias: -0.1,
      checkBias: 0.4,
      solidity: -0.1,
      winWeight: 0.2,
    },
    remarks: {
      start: 'Savunmaya hazır ol, şah kanadına geliyorum!',
      capture: 'Tahtada karışıklık iyidir!',
      check: 'Şah! Baskıyı artırıyorum.',
      advantage: 'Hücumum hız kesmeden devam ediyor.',
      disadvantage: 'Kontra şanslarım hâlâ var!',
      win: 'Saldırı her zaman kazandırır!',
      lose: 'Savunman kaya gibiydi, tebrikler.',
      draw: 'Bu fırtınadan berabere çıktın, helal!',
    },
  },
  {
    id: 'zeynep',
    name: 'Zeynep',
    elo: 1350,
    styleEn: 'Solid defender',
    bioEn: 'Trades pieces and builds a solid pawn structure.',
    styleLabel: 'Sağlam Savunmacı',
    shortBio: 'Taş değişiminden çekinmez, sağlam piyon yapısı kurar.',
    avatarBg: 'bg-sky-700/80 text-sky-100',
    avatarInitials: 'ZN',
    avatarImg: '/art/bots/zeynep-128.webp',
    portraitImg: '/art/bots/zeynep-384.webp',
    fallbackDifficulty: 'easy',
    traits: {
      temperature: 0.48,
      topP: 0.82,
      aggression: -0.1,
      tradeBias: 0.35,
      checkBias: 0.1,
      solidity: 0.45,
      winWeight: 0.4,
    },
    remarks: {
      start: 'Sabırlı ve sağlam bir oyun olsun.',
      capture: 'Taşları sadeleştirmek işime gelir.',
      check: 'Güvenli bir ara şah.',
      advantage: 'Konumum oldukça sağlam, hata yapmamaya çalışacağım.',
      disadvantage: 'Pozisyonu tutmak için savunma kuruyorum.',
      win: 'Sabır meyvesini verdi. Güzel maçtı!',
      lose: 'Savunmamı çok güzel aşmayı başardın.',
      draw: 'Eşit ve dengeli bir partiydi.',
    },
  },
  {
    id: 'mert',
    name: 'Mert',
    elo: 1550,
    styleEn: 'Gambit expert',
    bioEn: 'Gives up pawns for time and active pieces.',
    styleLabel: 'Gambit Ustası',
    shortBio: 'Tempo ve taş aktivitesi için piyon feda edebilir.',
    avatarBg: 'bg-orange-700/80 text-orange-100',
    avatarInitials: 'MR',
    avatarImg: '/art/bots/mert-128.webp',
    portraitImg: '/art/bots/mert-384.webp',
    fallbackDifficulty: 'medium',
    traits: {
      temperature: 0.45,
      topP: 0.85,
      aggression: 0.4,
      tradeBias: -0.25,
      checkBias: 0.25,
      solidity: 0.05,
      winWeight: 0.6,
    },
    remarks: {
      start: 'Açılışta tempoyu yakalayan kazanır!',
      capture: 'Merkezdeki inisiyatif benim için her şeyden önemli.',
      check: 'İşte taktik fırsat!',
      advantage: 'Taşlarım tahtada dans ediyor.',
      disadvantage: 'Riskli oynadım ama oyun henüz bitmedi.',
      win: 'Aktif taş oyunuyla sonuca ulaştık.',
      lose: 'Hesapların çok yerindeydi, iyi oyun.',
      draw: 'Keskin pozisyondan beraberlik çıktı!',
    },
  },
  {
    id: 'defne',
    name: 'Defne',
    elo: 1750,
    styleEn: 'Positional strategist',
    bioEn: 'Targets weak squares and builds lasting pressure.',
    styleLabel: 'Konumsal Stratejist',
    shortBio: 'Zayıf kareleri hedefler ve uzun vadeli baskı kurar.',
    avatarBg: 'bg-teal-700/80 text-teal-100',
    avatarInitials: 'DF',
    avatarImg: '/art/bots/defne-128.webp',
    portraitImg: '/art/bots/defne-384.webp',
    fallbackDifficulty: 'medium',
    traits: {
      temperature: 0.32,
      topP: 0.78,
      aggression: 0.1,
      tradeBias: 0.15,
      checkBias: 0.1,
      solidity: 0.35,
      winWeight: 0.9,
    },
    remarks: {
      start: 'Bakalım merkez karesini kim kontrol edecek.',
      capture: 'Yapıyı bozmadan materyal toplamak gerek.',
      check: 'Konumsal bir ara hamle.',
      advantage: 'Zayıf kareler üzerinde üstünlük kurdum.',
      disadvantage: 'Oyunsonuna taşıyıp şansımı deneyeceğim.',
      win: 'Stratejik plan adım adım işledi.',
      lose: 'Çok temiz bir konumsal oyun çıkardın.',
      draw: 'Yüksek seviyeli, dengeli bir maçtı.',
    },
  },
  {
    id: 'kaan',
    name: 'Kaan',
    elo: 1950,
    styleEn: 'Tactician',
    bioEn: 'Spots forks, pins and combinations.',
    styleLabel: 'Taktik Avcısı',
    shortBio: 'Kulüp üstü seviye; çatal, açmaz ve kombinezonları yakalar.',
    avatarBg: 'bg-rose-700/80 text-rose-100',
    avatarInitials: 'KN',
    avatarImg: '/art/bots/kaan-128.webp',
    portraitImg: '/art/bots/kaan-384.webp',
    fallbackDifficulty: 'hard',
    traits: {
      temperature: 0.25,
      topP: 0.72,
      aggression: 0.3,
      tradeBias: -0.05,
      checkBias: 0.2,
      solidity: 0.15,
      winWeight: 1.2,
    },
    remarks: {
      start: 'Tahtadaki en ufak dikkatsizliği affetmem!',
      capture: 'Küçük bir taktik kazanç.',
      check: 'Şah! Hesaplamalar tutuyor.',
      advantage: 'Kazanca giden net bir yol görünüyor.',
      disadvantage: 'Taktik bir tuzak kurmaya çalışıyorum...',
      win: 'Kombinasyon tamamlandı!',
      lose: 'Tüm taktiklerimi öngördün, saygılar.',
      draw: 'Zorlu bir hesaplama savaşıydı.',
    },
  },
  {
    id: 'elif',
    name: 'Elif',
    elo: 2150,
    title: 'FM',
    styleEn: 'Candidate master',
    bioEn: 'Calm and precise, especially in endgames.',
    styleLabel: 'Usta Adayı',
    shortBio: 'Disiplinli, soğukkanlı ve oyunsonunda çok tehlikeli.',
    avatarBg: 'bg-slate-800 text-amber-300',
    avatarInitials: 'EL',
    avatarImg: '/art/bots/elif-128.webp',
    portraitImg: '/art/bots/elif-384.webp',
    fallbackDifficulty: 'hard',
    traits: {
      temperature: 0.18,
      topP: 0.65,
      aggression: 0.15,
      tradeBias: 0.1,
      checkBias: 0.1,
      solidity: 0.3,
      winWeight: 1.5,
    },
    remarks: {
      start: 'Turnuva ciddiyetinde bir parti dilerim.',
      capture: 'Küçük avantajları oyunsonuna taşımayı severim.',
      check: 'Doğru zamanlamalı bir şah.',
      advantage: 'Oyunsonu tekniğine güveniyorum.',
      disadvantage: 'Doğru savunma hamlelerini arıyorum.',
      win: 'Disiplinli oyun sonuç getirdi.',
      lose: 'Usta seviyesinde bir performans gösterdin!',
      draw: 'Kusursuza yakın bir beraberlik.',
    },
  },
  {
    id: 'kaspar',
    name: 'Kaspar',
    elo: 2400,
    title: 'GM',
    styleEn: 'Grandmaster',
    bioEn: 'Plays at Maia’s highest level and punishes mistakes.',
    styleLabel: 'Büyükusta',
    shortBio: 'Maia sinir ağının zirve seviyesi — insan gibi ama acımasız.',
    avatarBg: 'bg-safran text-safran-ustu',
    avatarInitials: 'GM',
    avatarImg: '/art/bots/kaspar-128.webp',
    portraitImg: '/art/bots/kaspar-384.webp',
    fallbackDifficulty: 'master',
    traits: {
      temperature: 0.08,
      topP: 0.5,
      aggression: 0.2,
      tradeBias: 0,
      checkBias: 0.1,
      solidity: 0.2,
      winWeight: 1.8,
    },
    remarks: {
      start: 'Büyükusta seviyesine hoş geldin. En iyi hamlelerini görelim.',
      capture: 'Hesaplı bir değişim.',
      check: 'Şah — inisiyatif bende.',
      advantage: 'Pozisyon belirleyici üstünlüğe doğru gidiyor.',
      disadvantage: 'Etkileyici bir hamle, baskıyı artırdın.',
      win: 'Büyükusta tecrübesi konuştu. Analizde tekrar incele!',
      lose: 'İnanılmaz! Bir Büyükustayı devirmeyi başardın!',
      draw: 'Bir Büyükustaya karşı mükemmel direniş.',
    },
  },
];

export function getBotProfile(id?: string): MaiaBotProfile {
  return MAIA_BOTS.find((b) => b.id === id) ?? MAIA_BOTS[3];
}

// Modül seviyesinde paylaşılan Maia-3 Web Worker köprüsü:
// 21.5 MB ONNX modeli ve ORT WASM çıkarımı ana UI iş parçacığını bloklamadan ayrı Worker'da çalışır.
let maiaWorker: Worker | null = null;
let nextReqId = 1;
let sharedLoaded = false;
let sharedLoadPromise: Promise<boolean> | null = null;
let sharedError: string | null = null;

const progressListeners = new Set<(pct: number) => void>();
const pendingLoads = new Map<number, (ok: boolean) => void>();
const pendingPredicts = new Map<number, (move: { uci: string; winProb?: number } | null) => void>();

export function isMaiaLoaded(): boolean {
  return sharedLoaded;
}

export function getMaiaLastError(): string | null {
  return sharedError;
}

function resetWorkerState(errMessage: string | null): void {
  if (errMessage) {
    sharedError = errMessage;
  }
  sharedLoaded = false;
  sharedLoadPromise = null;
  const old = maiaWorker;
  maiaWorker = null;
  try {
    old?.terminate();
  } catch {
    // ignore terminate errors
  }

  for (const resolve of pendingLoads.values()) {
    resolve(false);
  }
  pendingLoads.clear();

  for (const resolve of pendingPredicts.values()) {
    resolve(null);
  }
  pendingPredicts.clear();
}

export function terminateMaiaWorker(): void {
  sharedError = null;
  resetWorkerState(null);
}

function getOrCreateWorker(): Worker | null {
  if (maiaWorker) return maiaWorker;
  if (typeof Worker === 'undefined') return null;

  const worker = new Worker(new URL('./maia.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (ev: MessageEvent<MaiaWorkerResponse>) => {
    const msg = ev.data;
    if (!msg) return;

    if (msg.type === 'progress') {
      for (const listener of progressListeners) {
        listener(msg.pct);
      }
      return;
    }

    if (msg.type === 'loaded') {
      sharedLoaded = msg.ok;
      sharedError = msg.ok ? null : msg.error ?? 'Maia-3 yüklenemedi.';
      if (!msg.ok) {
        console.warn('[Maia-3] yüklenemedi, Stockfish yedek motoru kullanılacak:', sharedError);
      }
      const resolve = pendingLoads.get(msg.id);
      if (resolve) {
        pendingLoads.delete(msg.id);
        resolve(msg.ok);
      }
      return;
    }

    if (msg.type === 'result') {
      if (msg.error) {
        sharedError = msg.error;
        console.warn('[Maia-3] tahmin hatası:', msg.error);
      }
      const resolve = pendingPredicts.get(msg.id);
      if (resolve) {
        pendingPredicts.delete(msg.id);
        resolve(msg.move);
      }
    }
  };

  const handleWorkerFailure = (ev: ErrorEvent | MessageEvent) => {
    const detail = ev instanceof ErrorEvent && ev.message ? `: ${ev.message}` : '';
    console.warn(`[Maia-3] Worker hatası${detail}, Stockfish yedek motoru kullanılacak.`);
    resetWorkerState(`Maia-3 Worker başlatılamadı${detail}`);
  };
  worker.onerror = handleWorkerFailure;
  worker.onmessageerror = handleWorkerFailure;

  maiaWorker = worker;
  return worker;
}

export async function ensureMaiaLoaded(
  onProgress?: (pct: number) => void
): Promise<boolean> {
  if (sharedLoaded) {
    onProgress?.(100);
    return true;
  }

  if (onProgress) progressListeners.add(onProgress);
  if (sharedLoadPromise) {
    try {
      return await sharedLoadPromise;
    } finally {
      if (onProgress) progressListeners.delete(onProgress);
    }
  }

  sharedError = null;
  sharedLoadPromise = new Promise<boolean>((resolve) => {
    const worker = getOrCreateWorker();
    if (!worker) {
      sharedError = 'Web Worker desteği bulunamadı.';
      resolve(false);
      return;
    }
    const id = nextReqId++;
    pendingLoads.set(id, resolve);
    const req: MaiaWorkerRequest = { type: 'load', id };
    worker.postMessage(req);
  }).catch((err) => {
    resetWorkerState(err instanceof Error ? err.message : 'Maia-3 Worker başlatılamadı.');
    return false;
  }).finally(() => {
    sharedLoadPromise = null;
    if (onProgress) progressListeners.delete(onProgress);
  });

  return sharedLoadPromise;
}

export async function getMaiaBotMove(opts: {
  fen: string;
  priorFens: string[];
  bot: MaiaBotProfile;
  playerElo?: number;
  signal?: AbortSignal;
}): Promise<{ uci: string; winProb?: number } | null> {
  if (opts.signal?.aborted) return null;

  const ready = await ensureMaiaLoaded();
  if (!ready || opts.signal?.aborted) return null;

  const worker = getOrCreateWorker();
  if (!worker) return null;

  const { fen, priorFens, bot, playerElo, signal } = opts;
  return new Promise<{ uci: string; winProb?: number } | null>((resolve) => {
    const id = nextReqId++;

    const onAbort = () => {
      pendingPredicts.delete(id);
      const cancelReq: MaiaWorkerRequest = { type: 'cancel', id };
      worker.postMessage(cancelReq);
      resolve(null);
    };

    if (signal) {
      if (signal.aborted) {
        resolve(null);
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
    }

    pendingPredicts.set(id, (move) => {
      if (signal) signal.removeEventListener('abort', onAbort);
      resolve(move);
    });

    const req: MaiaWorkerRequest = {
      type: 'predict',
      id,
      fen,
      priorFens: priorFens.slice(-8),
      selfElo: bot.elo,
      oppoElo: playerElo ?? bot.elo,
      traits: bot.traits,
    };
    worker.postMessage(req);
  });
}
