import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Chess, type Move } from 'chess.js';
import { X } from 'lucide-react';
import { StockfishClient, type EngineEval } from '../../engine/stockfish';
import { useI18n } from '../../i18n';
import { compareMoves, continuation, playerScore, stepNote, type AnalysisStep } from '../../utils/mistakeAnalysis';
import { Board } from '../Board';
import './lessonDesk.css';

interface Props {
  attempted: Move;
  expected?: Move;
  example?: AnalysisStep[];
  correction?: AnalysisStep[];
  close: () => void;
}

export function MistakeDialog(props: Props) {
  const { attempted, expected, example, correction, close } = props;
  const en = useI18n().lang === 'en';
  const ref = useRef<HTMLDialogElement>(null);
  const [other, switchLine] = useState(false);
  const [ply, seek] = useState(1);
  const [result, setResult] = useState<{ tried: EngineEval; better?: Move; comparison?: EngineEval }>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    const client = new StockfishClient();
    const controller = new AbortController();
    const { signal } = controller;
    const timeout = setTimeout(() => {
      controller.abort();
      client.terminate();
      setFailed(true);
    }, 18000);
    async function calculate() {
      const tried = await client.evaluateFen(attempted.after, 14, signal);
      if (signal.aborted) return;
      setResult({ tried });
      let better = expected;
      if (!better) {
        const root = await client.evaluateFen(attempted.before, 14, signal);
        better = new Chess(attempted.before).move(root.bestMove);
      }
      if (better.lan === attempted.lan) return;
      const comparison = await client.evaluateFen(better.after, 14, signal);
      if (!signal.aborted) setResult({ tried, better, comparison });
    }
    calculate().catch(() => { if (!signal.aborted) setFailed(true); }).finally(() => {
      clearTimeout(timeout);
      client.terminate();
    });
    return () => {
      controller.abort();
      clearTimeout(timeout);
      client.terminate();
    };
  }, [attempted.before, attempted.lan, expected?.lan]);

  const better = expected ?? result?.better;
  const move = other && better ? better : attempted;
  const ev = other ? result?.comparison : result?.tried;
  const authored = other ? correction : example;
  const steps = continuation(move, authored, ev);
  const current = steps[ply - 1];
  const last = current?.move;
  const side = attempted.color;
  function show(branch: boolean) {
    switchLine(branch);
    seek(1);
  }
  const label = en ? 'Compare moves' : 'Hamleleri karşılaştır';
  const comparison = result?.comparison && compareMoves(result.tried, result.comparison, side, en);
  return createPortal(
    <dialog className="lesson-desk p-3 sm:p-5" ref={ref} aria-label={label}
      onKeyDown={e => e.stopPropagation()} onCancel={e => { e.stopPropagation(); e.preventDefault(); close(); }}>
      <div className="flex items-center justify-between mb-2">
        <h2 className="baslik-bolum">{label}</h2>
        <button className="btn btn-ikincil" aria-label={en ? 'Close' : 'Kapat'} onClick={close}><X size={18} /></button>
      </div>
      <div className="lesson-workspace">
        <div className="lesson-diagram">
          <Board className="max-w-full" viewOnly blindfold="off" fen={last?.after ?? attempted.before}
            orientation={side === 'w' ? 'white' : 'black'}
            lastMove={last && [last.from, last.to]}
            arrows={last ? [{ orig: last.from, dest: last.to, brush: other ? 'green' : 'blue' }] : []} />
        </div>
        <section className="kart p-3 space-y-3 text-sm leading-relaxed">
          <div className="choice-bar" role="group" aria-label={label}>
            <button aria-pressed={!other} onClick={() => show(false)}>
              {en ? 'Your move' : 'Senin hamlen'} · {attempted.san}
            </button>
            {better && <button aria-pressed={other} onClick={() => show(true)}>
              {expected ? (en ? 'Example' : 'Örnek') : 'Stockfish'} · {better.san}
            </button>}
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-ikincil" disabled={!ply} onClick={() => seek(ply - 1)}>
              {en ? 'Back' : 'Geri'}
            </button>
            <button className="btn btn-ana" disabled={ply >= steps.length} onClick={() => seek(ply + 1)}>
              {ply === 1 ? (en ? 'Play the reply' : 'Yanıtı oynat') : (en ? 'Next move' : 'Sonraki hamle')}
            </button>
            <button className="btn btn-ikincil" onClick={close}>{en ? 'Return to practice' : 'Alıştırmaya dön'}</button>
          </div>
          <nav className="lesson-moves" aria-label={en ? 'Continuation' : 'Devam yolu'}>
            <button aria-current={ply === 0 ? 'step' : undefined} onClick={() => seek(0)}>{en ? 'Start' : 'Başlangıç'}</button>
            {steps.map(({move:m}, i) => <button key={i} aria-current={ply === i+1 ? 'step' : undefined}
              onClick={() => seek(i+1)}>{m.color === 'w' || !i ? m.before.split(' ')[5] + (m.color === 'w' ? '.' : '…') : ''}{m.san}</button>)}
          </nav>
          <p aria-live="polite" className="bg-yuzey-2 p-3 rounded-xl">
            {current ? <><b>{last?.san}</b> · {stepNote(current,en)}</> :
              en ? 'Which square will be left undefended?' : 'Hamleden sonra hangi kare savunmasız kalacak?'}
          </p>
          {steps.length > 1 && <span className="ust-etiket">
            {authored && authored.length > 1 ? (en ? 'Lesson line' : 'Ders varyantı') : ev?.pvUci.length ? (en ? 'Stockfish line' : 'Stockfish varyantı') : (en ? 'Legal reply' : 'Yasal yanıt')}
          </span>}
          <div role="status" className="text-metin-soluk space-y-1">
            {result && <p><strong>Stockfish · {en ? 'Your perspective' : 'Senin açından'}</strong><br />
              {attempted.san} {playerScore(result.tried,side,en)}
              {better && result.comparison && <> · {better.san} {playerScore(result.comparison,side,en)}</>}
            </p>}
            {comparison && <p>{comparison}</p>}
            {failed ? <p>{en ? 'Analysis unavailable. You can still replay the available moves.' : 'Analiz tamamlanamadı. Mevcut hamleleri yine de izleyebilirsin.'}</p>
              : !result ? (en ? 'Calculating…' : 'Hesaplanıyor…')
              : <p className="text-xs">{en ? 'Local estimate at depth 14. Positive scores favour you.' : 'Yerel motor tahmini, derinlik 14. Artı değerler senin lehine.'}</p>}
          </div>
        </section>
      </div>
    </dialog>, document.body);
}
