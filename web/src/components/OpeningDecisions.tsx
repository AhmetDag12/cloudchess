import { StudyArt } from './StudyArt';
import { useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { BookmarkPlus, Check, ChevronLeft, ChevronRight, ShieldCheck } from 'lucide-react';
import type { Key } from '@lichess-org/chessground/types';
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

const STUDIED_KEY = 'cloudchess_traps_studied_v1';

export interface TrapQuizPayload {
  trapEnKey: string;
  titleTr: string;
  titleEn: string;
  noteTr: string;
  noteEn: string;
  defender: 'w' | 'b';
  setupSans: string[];
  baseFen: string;
  lastMove?: [Key, Key];
  badUci: string;
  badMoves: string[];
  safeSeq: Array<{ lan: string; san: string; from: Key; to: Key; before: string; after: string }>;
}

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

export function markTrapStudiedInStorage(trapEnKey: string): void {
  const set = loadStudiedTraps();
  if (set.has(trapEnKey)) return;
  set.add(trapEnKey);
  try {
    window.localStorage.setItem(STUDIED_KEY, JSON.stringify([...set]));
  } catch {
    // ignore
  }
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
  activeTrapKey?: string | null;
  onStartTrapQuiz?: (payload: TrapQuizPayload) => void;
  onCloseTrapQuiz?: () => void;
  onSaveDefense?: (moves: string[], defender: 'w' | 'b', title: string) => Promise<number> | number;
}

export function OpeningDecisions({
  select,
  activeTrapKey,
  onStartTrapQuiz,
  onCloseTrapQuiz,
  onSaveDefense,
}: OpeningDecisionsProps) {
  const en = useI18n().lang === 'en';
  const [group, setGroup] = useState<TrapOpeningGroup>('all');
  const [side, setSide] = useState<TrapSideFilter>('all');
  const [onlyUnstudied, setOnlyUnstudied] = useState(false);
  const [studied, setStudied] = useState<Set<string>>(() => loadStudiedTraps());
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [branch, setBranch] = useState(0);
  const [savedNotice, setSavedNotice] = useState(false);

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
    const setupSans = activeItem.trap[2].split(/\s+/).filter(Boolean);
    for (const san of setupSans) {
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
    if (safeSeq.length > 1 && safeSeq.length % 2 === 0) {
      safeSeq.pop();
    }
    return {
      setupSans,
      baseFen,
      last,
      badMoves,
      safeMoves,
      safeSeq,
      badUci: badFirst?.lan ?? '',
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

  const resetFilters = () => {
    setGroup('all');
    setSide('all');
    setOnlyUnstudied(false);
    setBranch(0);
    setSavedNotice(false);
  };

  const stepTrap = (delta: number) => {
    if (filtered.length <= 1) return;
    const nextPos = (activePos + delta + filtered.length) % filtered.length;
    const target = filtered[nextPos];
    if (target) {
      setSelectedIdx(target.index);
      setBranch(0);
      setSavedNotice(false);
    }
  };

  const isQuizOnMainBoard = Boolean(activeItem && activeTrapKey === activeItem.trap[1]);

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
                setSavedNotice(false);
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
                  setSavedNotice(false);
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
                  setSavedNotice(false);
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
              {onStartTrapQuiz && (
                <button
                  type="button"
                  aria-pressed={isQuizOnMainBoard}
                  onClick={() => {
                    if (isQuizOnMainBoard) {
                      onCloseTrapQuiz?.();
                      return;
                    }
                    onStartTrapQuiz({
                      trapEnKey: activeItem.trap[1],
                      titleTr: activeItem.trap[0],
                      titleEn: activeItem.trap[1],
                      noteTr: activeItem.trap[5],
                      noteEn: activeItem.trap[6],
                      defender: activeItem.defender,
                      setupSans: decisionMeta.setupSans,
                      baseFen: decisionMeta.baseFen,
                      lastMove: decisionMeta.last ? [decisionMeta.last.from, decisionMeta.last.to] : undefined,
                      badUci: decisionMeta.badUci,
                      badMoves: decisionMeta.badMoves,
                      safeSeq: decisionMeta.safeSeq,
                    });
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-sans font-semibold transition-colors ${
                    isQuizOnMainBoard
                      ? 'bg-ana text-ana-ustu border-ana'
                      : 'bg-yuzey-2 border-cizgi text-ana hover:border-ana/60'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {isQuizOnMainBoard
                    ? (en ? 'Stop test' : 'Testi kapat')
                    : (en ? 'Test on board' : 'Tahtada test et')}
                </button>
              )}
            </div>

            <p className="font-mono leading-relaxed text-metin">
              {notation(activeItem.trap[2].split(' '))}
            </p>
            <p className="leading-relaxed text-metin-soluk">
              {activeItem.trap[en ? 6 : 5]}
            </p>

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
