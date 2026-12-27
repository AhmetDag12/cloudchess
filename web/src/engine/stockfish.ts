import { uiText } from '../i18n/language.ts';
import { Chess } from 'chess.js';

export interface PvLine {
  multipv: number;
  cp?: number;
  mate?: number;
  pvUci: string[];
}

export interface EngineEval {
  cp?: number;
  mate?: number;
  mated?: 'w' | 'b';
  bestMove: string;
  pvUci: string[];
  depth: number;
  knodes?: number;
  source?: 'cloud' | 'local';
  lines?: PvLine[];
}

export type BotDifficulty = 'beginner' | 'easy' | 'medium' | 'hard' | 'master';

export const BOT_LEVELS: Array<{
  id: BotDifficulty;
  label: string;
  elo: string;
  desc: string;
  skill: number;
  depth: number;
}> = [
  { id: 'beginner', get label() { return uiText("Başlangıç", "Beginner"); }, elo: '~800', get desc() { return uiText("Rahat antrenman", "Relaxed practice"); }, skill: 1, depth: 2 },
  { id: 'easy', get label() { return uiText("Kolay", "Easy"); }, elo: '~1100', get desc() { return uiText("Temel taktikler", "Basic tactics"); }, skill: 5, depth: 4 },
  { id: 'medium', get label() { return uiText("Orta", "Medium"); }, elo: '~1500', get desc() { return uiText("Kulüp seviyesi", "Club level"); }, skill: 10, depth: 7 },
  { id: 'hard', get label() { return uiText("Zor", "Hard"); }, elo: '~1900', get desc() { return uiText("Güçlü hesaplama", "Deep calculation"); }, skill: 15, depth: 10 },
  { id: 'master', get label() { return uiText("Usta", "Master"); }, elo: '~2400', get desc() { return uiText("Tam Stockfish gücü", "Full Stockfish strength"); }, skill: 20, depth: 13 },
];

let cachedScriptUrl: Promise<string> | null = null;

function resolveStockfishUrl(): Promise<string> {
  if (import.meta.env.VITE_STOCKFISH_URL) {
    return Promise.resolve(import.meta.env.VITE_STOCKFISH_URL);
  }
  if (!cachedScriptUrl) {
    cachedScriptUrl = fetch('/stockfish/manifest.json')
      .then(async (res) => {
        if (res.ok) {
          const data = (await res.json()) as { script?: string };
          if (data.script) return data.script;
        }
        return '/stockfish/stockfish-19-lite-single.js';
      })
      .catch(() => '/stockfish/stockfish-19-lite-single.js');
  }
  return cachedScriptUrl;
}

export class StockfishClient {
  private worker: Worker | null = null;
  private ready = false;
  private initPromise: Promise<void> | null = null;
  private currentSkill = 20;
  private currentLimitStrength = false;
  private currentElo: number | null = null;
  private currentMultiPv = 1;
  private queue: Promise<unknown> = Promise.resolve();

  async init(signal?: AbortSignal): Promise<void> {
    if (this.ready && this.worker) return;
    if (signal?.aborted) throw new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError');
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        const url = await resolveStockfishUrl();
        if (signal?.aborted) throw new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError');

        this.worker = new Worker(url);
        await this.sendAndWait('uci', 'uciok', signal);
        this.worker.postMessage('setoption name Threads value 1');
        const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
        const hashMb = memory ? (memory <= 2 ? 8 : memory <= 4 ? 16 : 32)
          : navigator.hardwareConcurrency <= 4 ? 16 : 32;
        this.worker.postMessage(`setoption name Hash value ${hashMb}`);
        this.worker.postMessage('setoption name Skill Level value 20');
        await this.sendAndWait('isready', 'readyok', signal);
        this.currentSkill = 20;
        this.currentLimitStrength = false;
        this.currentElo = null;
        this.currentMultiPv = 1;
        this.ready = true;
      } catch (e) {
        this.terminate();
        throw e;
      } finally {
        this.initPromise = null;
      }
    })();

    return this.initPromise;
  }

  private enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.queue.catch(() => {}).then(fn);
    this.queue = run;
    return run;
  }

  private sendAndWait(cmd: string, token: string, signal?: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      const worker = this.worker;
      if (!worker) return reject(new Error(uiText("Stockfish başlatılamadı", "Could not start Stockfish")));

      const cleanup = () => {
        worker.removeEventListener('message', onMsg);
        worker.removeEventListener('error', onErr);
        signal?.removeEventListener('abort', onAbort);
      };
      const onMsg = (e: MessageEvent<string>) => {
        if (typeof e.data === 'string' && e.data.includes(token)) {
          cleanup();
          resolve();
        }
      };
      const onErr = (err: ErrorEvent) => {
        cleanup();
        reject(new Error(err.message || uiText("Stockfish yükleme hatası", "Could not load Stockfish")));
      };
      const onAbort = () => {
        cleanup();
        reject(new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError'));
      };

      worker.addEventListener('message', onMsg);
      worker.addEventListener('error', onErr);
      signal?.addEventListener('abort', onAbort, { once: true });
      worker.postMessage(cmd);
    });
  }

  private setSkill(skill: number, eloTarget?: number) {
    if (!this.worker) return;
    if (typeof eloTarget === 'number' && eloTarget >= 1320) {
      const clampedElo = Math.max(1320, Math.min(2850, Math.round(eloTarget)));
      if (!this.currentLimitStrength) {
        this.worker.postMessage('setoption name UCI_LimitStrength value true');
        this.currentLimitStrength = true;
      }
      if (this.currentElo !== clampedElo) {
        this.worker.postMessage(`setoption name UCI_Elo value ${clampedElo}`);
        this.currentElo = clampedElo;
      }
      if (this.currentSkill !== 20) {
        this.worker.postMessage('setoption name Skill Level value 20');
        this.currentSkill = 20;
      }
      return;
    }
    if (this.currentLimitStrength) {
      this.worker.postMessage('setoption name UCI_LimitStrength value false');
      this.currentLimitStrength = false;
      this.currentElo = null;
    }
    if (this.currentSkill !== skill) {
      this.worker.postMessage(`setoption name Skill Level value ${skill}`);
      this.currentSkill = skill;
    }
  }

  private setMultiPv(count: number) {
    const clamped = Math.max(1, Math.min(12, Math.round(count)));
    if (!this.worker || this.currentMultiPv === clamped) return;
    this.worker.postMessage(`setoption name MultiPV value ${clamped}`);
    this.currentMultiPv = clamped;
  }

  async evaluateFen(fen: string, depth = 12, signal?: AbortSignal): Promise<EngineEval> {
    if (signal?.aborted) throw new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError');

    const probe = new Chess(fen);
    if (probe.isCheckmate()) {
      return {
        mated: probe.turn() as 'w' | 'b',
        bestMove: '',
        pvUci: [],
        depth: 0,
      };
    }
    if (probe.isDraw()) {
      return {
        cp: 0,
        bestMove: '',
        pvUci: [],
        depth: 0,
      };
    }

    return this.enqueue(async () => {
      if (signal?.aborted) throw new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError');
      if (!this.ready || !this.worker) {
        await this.init(signal);
      }
      this.setSkill(20);
      this.setMultiPv(1);
      return this.runSearch(fen, depth, signal);
    });
  }

  async evaluateFenMultiPv(
    fen: string,
    opts?: {
      depth?: number;
      multiPv?: number;
      searchMoves?: string[];
      signal?: AbortSignal;
      onUpdate?: (ev: EngineEval) => void;
    }
  ): Promise<EngineEval> {
    const signal = opts?.signal;
    const depth = opts?.depth ?? 13;
    const multiPv = Math.max(1, Math.min(12, opts?.multiPv ?? 3));
    if (signal?.aborted) throw new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError');

    const probe = new Chess(fen);
    if (probe.isCheckmate()) {
      return {
        mated: probe.turn() as 'w' | 'b',
        bestMove: '',
        pvUci: [],
        depth: 0,
        source: 'local',
        lines: [],
      };
    }
    if (probe.isDraw()) {
      return {
        cp: 0,
        bestMove: '',
        pvUci: [],
        depth: 0,
        source: 'local',
        lines: [],
      };
    }

    return this.enqueue(async () => {
      if (signal?.aborted) throw new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError');
      if (!this.ready || !this.worker) {
        await this.init(signal);
      }
      this.setSkill(20);
      this.setMultiPv(multiPv);
      return this.runSearchMultiPv(fen, depth, multiPv, signal, opts?.onUpdate, opts?.searchMoves);
    });
  }

  /**
   * ChessBase Assisted Analysis: evaluates candidate UCI moves for a selected piece
   * in a single searchmoves MultiPV pass.
   */
  async evaluatePieceMoves(
    fen: string,
    uciMoves: string[],
    depth = 8,
    signal?: AbortSignal
  ): Promise<PvLine[]> {
    const cleanMoves = uciMoves.filter((u) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u)).slice(0, 12);
    if (cleanMoves.length === 0) return [];
    const ev = await this.evaluateFenMultiPv(fen, {
      depth,
      multiPv: cleanMoves.length,
      searchMoves: cleanMoves,
      signal,
    });
    return ev.lines ?? [];
  }

  async getBotMove(
    fen: string,
    difficulty: BotDifficulty,
    signal?: AbortSignal,
    eloTarget?: number
  ): Promise<string> {
    if (signal?.aborted) throw new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError');

    const ev = await this.enqueue(async () => {
      if (signal?.aborted) throw new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError');
      if (!this.ready || !this.worker) {
        await this.init(signal);
      }
      const cfg = BOT_LEVELS.find((b) => b.id === difficulty) ?? BOT_LEVELS[2];
      const depth =
        typeof eloTarget === 'number'
          ? eloTarget <= 1000
            ? 3
            : eloTarget <= 1400
              ? 6
              : eloTarget <= 1800
                ? 9
                : eloTarget <= 2200
                  ? 11
                  : 13
          : cfg.depth;
      const fallbackSkill =
        typeof eloTarget === 'number' && eloTarget < 1320
          ? Math.max(0, Math.min(5, Math.round((eloTarget - 700) / 130)))
          : cfg.skill;
      this.setSkill(fallbackSkill, eloTarget);
      this.setMultiPv(1);
      return this.runSearch(fen, depth, signal);
    });

    if (ev.bestMove) return ev.bestMove;

    const chess = new Chess(fen);
    const first = chess.moves({ verbose: true })[0];
    return first ? `${first.from}${first.to}${first.promotion ?? ''}` : '';
  }

  /**
   * UCI araması çalıştırır. İptal sinyali geldiğinde WASM worker'ı öldürmek yerine
   * UCI 'stop' komutu gönderir ve 'bestmove' gelene kadar kuyruğu temiz tutar;
   * böylece sıcak WASM örneği ve Hash tablosu korunur.
   */
  private runSearch(fen: string, depth: number, signal?: AbortSignal): Promise<EngineEval> {
    return new Promise((resolve, reject) => {
      const worker = this.worker;
      if (!worker) return reject(new Error(uiText("Stockfish hazır değil", "Stockfish is not ready")));
      if (signal?.aborted) return reject(new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError'));

      const turn = fen.split(' ')[1] === 'b' ? 'b' : 'w';
      const sign = turn === 'w' ? 1 : -1;
      const latest: EngineEval = { bestMove: '', pvUci: [], depth: 0, cp: 0 };
      let hasExactScore = false;
      let aborted = false;
      let abortWatchdog: ReturnType<typeof setTimeout> | null = null;

      const cleanup = () => {
        if (abortWatchdog) {
          clearTimeout(abortWatchdog);
          abortWatchdog = null;
        }
        worker.removeEventListener('message', onMsg);
        worker.removeEventListener('error', onErr);
        signal?.removeEventListener('abort', onAbort);
      };

      const onMsg = (e: MessageEvent<string>) => {
        const line = e.data;
        if (typeof line !== 'string') return;

        if (!aborted && line.startsWith('info depth')) {
          const mpvMatch = line.match(/\bmultipv (\d+)/);
          if (mpvMatch && mpvMatch[1] !== '1') return;

          const isBound = line.includes('upperbound') || line.includes('lowerbound');
          const depthMatch = line.match(/\bdepth (\d+)/);
          const cpMatch = line.match(/\bscore cp (-?\d+)/);
          const mateMatch = line.match(/\bscore mate (-?\d+)/);
          const pvMatch = line.match(
            /\bpv ([a-h][1-8][a-h][1-8][qrbn]?(?: [a-h][1-8][a-h][1-8][qrbn]?)*)/
          );

          if (depthMatch) latest.depth = Number(depthMatch[1]);
          if (!isBound || !hasExactScore) {
            if (cpMatch) {
              latest.cp = Number(cpMatch[1]) * sign;
              latest.mate = undefined;
              latest.mated = undefined;
              if (!isBound) hasExactScore = true;
            } else if (mateMatch) {
              const mateVal = Number(mateMatch[1]);
              if (mateVal === 0) {
                latest.mated = turn;
                latest.mate = undefined;
              } else {
                latest.mate = mateVal * sign;
                latest.mated = undefined;
              }
              latest.cp = undefined;
              if (!isBound) hasExactScore = true;
            }
            if (pvMatch) {
              latest.pvUci = pvMatch[1].trim().split(/\s+/).slice(0, 6);
            }
          }
        }

        if (line.startsWith('bestmove')) {
          cleanup();
          if (aborted) {
            reject(new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError'));
            return;
          }
          const best = line.split(/\s+/)[1];
          if (best && best !== '(none)') {
            latest.bestMove = best;
            if (latest.pvUci.length === 0) latest.pvUci = [best];
          }
          resolve(latest);
        }
      };

      const onErr = (err: ErrorEvent) => {
        cleanup();
        this.terminate();
        reject(new Error(err.message || uiText("Stockfish analiz hatası", "Stockfish analysis error")));
      };

      const onAbort = () => {
        aborted = true;
        try {
          worker.postMessage('stop');
          abortWatchdog = setTimeout(() => {
            cleanup();
            this.terminate();
            reject(new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError'));
          }, 3000);
        } catch {
          cleanup();
          reject(new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError'));
        }
      };

      worker.addEventListener('message', onMsg);
      worker.addEventListener('error', onErr);
      signal?.addEventListener('abort', onAbort, { once: true });
      worker.postMessage(`position fen ${fen}`);
      worker.postMessage(`go depth ${depth}`);
    });
  }

  private runSearchMultiPv(
    fen: string,
    depth: number,
    multiPv: number,
    signal?: AbortSignal,
    onUpdate?: (ev: EngineEval) => void,
    searchMoves?: string[]
  ): Promise<EngineEval> {
    return new Promise((resolve, reject) => {
      const worker = this.worker;
      if (!worker) return reject(new Error(uiText("Stockfish hazır değil", "Stockfish is not ready")));
      if (signal?.aborted) return reject(new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError'));

      const turn = fen.split(' ')[1] === 'b' ? 'b' : 'w';
      const sign = turn === 'w' ? 1 : -1;
      const linesMap = new Map<number, PvLine>();
      let topDepth = 0;
      let aborted = false;
      let lastNotify = 0;
      let abortWatchdog: ReturnType<typeof setTimeout> | null = null;

      const buildSnapshot = (bestOverride?: string): EngineEval => {
        const sorted = Array.from(linesMap.values())
          .sort((a, b) => a.multipv - b.multipv)
          .slice(0, multiPv);
        const primary = sorted[0];
        const bestMove = bestOverride && bestOverride !== '(none)' ? bestOverride : primary?.pvUci[0] || '';
        return {
          cp: primary?.cp,
          mate: primary?.mate,
          bestMove,
          pvUci: primary?.pvUci ?? (bestMove ? [bestMove] : []),
          depth: topDepth,
          source: 'local',
          lines: sorted,
        };
      };

      const cleanup = () => {
        if (abortWatchdog) {
          clearTimeout(abortWatchdog);
          abortWatchdog = null;
        }
        worker.removeEventListener('message', onMsg);
        worker.removeEventListener('error', onErr);
        signal?.removeEventListener('abort', onAbort);
      };

      const onMsg = (e: MessageEvent<string>) => {
        const line = e.data;
        if (typeof line !== 'string') return;

        if (!aborted && line.startsWith('info depth')) {
          const isBound = line.includes('upperbound') || line.includes('lowerbound');
          const depthMatch = line.match(/\bdepth (\d+)/);
          const mpvMatch = line.match(/\bmultipv (\d+)/);
          const cpMatch = line.match(/\bscore cp (-?\d+)/);
          const mateMatch = line.match(/\bscore mate (-?\d+)/);
          const pvMatch = line.match(
            /\bpv ([a-h][1-8][a-h][1-8][qrbn]?(?: [a-h][1-8][a-h][1-8][qrbn]?)*)/
          );

          const mpvIdx = mpvMatch ? Number(mpvMatch[1]) : 1;
          if (mpvIdx >= 1 && mpvIdx <= multiPv && (cpMatch || mateMatch || pvMatch)) {
            if (depthMatch) {
              const d = Number(depthMatch[1]);
              if (d > topDepth) topDepth = d;
            }
            const prev = linesMap.get(mpvIdx) ?? { multipv: mpvIdx, pvUci: [] };
            if (!isBound || (prev.cp === undefined && prev.mate === undefined)) {
              if (cpMatch) {
                prev.cp = Number(cpMatch[1]) * sign;
                prev.mate = undefined;
              } else if (mateMatch) {
                const mv = Number(mateMatch[1]);
                prev.mate = mv === 0 ? 0 : mv * sign;
                prev.cp = undefined;
              }
              if (pvMatch) {
                prev.pvUci = pvMatch[1].trim().split(/\s+/).slice(0, 8);
              }
              linesMap.set(mpvIdx, prev);
            }

            const now = performance.now();
            if (onUpdate && now - lastNotify >= 120 && linesMap.has(1)) {
              lastNotify = now;
              onUpdate(buildSnapshot());
            }
          }
        }

        if (line.startsWith('bestmove')) {
          cleanup();
          if (aborted) {
            reject(new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError'));
            return;
          }
          const best = line.split(/\s+/)[1];
          const finalEval = buildSnapshot(best);
          onUpdate?.(finalEval);
          resolve(finalEval);
        }
      };

      const onErr = (err: ErrorEvent) => {
        cleanup();
        this.terminate();
        reject(new Error(err.message || uiText("Stockfish analiz hatası", "Stockfish analysis error")));
      };

      const onAbort = () => {
        aborted = true;
        try {
          worker.postMessage('stop');
          abortWatchdog = setTimeout(() => {
            cleanup();
            this.terminate();
            reject(new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError'));
          }, 3000);
        } catch {
          cleanup();
          reject(new DOMException(uiText("İptal edildi", "Canceled"), 'AbortError'));
        }
      };

      worker.addEventListener('message', onMsg);
      worker.addEventListener('error', onErr);
      signal?.addEventListener('abort', onAbort, { once: true });
      worker.postMessage(`position fen ${fen}`);
      const movesClause =
        searchMoves && searchMoves.length > 0 ? ` searchmoves ${searchMoves.join(' ')}` : '';
      worker.postMessage(`go depth ${depth}${movesClause}`);
    });
  }

  terminate() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
    this.initPromise = null;
    this.currentSkill = 20;
    this.currentLimitStrength = false;
    this.currentElo = null;
    this.currentMultiPv = 1;
  }
}
