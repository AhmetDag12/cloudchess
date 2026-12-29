import { useEffect, useState, useMemo, useRef } from 'react';
import { moveNote } from '../../utils/moveNote';
import { Chess, type Move } from 'chess.js';
import { StockfishClient } from '../../engine/stockfish';
import { exploreNote, exploreLine } from '../../utils/lessonExplore';
import { isLegalPromotion } from '../../utils/chessHelpers';
import { useI18n } from '../../i18n';
import { Board } from '../Board';
import { PromotionModal } from '../PromotionModal';

export function LessonExplore({
  fen,
  initial,
  setup,
  color,
  close,
}: {
  fen: string;
  setup?: string;
  initial?: Move;
  color: 'white' | 'black';
  close: () => void;
}) {
  const en = useI18n().lang === 'en';
  const [history, setHistory] = useState<Move[]>(() => {
    if (!setup) return initial ? [initial] : [];
    const board = new Chess();
    return setup.split(' ').map((san) => board.move(san));
  });
  const [cursor, seek] = useState(setup ? 0 : history.length);
  const [reset, bump] = useState(0);
  const [promo, promote] = useState('');
  const [busy, setBusy] = useState(false);
  const [issue, error] = useState(false);
  const engine = useRef<StockfishClient | null>(null);
  const pending = useRef<AbortController | null>(null);
  const last = history[cursor - 1];
  const pos = last?.after ?? (setup ? new Chess().fen() : fen);
  const board = useMemo(() => new Chess(pos), [pos]);
  const over = board.isGameOver();
  const white = board.turn() === 'w';
  useEffect(
    () => () => {
      pending.current?.abort();
      engine.current?.terminate();
    },
    [],
  );
  function stop() {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
    error(false);
    promote('');
  }
  function navigate(i: number) {
    stop();
    seek(i);
  }
  function play(uci: string) {
    stop();
    const move = new Chess(pos).move(uci);
    setHistory([...history.slice(0, cursor), move]);
    seek(cursor + 1);
  }
  async function suggest() {
    stop();
    const ctrl = new AbortController();
    pending.current = ctrl;
    setBusy(true);
    try {
      const client = (engine.current ??= new StockfishClient());
      const ev = await client.evaluateFen(pos, 13, ctrl.signal);
      if (ctrl.signal.aborted) return;
      const line = exploreLine(pos, ev.pvUci.length ? ev.pvUci : [ev.bestMove]);
      if (!line.length) throw Error();
      setHistory([...history.slice(0, cursor), ...line]);
      seek(cursor + 1);
    } catch {
      if (!ctrl.signal.aborted) error(true);
    } finally {
      if (!ctrl.signal.aborted) setBusy(false);
    }
  }
  return (
    <div className="lesson-workspace">
      <div className="lesson-diagram">
        <Board
          className="max-w-full"
          fen={pos}
          orientation={color}
          blindfold="off"
          movableColor={over ? undefined : white ? 'white' : 'black'}
          viewOnly={over}
          lastMove={last ? [last.from, last.to] : undefined}
          resetSignal={cursor + reset}
          onMove={(from, to) => {
            stop();
            if (isLegalPromotion(pos, from, to)) promote(from + to);
            else play(from + to);
          }}
        />
        {promo && (
          <PromotionModal
            color={board.turn()}
            onCancel={() => {
              promote('');
              bump((n) => n + 1);
            }}
            onSelect={(piece) => play(promo + piece)}
          />
        )}
      </div>
      <section className="kart p-4 text-sm leading-relaxed space-y-3">
        <button className="btn btn-ikincil" onClick={close}>
          {en ? 'Return to decision' : 'Karar konumuna dön'}
        </button>
        <h3 className="baslik-alt">
          {setup
            ? en
              ? 'Opening moves'
              : 'Açılış hamleleri'
            : en
              ? 'Explore a variation'
              : 'Varyant dene'}{' '}
          ·{' '}
          {over
            ? en
              ? 'Game over'
              : 'Oyun bitti'
            : white
              ? en
                ? 'White to move'
                : 'Sıra Beyazda'
              : en
                ? 'Black to move'
                : 'Sıra Siyahta'}
        </h3>
        <p className="text-metin-soluk">
          {en
            ? 'Move either side. Try your reply before consulting Stockfish. This board does not change review dates.'
            : 'İki tarafı da oynayabilirsin. Stockfish’e bakmadan önce kendi cevabını dene. Buradaki hamleler tekrar tarihini değiştirmez.'}
        </p>
        <nav className="lesson-moves" aria-label={en ? 'Variation' : 'Varyant'}>
          <button aria-current={!cursor ? 'step' : undefined} onClick={() => navigate(0)}>
            {en ? 'Start' : 'Başlangıç'}
          </button>
          {history.map((m, i) => (
            <button
              key={i}
              aria-current={cursor === i + 1 ? 'step' : undefined}
              onClick={() => navigate(i + 1)}
            >
              {m.color === 'w' || i === 0 ? m.before.split(' ')[5] + (m.color === 'w' ? '.' : '…') : ''}
              {m.san}
            </button>
          ))}
        </nav>
        {last && (
          <p aria-live="polite" className="p-3 bg-yuzey-2 rounded-xl">
            <b>{last.san}</b> ·{' '}
            {(setup && moveNote(last.before, last.san, last.after, en)) || exploreNote(last, en)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-ikincil" disabled={!cursor} onClick={() => navigate(cursor - 1)}>
            {en ? 'Back' : 'Geri'}
          </button>
          <button
            className="btn btn-ikincil"
            disabled={cursor === history.length}
            onClick={() => navigate(cursor + 1)}
          >
            {en ? 'Forward' : 'İleri'}
          </button>
          {!over && (
            <button disabled={busy || !!promo} className="btn btn-ana" onClick={suggest}>
              {busy
                ? en
                  ? 'Calculating…'
                  : 'Hesaplanıyor…'
                : en
                  ? 'Try Stockfish’s line'
                  : 'Stockfish yanıtını oyna'}
            </button>
          )}
        </div>
        {setup && !cursor && (
          <p>
            {en
              ? 'Use Forward to play through the opening, or select any move in the line.'
              : 'İleri ile açılışı hamle hamle izle veya dizideki bir hamleyi seç.'}
          </p>
        )}
        {issue && (
          <p role="status">
            {en
              ? 'The engine is unavailable. You can still move both sides.'
              : 'Motor yüklenemedi. İki tarafı da kendin oynayabilirsin.'}
          </p>
        )}
      </section>
    </div>
  );
}
