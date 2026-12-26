import { uiText, isEnglish } from '../i18n/language.ts';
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
      get start() { return uiText("İyi oyunlar! Umarım vezirimi boşta bırakmam.", "Good luck! I hope I remember to guard my queen."); },
      get capture() { return uiText("Bu taşı almak güzel görünüyordu!", "That capture looked tempting!"); },
      get check() { return uiText("Şah! Bakalım nasıl kapatacaksın.", "Check! How will you get out of it?"); },
      get advantage() { return uiText("Sanırım işler benim için iyi gidiyor.", "I think I’m doing well here."); },
      get disadvantage() { return uiText("Eyvah, bunu hiç görmemiştim!", "Oops, I missed that!"); },
      get win() { return uiText("Yaşasın! Çok keyifli bir maçtı.", "Hooray! That was fun."); },
      get lose() { return uiText("Tebrikler, çok iyi oynadın!", "Well played!"); },
      get draw() { return uiText("Berabere! İkimiz için de güzel bir ders oldu.", "A draw! We both learned something."); },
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
      get start() { return uiText("Savunmaya hazır ol, şah kanadına geliyorum!", "Get ready to defend!"); },
      get capture() { return uiText("Tahtada karışıklık iyidir!", "Let’s shake things up."); },
      get check() { return uiText("Şah! Baskıyı artırıyorum.", "Check! The pressure is on."); },
      get advantage() { return uiText("Hücumum hız kesmeden devam ediyor.", "My attack is picking up speed."); },
      get disadvantage() { return uiText("Kontra şanslarım hâlâ var!", "Time for a counterattack."); },
      get win() { return uiText("Saldırı her zaman kazandırır!", "The attack broke through!"); },
      get lose() { return uiText("Savunman kaya gibiydi, tebrikler.", "Your defense held up beautifully."); },
      get draw() { return uiText("Bu fırtınadan berabere çıktın, helal!", "A draw after all that action!"); },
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
      get start() { return uiText("Sabırlı ve sağlam bir oyun olsun.", "Let’s take our time."); },
      get capture() { return uiText("Taşları sadeleştirmek işime gelir.", "A trade should simplify things."); },
      get check() { return uiText("Güvenli bir ara şah.", "A safe check."); },
      get advantage() { return uiText("Konumum oldukça sağlam, hata yapmamaya çalışacağım.", "My position looks solid."); },
      get disadvantage() { return uiText("Pozisyonu tutmak için savunma kuruyorum.", "I need to shore up my defense."); },
      get win() { return uiText("Sabır meyvesini verdi. Güzel maçtı!", "Patience paid off."); },
      get lose() { return uiText("Savunmamı çok güzel aşmayı başardın.", "You broke through my defenses."); },
      get draw() { return uiText("Eşit ve dengeli bir partiydi.", "An even game all the way."); },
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
      get start() { return uiText("Açılışta tempoyu yakalayan kazanır!", "Let’s play for the initiative."); },
      get capture() { return uiText("Merkezdeki inisiyatif benim için her şeyden önemli.", "I want control of the center."); },
      get check() { return uiText("İşte taktik fırsat!", "Here comes a tactical check!"); },
      get advantage() { return uiText("Taşlarım tahtada dans ediyor.", "My pieces are working together."); },
      get disadvantage() { return uiText("Riskli oynadım ama oyun henüz bitmedi.", "Perhaps that was too risky."); },
      get win() { return uiText("Aktif taş oyunuyla sonuca ulaştık.", "Active pieces won the day."); },
      get lose() { return uiText("Hesapların çok yerindeydi, iyi oyun.", "You calculated that well."); },
      get draw() { return uiText("Keskin pozisyondan beraberlik çıktı!", "A sharp game ends level."); },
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
      get start() { return uiText("Bakalım merkez karesini kim kontrol edecek.", "Who will control the center?"); },
      get capture() { return uiText("Yapıyı bozmadan materyal toplamak gerek.", "That changes the pawn structure."); },
      get check() { return uiText("Konumsal bir ara hamle.", "A check with a purpose."); },
      get advantage() { return uiText("Zayıf kareler üzerinde üstünlük kurdum.", "I like these weak squares."); },
      get disadvantage() { return uiText("Oyunsonuna taşıyıp şansımı deneyeceğim.", "Can I reach a better endgame?"); },
      get win() { return uiText("Stratejik plan adım adım işledi.", "The long-term plan worked."); },
      get lose() { return uiText("Çok temiz bir konumsal oyun çıkardın.", "A very clean game."); },
      get draw() { return uiText("Yüksek seviyeli, dengeli bir maçtı.", "A hard-fought draw."); },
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
      get start() { return uiText("Tahtadaki en ufak dikkatsizliği affetmem!", "Watch for tactics!"); },
      get capture() { return uiText("Küçük bir taktik kazanç.", "A little combination."); },
      get check() { return uiText("Şah! Hesaplamalar tutuyor.", "Check! Calculate carefully."); },
      get advantage() { return uiText("Kazanca giden net bir yol görünüyor.", "I see a promising line."); },
      get disadvantage() { return uiText("Taktik bir tuzak kurmaya çalışıyorum...", "I need a tactical resource."); },
      get win() { return uiText("Kombinasyon tamamlandı!", "The combination worked!"); },
      get lose() { return uiText("Tüm taktiklerimi öngördün, saygılar.", "You spotted every trick."); },
      get draw() { return uiText("Zorlu bir hesaplama savaşıydı.", "Tough game, fair result."); },
    },
  },
  {
    id: 'elif',
    name: 'Elif',
    elo: 2150,
    title: 'FM',
    styleEn: 'Candidate master',
    bioEn: 'Calm and precise, especially in endgames.',
    get styleLabel() { return uiText("Usta Adayı", "Candidate Master"); },
    shortBio: 'Disiplinli, soğukkanlı ve oyunsonunda çok tehlikeli.',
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
      get start() { return uiText("Turnuva ciddiyetinde bir parti dilerim.", "Let’s treat this like a tournament game."); },
      get capture() { return uiText("Küçük avantajları oyunsonuna taşımayı severim.", "Small advantages add up."); },
      get check() { return uiText("Doğru zamanlamalı bir şah.", "A well-timed check."); },
      get advantage() { return uiText("Oyunsonu tekniğine güveniyorum.", "Time to think about the endgame."); },
      get disadvantage() { return uiText("Doğru savunma hamlelerini arıyorum.", "I’ll need precise defense."); },
      get win() { return uiText("Disiplinli oyun sonuç getirdi.", "Consistent play paid off."); },
      get lose() { return uiText("Usta seviyesinde bir performans gösterdin!", "That was masterful."); },
      get draw() { return uiText("Kusursuza yakın bir beraberlik.", "A very accurate draw."); },
    },
  },
  {
    id: 'kaspar',
    name: 'Kaspar',
    elo: 2400,
    title: 'GM',
    styleEn: 'Grandmaster',
    bioEn: 'Plays at Maia’s highest level and punishes mistakes.',
    get styleLabel() { return uiText("Büyükusta", "Grandmaster"); },
    shortBio: 'Maia sinir ağının zirve seviyesi — insan gibi ama acımasız.',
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
      get start() { return uiText("Büyükusta seviyesine hoş geldin. En iyi hamlelerini görelim.", "Let’s see your best play."); },
      get capture() { return uiText("Hesaplı bir değişim.", "A calculated exchange."); },
      get check() { return uiText("Şah — inisiyatif bende.", "Check. The initiative is mine."); },
      get advantage() { return uiText("Pozisyon belirleyici üstünlüğe doğru gidiyor.", "The position favors me."); },
      get disadvantage() { return uiText("Etkileyici bir hamle, baskıyı artırdın.", "Impressive pressure."); },
      get win() { return uiText("Büyükusta tecrübesi konuştu. Analizde tekrar incele!", "Grandmaster experience prevailed. Review it in analysis!"); },
      get lose() { return uiText("İnanılmaz! Bir Büyükustayı devirmeyi başardın!", "An outstanding win for you!"); },
      get draw() { return uiText("Bir Büyükustaya karşı mükemmel direniş.", "You held a grandmaster to a draw!"); },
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
type Prediction = Extract<MaiaWorkerResponse, { type: 'result' }>;
const pendingPredicts = new Map<number, (prediction: Prediction | null) => void>();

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
      sharedError = msg.ok ? null : msg.error ?? uiText("Maia-3 yüklenemedi.", "Could not load Maia-3.");
      if (!msg.ok) {
        console.warn(uiText("[Maia-3] yüklenemedi:", "[Maia-3] Loading failed."), sharedError);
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
        console.warn(uiText("[Maia-3] tahmin hatası:", "[Maia-3] Prediction error"), msg.error);
      }
      const resolve = pendingPredicts.get(msg.id);
      if (resolve) {
        pendingPredicts.delete(msg.id);
        resolve(msg);
      }
    }
  };

  const handleWorkerFailure = (ev: ErrorEvent | MessageEvent) => {
    const detail = ev instanceof ErrorEvent && ev.message ? `: ${ev.message}` : '';
    console.warn((isEnglish() ? `[Maia-3] Worker error${detail}.` : `[Maia-3] Worker hatası${detail}.`));
    resetWorkerState((isEnglish() ? `Could not start Maia-3 worker${detail}` : `Maia-3 Worker başlatılamadı${detail}`));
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
      sharedError = uiText("Web Worker desteği bulunamadı.", "Web Workers are unavailable.");
      resolve(false);
      return;
    }
    const id = nextReqId++;
    pendingLoads.set(id, resolve);
    const req: MaiaWorkerRequest = { type: 'load', id };
    worker.postMessage(req);
  }).catch((err) => {
    resetWorkerState(err instanceof Error ? err.message : uiText("Maia-3 Worker başlatılamadı.", "Could not start Maia-3 worker."));
    return false;
  }).finally(() => {
    sharedLoadPromise = null;
    if (onProgress) progressListeners.delete(onProgress);
  });

  return sharedLoadPromise;
}

export function buildCustomMaiaTraits(elo: number): MaiaBotTraits {
  const clamped = Math.max(600, Math.min(2600, Math.round(elo)));
  const t = (clamped - 600) / 2000; // 0..1
  return {
    temperature: Number((0.92 - t * 0.82).toFixed(2)),
    topP: Number((0.92 - t * 0.42).toFixed(2)),
    aggression: 0.15,
    tradeBias: 0,
    checkBias: 0.15,
    solidity: Number((0.05 + t * 0.25).toFixed(2)),
    winWeight: Number((t * 1.6).toFixed(2)),
  };
}

export async function getMaiaBotMove(opts: {
  fen: string;
  priorFens: string[];
  bot: MaiaBotProfile;
  customElo?: number;
  playerElo?: number;
  signal?: AbortSignal;
}): Promise<{ uci: string; winProb?: number } | null> {
  const { fen, priorFens, bot, customElo, playerElo, signal } = opts;
  const selfElo =
    typeof customElo === 'number'
      ? Math.max(600, Math.min(2600, Math.round(customElo)))
      : bot.elo;
  const traits = typeof customElo === 'number' ? buildCustomMaiaTraits(selfElo) : bot.traits;
  const response = await predict(
    {
      fen,
      priorFens,
      selfElo,
      oppoElo: playerElo ?? selfElo,
      traits,
    },
    signal
  );
  return response?.move ?? null;
}

export async function getMaiaPolicy(fen: string, priorFens: string[], elo: number, signal: AbortSignal, opponent = elo) {
  const response = await predict({ fen, priorFens, selfElo: elo, oppoElo: opponent }, signal);
  return response?.policy;
}

async function predict(
  input: Omit<Extract<MaiaWorkerRequest, { type: 'predict' }>, 'type' | 'id'>,
  signal?: AbortSignal
): Promise<Prediction | null> {
  if (signal?.aborted || !(await ensureMaiaLoaded()) || signal?.aborted) return null;
  const worker = getOrCreateWorker();
  if (!worker) return null;
  return new Promise(resolve => {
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

    const req: MaiaWorkerRequest = { type: 'predict', id, ...input, priorFens: input.priorFens.slice(-8) };
    worker.postMessage(req);
  });
}
