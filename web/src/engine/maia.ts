import { Chess } from 'chess.js';
import type { PlayerTitle } from '../../../shared/protocol';
import type { BotDifficulty } from './stockfish';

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
  shortBio: string;
  avatarBg: string;
  avatarInitials: string;
  avatarImg: string;
  fallbackDifficulty: BotDifficulty;
  traits: {
    temperature: number;
    topP: number;
    aggression: number;
    tradeBias: number;
    checkBias: number;
    solidity: number;
    winWeight: number;
  };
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
    styleLabel: 'Yeni Başlayan',
    shortBio: 'Doğal insan hataları yapar, temel açılışları dener.',
    avatarBg: 'bg-emerald-700/80 text-emerald-100',
    avatarInitials: 'EC',
    avatarImg: '/art/bots/bot_ece.webp',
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
    styleLabel: 'Hızlı Saldırgan',
    shortBio: 'Şah çekmeyi ve taş fedâlı hücumları sever.',
    avatarBg: 'bg-amber-700/80 text-amber-100',
    avatarInitials: 'KR',
    avatarImg: '/art/bots/bot_kerem.webp',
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
    styleLabel: 'Sağlam Savunmacı',
    shortBio: 'Taş değişiminden çekinmez, sağlam piyon yapısı kurar.',
    avatarBg: 'bg-sky-700/80 text-sky-100',
    avatarInitials: 'ZN',
    avatarImg: '/art/bots/bot_zeynep.webp',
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
    styleLabel: 'Gambit Ustası',
    shortBio: 'Tempo ve taş aktivitesi için piyon feda edebilir.',
    avatarBg: 'bg-orange-700/80 text-orange-100',
    avatarInitials: 'MR',
    avatarImg: '/art/bots/bot_mert.webp',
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
    styleLabel: 'Konumsal Stratejist',
    shortBio: 'Zayıf kareleri hedefler ve uzun vadeli baskı kurar.',
    avatarBg: 'bg-teal-700/80 text-teal-100',
    avatarInitials: 'DF',
    avatarImg: '/art/bots/bot_defne.webp',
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
    styleLabel: 'Taktik Avcısı',
    shortBio: 'Kulüp üstü seviye; çatal, açmaz ve kombinezonları yakalar.',
    avatarBg: 'bg-rose-700/80 text-rose-100',
    avatarInitials: 'KN',
    avatarImg: '/art/bots/bot_kaan.webp',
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
    styleLabel: 'Usta Adayı',
    shortBio: 'Disiplinli, soğukkanlı ve oyunsonunda çok tehlikeli.',
    avatarBg: 'bg-slate-800 text-amber-300',
    avatarInitials: 'EL',
    avatarImg: '/art/bots/bot_elif.webp',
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
    styleLabel: 'Büyükusta',
    shortBio: 'Maia sinir ağının zirve seviyesi — insan gibi ama acımasız.',
    avatarBg: 'bg-safran text-safran-ustu',
    avatarInitials: 'GM',
    avatarImg: '/art/bots/bot_kaspar.webp',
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

// Modül seviyesinde paylaşılan Maia3 örneği: bot değiştirince 21.5 MB model tekrar indirilmez
type Maia3Instance = {
  load: () => Promise<void>;
  isLoaded: () => boolean;
  predict: (input: {
    fen: string;
    priorFens?: string[];
    selfElo: number;
    oppoElo?: number;
    temperature?: number;
    topP?: number;
    topK?: number;
  }) => Promise<{
    bestMove: string;
    candidates: Array<{
      uci: string;
      probability: number;
      winProbability: number;
    }>;
    winProbability: number;
  }>;
};

let sharedMaia: Maia3Instance | null = null;
let sharedLoadPromise: Promise<boolean> | null = null;
let sharedError: string | null = null;

export function getMaiaLastError(): string | null {
  return sharedError;
}

async function evictCachedModel(url: string): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    const keys = await caches.keys();
    await Promise.all(
      keys.map(async (k) => {
        if (k === 'chess-maia-ort-v1') {
          await caches.delete(k);
          return;
        }
        const cache = await caches.open(k);
        await cache.delete(url);
      })
    );
  } catch {
    // ignore CacheStorage errors
  }
}

async function fetchModelBytes(
  url: string,
  onProgress?: (pct: number) => void,
  init?: RequestInit
): Promise<ArrayBuffer> {
  const res = await fetch(url, init);
  if (!res.ok) {
    throw new Error(`Maia-3 model indirilemedi (HTTP ${res.status})`);
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    throw new Error('Maia-3 model isteği HTML döndürdü (önbellek/yönlendirme hatası)');
  }

  if (!res.body) {
    const buf = await res.arrayBuffer();
    if (buf.byteLength <= 1_000_000) {
      throw new Error(`Maia-3 model boyutu geçersiz (${buf.byteLength} bayt)`);
    }
    return buf;
  }

  const total = Number(res.headers.get('content-length') ?? 0);
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.byteLength;
      if (total > 0) {
        onProgress?.(Math.min(99, Math.round((loaded / total) * 100)));
      }
    }
  }

  if (loaded <= 1_000_000) {
    throw new Error(`Maia-3 model boyutu geçersiz (${loaded} bayt)`);
  }

  const out = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out.buffer;
}

export async function ensureMaiaLoaded(
  onProgress?: (pct: number) => void
): Promise<boolean> {
  if (sharedMaia?.isLoaded()) {
    onProgress?.(100);
    return true;
  }
  if (sharedLoadPromise) return sharedLoadPromise;

  sharedError = null;
  sharedLoadPromise = (async () => {
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const modelUrl = origin ? new URL('/models/maia3_5m.onnx', origin).href : '/models/maia3_5m.onnx';
      const wasmBaseUrl = origin ? new URL('/ort/', origin).href : '/ort/';

      const loadBytesWithHeal = async () => {
        try {
          return await fetchModelBytes(modelUrl, onProgress);
        } catch {
          await evictCachedModel(modelUrl);
          return await fetchModelBytes(modelUrl, onProgress, { cache: 'reload' });
        }
      };

      const [{ Maia3 }, modelBytes] = await Promise.all([
        import('maia3-js/web'),
        loadBytesWithHeal(),
      ]);

      const instance = new Maia3({
        variant: '5m',
        modelBytes,
        wasmPaths: wasmBaseUrl,
        numThreads: 1,
        simd: true,
        executionProviders: ['wasm'],
      });
      await instance.load();
      sharedMaia = instance as unknown as Maia3Instance;
      onProgress?.(100);
      return true;
    } catch (err) {
      sharedError = err instanceof Error ? err.message : String(err);
      console.warn('[Maia-3] yüklenemedi, Stockfish yedek motoru kullanılacak:', err);
      return false;
    } finally {
      sharedLoadPromise = null;
    }
  })();

  return sharedLoadPromise;
}

function sampleFromScores(
  items: Array<{ uci: string; score: number; prob: number; winProb: number }>,
  temperature: number,
  topP: number
): { uci: string; winProb: number } {
  if (items.length === 1 || temperature <= 0.1) {
    const best = [...items].sort((a, b) => b.score - a.score)[0];
    return { uci: best.uci, winProb: best.winProb };
  }

  const maxScore = Math.max(...items.map((x) => x.score));
  const exps = items.map((x) => Math.exp((x.score - maxScore) / temperature));
  const sum = exps.reduce((s, v) => s + v, 0);
  const probs = exps.map((e, i) => ({ item: items[i], p: e / Math.max(1e-9, sum) }));
  probs.sort((a, b) => b.p - a.p);

  const nucleus: typeof probs = [];
  let cum = 0;
  for (const entry of probs) {
    nucleus.push(entry);
    cum += entry.p;
    if (cum >= topP && nucleus.length >= 1) break;
  }

  const nucSum = nucleus.reduce((s, e) => s + e.p, 0);
  let r = Math.random() * nucSum;
  for (const entry of nucleus) {
    r -= entry.p;
    if (r <= 0) {
      return { uci: entry.item.uci, winProb: entry.item.winProb };
    }
  }
  return { uci: nucleus[0].item.uci, winProb: nucleus[0].item.winProb };
}

export async function getMaiaBotMove(opts: {
  fen: string;
  priorFens: string[];
  bot: MaiaBotProfile;
  playerElo?: number;
}): Promise<{ uci: string; winProb?: number } | null> {
  const ready = await ensureMaiaLoaded();
  if (!ready || !sharedMaia) return null;

  const { fen, priorFens, bot, playerElo } = opts;
  let res;
  try {
    res = await sharedMaia.predict({
      fen,
      priorFens: priorFens.slice(-8),
      selfElo: bot.elo,
      oppoElo: playerElo ?? bot.elo,
      topK: 8,
      temperature: 0,
    });
  } catch (err) {
    sharedError = err instanceof Error ? err.message : String(err);
    console.warn('[Maia-3] tahmin hatası:', err);
    return null;
  }

  if (!res.candidates || res.candidates.length === 0) {
    return res.bestMove ? { uci: res.bestMove, winProb: res.winProbability } : null;
  }

  const scored: Array<{ uci: string; score: number; prob: number; winProb: number }> = [];

  for (const c of res.candidates) {
    if (c.uci.length < 4) continue;
    try {
      const probe = new Chess(fen);
      const m = probe.move({
        from: c.uci.slice(0, 2),
        to: c.uci.slice(2, 4),
        ...(c.uci[4] ? { promotion: c.uci[4] } : {}),
      });

      let score = Math.log(Math.max(1e-5, c.probability));
      if (m.captured) {
        score += bot.traits.aggression * 0.45;
        if (m.captured === 'q') score += bot.traits.tradeBias * 0.6;
        else score += bot.traits.tradeBias * 0.25;
      }
      if (probe.isCheck()) {
        score += bot.traits.checkBias * 0.55;
      }
      if (m.san.startsWith('O-O')) {
        score += bot.traits.solidity * 0.6;
      }
      score += (c.winProbability - 0.5) * bot.traits.winWeight;

      scored.push({
        uci: c.uci,
        score,
        prob: c.probability,
        winProb: c.winProbability,
      });
    } catch {
      // geçersiz aday hamleyi atla
    }
  }

  if (scored.length === 0) {
    return res.bestMove ? { uci: res.bestMove, winProb: res.winProbability } : null;
  }

  return sampleFromScores(scored, bot.traits.temperature, bot.traits.topP);
}
