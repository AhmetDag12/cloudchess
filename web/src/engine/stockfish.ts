export interface EngineEval {
  cp?: number;
  mate?: number;
  bestMove: string;
  depth: number;
}

async function resolveStockfishUrl(): Promise<string> {
  if (import.meta.env.VITE_STOCKFISH_URL) {
    return import.meta.env.VITE_STOCKFISH_URL;
  }
  try {
    const res = await fetch('/stockfish/manifest.json');
    if (res.ok) {
      const data = (await res.json()) as { script?: string };
      if (data.script) return data.script;
    }
  } catch {
    // manifest yoksa varsayilana dus
  }
  return '/stockfish/stockfish-16.1-lite-single.js';
}

export class StockfishClient {
  private worker: Worker | null = null;
  private ready = false;

  async init(): Promise<void> {
    if (this.ready) return;
    const url = await resolveStockfishUrl();
    this.worker = new Worker(url);
    await this.sendAndWait('uci', 'uciok');
    this.worker.postMessage('setoption name Threads value 1');
    this.worker.postMessage('setoption name Hash value 32');
    await this.sendAndWait('isready', 'readyok');
    this.ready = true;
  }

  private sendAndWait(cmd: string, token: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const worker = this.worker;
      if (!worker) return reject(new Error('Stockfish worker baslatilamadi'));
      const onMsg = (e: MessageEvent<string>) => {
        if (typeof e.data === 'string' && e.data.includes(token)) {
          worker.removeEventListener('message', onMsg);
          resolve();
        }
      };
      worker.addEventListener('message', onMsg);
      worker.postMessage(cmd);
    });
  }

  evaluateFen(fen: string, depth = 12): Promise<EngineEval> {
    return new Promise((resolve, reject) => {
      const worker = this.worker;
      if (!worker) return reject(new Error('Stockfish hazir degil'));

      const turn = fen.split(' ')[1];
      const sign = turn === 'w' ? 1 : -1;
      const latest: EngineEval = { bestMove: '', depth: 0, cp: 0 };

      const onMsg = (e: MessageEvent<string>) => {
        const line = e.data;
        if (typeof line !== 'string') return;

        if (line.startsWith('info depth')) {
          const depthMatch = line.match(/depth (\d+)/);
          const cpMatch = line.match(/score cp (-?\d+)/);
          const mateMatch = line.match(/score mate (-?\d+)/);
          const pvMatch = line.match(/ pv ([a-h][1-8][a-h][1-8][qrbn]?)/);

          if (depthMatch) latest.depth = Number(depthMatch[1]);
          if (cpMatch) {
            latest.cp = Number(cpMatch[1]) * sign;
            latest.mate = undefined;
          } else if (mateMatch) {
            latest.mate = Number(mateMatch[1]) * sign;
            latest.cp = undefined;
          }
          if (pvMatch) latest.bestMove = pvMatch[1];
        }

        if (line.startsWith('bestmove')) {
          const best = line.split(' ')[1];
          if (best && best !== '(none)') latest.bestMove = best;
          worker.removeEventListener('message', onMsg);
          resolve(latest);
        }
      };

      worker.addEventListener('message', onMsg);
      worker.postMessage(`position fen ${fen}`);
      worker.postMessage(`go depth ${depth}`);
    });
  }

  terminate() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
  }
}
