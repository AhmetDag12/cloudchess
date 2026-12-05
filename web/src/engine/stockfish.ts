import { Chess } from 'chess.js';

export interface EngineEval {
  cp?: number;
  mate?: number;
  mated?: 'w' | 'b';
  bestMove: string;
  pvUci: string[];
  depth: number;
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
  { id: 'beginner', label: 'Başlangıç', elo: '~800', desc: 'Rahat antrenman', skill: 1, depth: 2 },
  { id: 'easy', label: 'Kolay', elo: '~1100', desc: 'Temel taktikler', skill: 5, depth: 4 },
  { id: 'medium', label: 'Orta', elo: '~1500', desc: 'Kulüp seviyesi', skill: 10, depth: 7 },
  { id: 'hard', label: 'Zor', elo: '~1900', desc: 'Güçlü hesaplama', skill: 15, depth: 10 },
  { id: 'master', label: 'Usta', elo: '~2400', desc: 'Tam Stockfish gücü', skill: 20, depth: 13 },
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
  private queue: Promise<unknown> = Promise.resolve();

  async init(signal?: AbortSignal): Promise<void> {
    if (this.ready && this.worker) return;
    if (signal?.aborted) throw new DOMException('İptal edildi', 'AbortError');
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        const url = await resolveStockfishUrl();
        if (signal?.aborted) throw new DOMException('İptal edildi', 'AbortError');

        this.worker = new Worker(url);
        await this.sendAndWait('uci', 'uciok', signal);
        this.worker.postMessage('setoption name Threads value 1');
        this.worker.postMessage('setoption name Hash value 32');
        this.worker.postMessage('setoption name Skill Level value 20');
        await this.sendAndWait('isready', 'readyok', signal);
        this.currentSkill = 20;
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
      if (!worker) return reject(new Error('Stockfish başlatılamadı'));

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
        reject(new Error(err.message || 'Stockfish yükleme hatası'));
      };
      const onAbort = () => {
        cleanup();
        reject(new DOMException('İptal edildi', 'AbortError'));
      };

      worker.addEventListener('message', onMsg);
      worker.addEventListener('error', onErr);
      signal?.addEventListener('abort', onAbort, { once: true });
      worker.postMessage(cmd);
    });
  }

  private setSkill(skill: number) {
    if (!this.worker || this.currentSkill === skill) return;
    this.worker.postMessage(`setoption name Skill Level value ${skill}`);
    this.currentSkill = skill;
  }

  async evaluateFen(fen: string, depth = 12, signal?: AbortSignal): Promise<EngineEval> {
    if (signal?.aborted) throw new DOMException('İptal edildi', 'AbortError');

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
      if (signal?.aborted) throw new DOMException('İptal edildi', 'AbortError');
      if (!this.ready || !this.worker) {
        await this.init(signal);
      }
      this.setSkill(20);
      return this.runSearch(fen, depth, signal);
    });
  }

  async getBotMove(
    fen: string,
    difficulty: BotDifficulty,
    signal?: AbortSignal
  ): Promise<string> {
    if (signal?.aborted) throw new DOMException('İptal edildi', 'AbortError');

    const ev = await this.enqueue(async () => {
      if (signal?.aborted) throw new DOMException('İptal edildi', 'AbortError');
      if (!this.ready || !this.worker) {
        await this.init(signal);
      }
      const cfg = BOT_LEVELS.find((b) => b.id === difficulty) ?? BOT_LEVELS[2];
      this.setSkill(cfg.skill);
      return this.runSearch(fen, cfg.depth, signal);
    });

    if (ev.bestMove) return ev.bestMove;

    const chess = new Chess(fen);
    const first = chess.moves({ verbose: true })[0];
    return first ? `${first.from}${first.to}${first.promotion ?? ''}` : '';
  }

  /**
   * UCI araması çalıştırır. İptal sinyali geldiğinde WASM worker'ı öldürmek yerine
   * UCI 'stop' komutu gönderir ve 'bestmove' gelene kadar kuyruğu temiz tutar;
   * böylece sıcak WASM örneği ve 32 MB Hash tablosu korunur.
   */
  private runSearch(fen: string, depth: number, signal?: AbortSignal): Promise<EngineEval> {
    return new Promise((resolve, reject) => {
      const worker = this.worker;
      if (!worker) return reject(new Error('Stockfish hazır değil'));
      if (signal?.aborted) return reject(new DOMException('İptal edildi', 'AbortError'));

      const turn = fen.split(' ')[1] === 'b' ? 'b' : 'w';
      const sign = turn === 'w' ? 1 : -1;
      const latest: EngineEval = { bestMove: '', pvUci: [], depth: 0, cp: 0 };
      let hasExactScore = false;
      let aborted = false;

      const cleanup = () => {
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
            reject(new DOMException('İptal edildi', 'AbortError'));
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
        reject(new Error(err.message || 'Stockfish analiz hatası'));
      };

      const onAbort = () => {
        aborted = true;
        try {
          worker.postMessage('stop');
        } catch {
          cleanup();
          reject(new DOMException('İptal edildi', 'AbortError'));
        }
      };

      worker.addEventListener('message', onMsg);
      worker.addEventListener('error', onErr);
      signal?.addEventListener('abort', onAbort, { once: true });
      worker.postMessage(`position fen ${fen}`);
      worker.postMessage(`go depth ${depth}`);
    });
  }

  terminate() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
    this.initPromise = null;
    this.currentSkill = 20;
  }
}
