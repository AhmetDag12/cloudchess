import { StudyArt } from './StudyArt';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { BookmarkPlus, Check, ChevronLeft, ChevronRight, ShieldCheck } from 'lucide-react';
import type { Key } from '@lichess-org/chessground/types';
import { soundEngine } from '../audio/sounds';
import { traps } from '../data/openingTraps';
import { useI18n } from '../i18n';
import type { BoardTheme } from '../storage/settings';
import { notation } from '../utils/openingStudy';
import {
  countTrapsByGroup,
  filterTraps,
  type TrapOpeningGroup,
  type TrapSideFilter,
} from '../utils/trapFilter';
import { Board } from './Board';

const STUDIED_KEY = 'cloudchess_traps_studied_v1';

function loadStudiedTraps(): Set<string> {
  try {
    const raw = window.localStorage.getItem(STUDIED_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === 'string'));
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

function saveStudiedTraps(set: ReadonlySet<string>): void {
  try {
    window.localStorage.setItem(STUDIED_KEY, JSON.stringify([...set]));
  } catch {
    // ignore storage errors
  }
}

interface OpeningDecisionsProps {
  select: (line: string) => void;
  theme?: BoardTheme;
  onSaveDefense?: (moves: string[], defender: 'w' | 'b', title: string) => Promise<number> | number;
}

export function OpeningDecisions({ select, theme, onSaveDefense }: OpeningDecisionsProps) {
  const en = useI18n().lang === 'en';
  const [group, setGroup] = useState<TrapOpeningGroup>('all');
  const [side, setSide] = useState<TrapSideFilter>('all');
  const [onlyUnstudied, setOnlyUnstudied] = useState(false);
  const [studied, setStudied] = useState<Set<string>>(() => loadStudiedTraps());
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [branch, setBranch] = useState(0);
  const [quizActive, setQuizActive] = useState(false);
  const [quizState, setQuizState] = useState<'idle' | 'replying' | 'solved' | 'trapped' | 'other'>('idle');
  const [quizStep, setQuizStep] = useState(0);
  const [quizFen, setQuizFen] = useState<string | null>(null);
  const [quizLastMove, setQuizLastMove] = useState<[Key, Key] | undefined>(undefined);
  const [quizWrongSan, setQuizWrongSan] = useState('');
  const [quizReset, setQuizReset] = useState(0);
  const [savedNotice, setSavedNotice] = useState(false);
  const replyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current) window.clearTimeout(replyTimerRef.current);
    };
  }, []);

  const groupCounts = useMemo(() => countTrapsByGroup(traps), []);
  const filtered = useMemo(
    () => filterTraps(traps, group, side, studied, onlyUnstudied),
    [group, side, studied, onlyUnstudied]
  );

  const activePos = useMemo(() => {
    const idx = filtered.findIndex((item) => item.index === selectedIdx);
    return idx >= 0 ? idx : 0;
  }, [filtered, selectedIdx]);
  const activeItem = filtered[activePos] ?? null;

  const studiedCount = useMemo(
    () => traps.filter((item) => studied.has(item[1])).length,
    [studied]
  );

  const decisionMeta = useMemo(() => {
    if (!activeItem) return null;
    const chess = new Chess();
    let last: { from: Key; to: Key } | undefined;
    for (const san of activeItem.trap[2].split(/\s+/).filter(Boolean)) {
      const m = chess.move(san);
      if (m) last = { from: m.from as Key, to: m.to as Key };
    }
    const baseFen = chess.fen();
    const badMoves = activeItem.trap[3].split(/\s+/).filter(Boolean);
    const safeMoves = activeItem.trap[4].split(/\s+/).filter(Boolean);
    const probeBad = new Chess(baseFen);
    const badFirst = badMoves[0] ? probeBad.move(badMoves[0]) : null;
    const probeSafe = new Chess(baseFen);
    const safeSeq: Array<{ lan: string; san: string; from: Key; to: Key; before: string; after: string }> = [];
    for (const san of safeMoves) {
      try {
        const m = probeSafe.move(san);
        if (!m) break;
        safeSeq.push({
          lan: m.lan,
          san: m.san,
          from: m.from as Key,
          to: m.to as Key,
          before: m.before,
          after: m.after,
        });
      } catch {
        break;
      }
    }
    // Keep odd number of plies so the quiz ends on the defender's own move (1, 3, or 5 plies).
    if (safeSeq.length > 1 && safeSeq.length % 2 === 0) {
      safeSeq.pop();
    }
    return {
      baseFen,
      last,
      badMoves,
      safeMoves,
      safeSeq,
      totalUserSteps: Math.max(1, Math.ceil(safeSeq.length / 2)),
      badUci: badFirst?.lan ?? '',
      safeUci: safeSeq[0]?.lan ?? '',
      safeSan: safeSeq[0]?.san ?? safeMoves[0] ?? '',
    };
  }, [activeItem]);

  const markStudied = (trapEnKey: string) => {
    setStudied((prev) => {
      if (prev.has(trapEnKey)) return prev;
      const next = new Set(prev);
      next.add(trapEnKey);
      saveStudiedTraps(next);
      return next;
    });
  };

  const resetQuiz = () => {
    if (replyTimerRef.current) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setQuizState('idle');
    setQuizStep(0);
    setQuizFen(null);
    setQuizLastMove(undefined);
    setQuizWrongSan('');
    setQuizReset((n) => n + 1);
    setSavedNotice(false);
  };

  const resetFilters = () => {
    setGroup('all');
    setSide('all');
    setOnlyUnstudied(false);
    setBranch(0);
    resetQuiz();
  };

  const stepTrap = (delta: number) => {
    if (filtered.length <= 1) return;
    const nextPos = (activePos + delta + filtered.length) % filtered.length;
    const target = filtered[nextPos];
    if (target) {
      setSelectedIdx(target.index);
      setBranch(0);
      resetQuiz();
    }
  };

  const handleQuizMove = (from: string, to: string) => {
    if (!activeItem || !decisionMeta || quizState === 'solved' || quizState === 'replying') return;
    const expectedIdx = quizStep * 2;
    const expected = decisionMeta.safeSeq[expectedIdx];
    const currentBoardFen = quizFen ?? decisionMeta.baseFen;
    if (!expected) return;

    const probe = new Chess(currentBoardFen);
    let moved;
    try {
      moved = probe.move({ from, to, promotion: 'q' });
    } catch {
      setQuizReset((n) => n + 1);
      return;
    }
    if (moved.lan === expected.lan) {
      const oppReply = decisionMeta.safeSeq[expectedIdx + 1];
      const nextUser = decisionMeta.safeSeq[expectedIdx + 2];
      setQuizFen(moved.after);
      setQuizLastMove([moved.from as Key, moved.to as Key]);
      setQuizWrongSan('');
      if (oppReply && nextUser) {
        soundEngine.playForMove(moved, probe.isCheck());
        setQuizState('replying');
        replyTimerRef.current = window.setTimeout(() => {
          replyTimerRef.current = null;
          setQuizFen(oppReply.after);
          setQuizLastMove([oppReply.from, oppReply.to]);
          setQuizStep((s) => s + 1);
          setQuizState('idle');
          setQuizReset((n) => n + 1);
        }, 380);
      } else {
        soundEngine.play('solved');
        setQuizState('solved');
        markStudied(activeItem.trap[1]);
      }
    } else if (quizStep === 0 && moved.lan === decisionMeta.badUci) {
      soundEngine.play('wrong');
      setQuizState('trapped');
      setQuizWrongSan(moved.san);
      setQuizReset((n) => n + 1);
    } else {
      soundEngine.play('wrong');
      setQuizState('other');
      setQuizWrongSan(moved.san);
      setQuizReset((n) => n + 1);
    }
  };

  const groupTabs: { id: TrapOpeningGroup; label: string }[] = [
    { id: 'all', label: en ? 'All' : 'Tümü' },
    { id: 'e4', label: '1.e4' },
    { id: 'd4', label: '1.d4' },
    { id: 'other', label: en ? 'Other' : 'Diğer' },
  ];

  const sideTabs: { id: TrapSideFilter; label: string }[] = [
    { id: 'all', label: en ? 'Both sides' : 'İki taraf' },
    { id: 'w', label: en ? 'White defends' : 'Beyaz savunur' },
    { id: 'b', label: en ? 'Black defends' : 'Siyah savunur' },
  ];

  return (
    <details className="study-banner kart text-xs p-3">
      <summary className="font-bold text-sm cursor-pointer text-metin flex items-center gap-2">
        <StudyArt scene="openings"/>
        <span className="flex-1">
          {en ? 'Opening traps and defenses' : 'Açılış tuzakları ve savunmalar'}
        </span>
        <span className="font-mono text-[11px] font-semibold text-metin-soluk">
          {studiedCount}/{traps.length}
        </span>
      </summary>

      <div className="mt-3 space-y-2">
        {/* Opening group pills */}
        <div className="flex flex-wrap gap-1" role="group" aria-label={en ? 'Trap opening group' : 'Tuzak açılış grubu'}>
          {groupTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={group === tab.id}
              onClick={() => {
                setGroup(tab.id);
                setBranch(0);
                resetQuiz();
              }}
              className={`px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                group === tab.id
                  ? 'bg-ana/15 border-ana text-ana'
                  : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
              }`}
            >
              {tab.label} ({groupCounts[tab.id]})
            </button>
          ))}
        </div>

        {/* Defender side & unstudied toggle */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap gap-1" role="group" aria-label={en ? 'Defending side' : 'Savunan taraf'}>
            {sideTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={side === tab.id}
                onClick={() => {
                  setSide(tab.id);
                  setBranch(0);
                  resetQuiz();
                }}
                className={`px-2 py-1 rounded-lg border text-[10px] font-medium transition-colors ${
                  side === tab.id
                    ? 'bg-safran/20 border-safran/60 text-safran font-semibold'
                    : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-pressed={onlyUnstudied}
            onClick={() => {
              setOnlyUnstudied((v) => !v);
              setBranch(0);
              resetQuiz();
            }}
            className={`px-2 py-1 rounded-lg border text-[10px] font-semibold transition-colors ${
              onlyUnstudied
                ? 'bg-ana text-ana-ustu border-ana'
                : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
            }`}
          >
            {en ? 'Unstudied' : 'Kalanlar'}
          </button>
        </div>

        {activeItem && decisionMeta ? (
          <>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={filtered.length <= 1}
                onClick={() => stepTrap(-1)}
                aria-label={en ? 'Previous trap' : 'Önceki tuzak'}
                className="p-2 min-h-10 rounded-lg bg-zemin border border-cizgi text-metin hover:border-ana/60 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <select
                className="p-2 flex-1 min-w-0 min-h-10 font-bold rounded-lg bg-zemin border border-cizgi text-metin"
                value={activeItem.index}
                aria-label={en ? 'Choose a trap' : 'Tuzak seç'}
                onChange={(e) => {
                  setSelectedIdx(Number(e.target.value));
                  setBranch(0);
                  resetQuiz();
                }}
              >
                {filtered.map((item) => {
                  const isDone = studied.has(item.trap[1]);
                  return (
                    <option key={item.trap[1]} value={item.index}>
                      {isDone ? '✓ ' : ''}
                      {item.trap[en ? 1 : 0]} ({item.defender === 'w' ? (en ? 'W' : 'B') : (en ? 'B' : 'S')})
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                disabled={filtered.length <= 1}
                onClick={() => stepTrap(1)}
                aria-label={en ? 'Next trap' : 'Sonraki tuzak'}
                className="p-2 min-h-10 rounded-lg bg-zemin border border-cizgi text-metin hover:border-ana/60 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-mono">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-yuzey-2 border border-cizgi text-metin-soluk">
                  {activeItem.group === 'other' ? (en ? 'Other' : 'Diğer') : `1.${activeItem.group}`}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-yuzey-2 border border-cizgi text-metin-soluk">
                  {activeItem.defender === 'w'
                    ? en ? 'White to defend' : 'Beyaz savunuyor'
                    : en ? 'Black to defend' : 'Siyah savunuyor'}
                </span>
                {studied.has(activeItem.trap[1]) && (
                  <span className="px-1.5 py-0.5 rounded bg-ana/15 border border-ana/40 text-ana font-semibold">
                    {en ? 'Studied' : 'Çalışıldı'}
                  </span>
                )}
              </div>
              <button
                type="button"
                aria-pressed={quizActive}
                onClick={() => {
                  setQuizActive((v) => !v);
                  resetQuiz();
                }}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-sans font-semibold transition-colors ${
                  quizActive
                    ? 'bg-ana text-ana-ustu border-ana'
                    : 'bg-yuzey-2 border-cizgi text-ana hover:border-ana/60'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {quizActive
                  ? (en ? 'Close test' : 'Testi kapat')
                  : (en ? 'Test yourself' : 'Kendini test et')}
              </button>
            </div>

            {quizActive ? (
              <div className="rounded-xl bg-zemin border border-cizgi p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-metin">
                  <span>
                    {activeItem.defender === 'w'
                      ? (en ? 'White to move — play the defense:' : 'Beyaz oynar — savunmayı oyna:')
                      : (en ? 'Black to move — play the defense:' : 'Siyah oynar — savunmayı oyna:')}
                  </span>
                  {decisionMeta.totalUserSteps > 1 && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-ana/15 text-ana shrink-0">
                      {en ? 'Step' : 'Adım'} {Math.min(quizStep + 1, decisionMeta.totalUserSteps)}/{decisionMeta.totalUserSteps}
                    </span>
                  )}
                </div>
                <div className="aspect-square w-full max-w-64 mx-auto">
                  <Board
                    fill
                    theme={theme}
                    fen={quizFen ?? decisionMeta.baseFen}
                    orientation={activeItem.defender === 'w' ? 'white' : 'black'}
                    movableColor={
                      quizState === 'solved' || quizState === 'replying'
                        ? undefined
                        : activeItem.defender === 'w'
                          ? 'white'
                          : 'black'
                    }
                    lastMove={quizLastMove ?? (decisionMeta.last ? [decisionMeta.last.from, decisionMeta.last.to] : undefined)}
                    resetSignal={quizReset}
                    onMove={handleQuizMove}
                  />
                </div>
                {quizState === 'trapped' && (
                  <div role="status" className="p-2 rounded-lg bg-tehlike/15 border border-tehlike/40 text-tehlike space-y-1">
                    <strong>
                      {en ? `You fell into the trap (${quizWrongSan})!` : `Tuzağa düştün (${quizWrongSan})!`}
                    </strong>
                    <p className="text-metin-soluk font-mono text-[11px]">
                      {en ? 'Refutation' : 'Çürütme'}: {notation([...activeItem.trap[2].split(' '), ...decisionMeta.badMoves])}
                    </p>
                  </div>
                )}
                {quizState === 'other' && (
                  <div role="status" className="p-2 rounded-lg bg-safran/15 border border-safran/40 text-safran">
                    {en
                      ? `${quizWrongSan} isn't the recommended defense. Try again!`
                      : `${quizWrongSan} önerilen savunma değil. Tekrar dene!`}
                  </div>
                )}
                {quizState === 'solved' && (
                  <div role="status" className="p-2 rounded-lg bg-ana/15 border border-ana/40 text-ana space-y-1">
                    <strong>
                      ✓ {decisionMeta.safeSan} — {en ? 'Trap avoided!' : 'Tuzaktan kurtuldun!'}
                    </strong>
                    <p className="text-metin-soluk">{activeItem.trap[en ? 6 : 5]}</p>
                  </div>
                )}
              </div>
            ) : (
              <>
                <p className="font-mono leading-relaxed text-metin">
                  {notation(activeItem.trap[2].split(' '))}
                </p>
                <p className="leading-relaxed text-metin-soluk">
                  {activeItem.trap[en ? 6 : 5]}
                </p>
              </>
            )}

            <div className="grid grid-cols-3 gap-1">
              {(en ? ['Position', 'Trap', 'Defense'] : ['Konum', 'Tuzak', 'Savunma']).map((label, j) => (
                <button
                  key={j}
                  type="button"
                  className="min-h-10 font-bold rounded-lg bg-zemin border border-cizgi text-metin aria-pressed:border-ana aria-pressed:text-ana transition-colors"
                  aria-pressed={branch === j}
                  onClick={() => {
                    setBranch(j);
                    if (j === 2) markStudied(activeItem.trap[1]);
                    select(activeItem.trap[2] + (j ? ' ' + activeItem.trap[2 + j] : ''));
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            {!!branch && (
              <p className="font-mono text-ana text-[11px]">
                {notation([...activeItem.trap[2].split(' '), ...activeItem.trap[2 + branch].split(' ')])}
              </p>
            )}
            {onSaveDefense && (
              <button
                type="button"
                onClick={async () => {
                  const fullSans = [...activeItem.trap[2].split(' '), ...decisionMeta.safeMoves];
                  await onSaveDefense(fullSans, activeItem.defender, activeItem.trap[en ? 1 : 0]);
                  setSavedNotice(true);
                }}
                className="w-full py-1.5 px-2.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/60 text-ana font-semibold inline-flex items-center justify-center gap-1.5"
              >
                {savedNotice ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                {savedNotice
                  ? (en ? 'Defense saved to repertoire' : 'Savunma repertuvara kaydedildi')
                  : (en ? 'Save defense to repertoire' : 'Savunmayı repertuvara kaydet')}
              </button>
            )}
          </>
        ) : (
          <div className="py-4 px-3 rounded-lg bg-zemin border border-cizgi text-center space-y-2">
            <p className="text-metin-soluk">
              {en ? 'No traps match the current filter.' : 'Seçili filtreye uyan tuzak yok.'}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-3 py-1.5 rounded-lg bg-ana/15 border border-ana/40 text-ana font-semibold text-[11px]"
            >
              {en ? 'Reset filters' : 'Filtreleri sıfırla'}
            </button>
          </div>
        )}
      </div>
    </details>
  );
}
