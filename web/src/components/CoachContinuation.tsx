import { useEffect, useMemo, useState } from 'react';
import { BookmarkPlus, Check, ExternalLink } from 'lucide-react';
import { traps } from '../data/openingTraps';
import { coachLine } from '../utils/coachLine';
import { getCoachRepliesSync, loadCoachReplies } from '../utils/coachRepliesLoader';
import { moveNote } from '../utils/moveNote';
import type { BoardTheme } from '../storage/settings';
import { Board } from './Board';

type Choice = { san: string; branch?: string };
const button =
  'min-h-10 px-2 rounded-lg bg-yuzey border border-cizgi aria-pressed:border-ana aria-pressed:text-ana disabled:opacity-40';

interface CoachContinuationProps {
  fen: string;
  en: boolean;
  black: boolean;
  theme?: BoardTheme;
  onApplyLine?: (ucis: string[]) => void;
  onSaveLine?: (sans: string[]) => void | Promise<void>;
}

export function CoachContinuation({
  fen,
  en,
  black,
  theme,
  onApplyLine,
  onSaveLine,
}: CoachContinuationProps) {
  const [data, setData] = useState(getCoachRepliesSync);
  useEffect(() => {
    if (data) return;
    let active = true;
    loadCoachReplies()
      .then((loaded) => {
        if (active) setData(loaded);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [data]);

  const key = fen.split(' ', 4).join(' ');
  const sample = data?.replies[key];
  const decisionIdx = data?.decisions[key];
  const trap = decisionIdx !== undefined ? traps[decisionIdx] : undefined;
  const [choice, setChoice] = useState<Choice>();
  const [step, setStep] = useState(0);
  const [savedNotice, setSavedNotice] = useState(false);

  const line = useMemo(
    () => (choice ? coachLine(fen, choice.san, choice.branch, data?.replies) : []),
    [fen, choice, data]
  );
  const m = line[step];
  const why = useMemo(() => m && moveNote(m.before, m.san, m.after, en), [m, en]);

  useEffect(() => {
    setSavedNotice(false);
  }, [choice, step, fen]);

  if (!trap && !sample) return null;
  const number = (n: number) => n.toLocaleString(en ? 'en-US' : 'tr-TR');

  function select(san: string, branch?: string) {
    setStep(0);
    setChoice(choice?.san === san && choice?.branch === branch ? undefined : { san, branch });
  }

  return (
    <div className="space-y-2 text-xs leading-relaxed" data-coach-replies="">
      {trap && (
        <div className="space-y-1.5">
          <strong className="text-safran">{trap[en ? 1 : 0]}</strong>
          <p>{trap[en ? 6 : 5]}</p>
          <div className="flex flex-wrap gap-1.5">
            {[trap[3], trap[4]].map((branch, i) => {
              const san = branch.split(' ')[0];
              return (
                <button
                  type="button"
                  key={branch}
                  className={button}
                  aria-pressed={choice?.branch === branch}
                  onClick={() => select(san, branch)}
                >
                  {i === 0 ? (en ? 'Trap' : 'Tuzak') : en ? 'Alternative' : 'Alternatif'} · {san}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {sample && (
        <div className="space-y-1">
          <p className="text-metin-soluk">
            {en ? 'Frequent replies' : 'Sık yanıtlar'} · {number(sample[0])}{' '}
            {en ? 'games' : 'maç'}
          </p>
          <div className="flex gap-1.5 flex-wrap">
            {sample.slice(1).map((item) => {
              const [san, count] = item as [string, number];
              return (
                <button
                  type="button"
                  className={button}
                  key={san}
                  aria-pressed={choice?.san === san && !choice.branch}
                  onClick={() => select(san)}
                >
                  <strong>{san}</strong> ·{' '}
                  {(count / sample[0]).toLocaleString(en ? 'en-US' : 'tr-TR', {
                    style: 'percent',
                    maximumFractionDigits: 1,
                  })}
                </button>
              );
            })}
          </div>
          <p className="text-metin-soluk text-[11px]">
            {en
              ? 'Lichess sample · Jan & Sep 2025 · All levels and speeds'
              : 'Lichess örneklemi · Ocak ve Eylül 2025 · Tüm seviyeler ve tempolar'}
          </p>
        </div>
      )}
      {m && (
        <div className="space-y-2 rounded-xl bg-zemin p-2" data-coach-preview="">
          <div className="flex gap-2 items-center justify-between">
            <strong>
              {choice?.branch
                ? en
                  ? 'Example line'
                  : 'Örnek varyant'
                : en
                  ? 'Most frequent follow-ups at each step'
                  : 'Her adımda en sık oynanan devam'}
            </strong>
            <button type="button" className={button} onClick={() => setChoice(undefined)}>
              {en ? 'Close' : 'Kapat'}
            </button>
          </div>
          <div className="aspect-square w-full max-w-64 mx-auto">
            <Board
              fill
              viewOnly
              theme={theme}
              fen={m.after}
              orientation={black ? 'black' : 'white'}
              lastMove={[m.from, m.to]}
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {line.map((move, i) => (
              <button
                key={i}
                type="button"
                className={button}
                aria-pressed={i === step}
                onClick={() => setStep(i)}
              >
                {move.before.split(' ')[5]}
                {move.color === 'w' ? '.' : '…'} {move.san}
              </button>
            ))}
          </div>
          {why && <p role="status">{why}</p>}
          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              className={button}
              disabled={!step}
              onClick={() => setStep(step - 1)}
            >
              ← {en ? 'Back' : 'Geri'}
            </button>
            <span>
              {step + 1} / {line.length}
            </span>
            <button
              type="button"
              className={button}
              disabled={step + 1 === line.length}
              onClick={() => setStep(step + 1)}
            >
              {en ? 'Next' : 'İleri'} →
            </button>
          </div>
          {(onApplyLine || onSaveLine) && (
            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-cizgi">
              {onApplyLine && (
                <button
                  type="button"
                  data-coach-apply=""
                  className={`${button} flex-1 inline-flex items-center justify-center gap-1.5 font-semibold text-ana border-ana/40 hover:border-ana`}
                  onClick={() => {
                    const ucis = line
                      .slice(0, step + 1)
                      .map((mv) => mv.from + mv.to + (mv.promotion || ''));
                    setChoice(undefined);
                    onApplyLine(ucis);
                  }}
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  <span>{en ? 'Open on main board' : 'Ana tahtada incele'}</span>
                </button>
              )}
              {onSaveLine && (
                <button
                  type="button"
                  data-coach-save=""
                  className={`${button} flex-1 inline-flex items-center justify-center gap-1.5 font-semibold`}
                  onClick={() => {
                    const sans = line.slice(0, step + 1).map((mv) => mv.san);
                    void Promise.resolve(onSaveLine(sans)).then(() => setSavedNotice(true));
                  }}
                >
                  {savedNotice ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-ana shrink-0" />
                      <span className="text-ana">{en ? 'Saved' : 'Kaydedildi'}</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-3.5 h-3.5 text-safran shrink-0" />
                      <span>{en ? 'Save to repertoire' : 'Repertuvara ekle'}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
