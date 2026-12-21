import { StudyArt } from './StudyArt';
import { useMemo, useState } from 'react';
import { traps } from '../data/openingTraps';
import { useI18n } from '../i18n';
import { notation } from '../utils/openingStudy';
import {
  countTrapsByGroup,
  filterTraps,
  type TrapOpeningGroup,
  type TrapSideFilter,
} from '../utils/trapFilter';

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

export function OpeningDecisions({ select }: { select: (line: string) => void }) {
  const en = useI18n().lang === 'en';
  const [group, setGroup] = useState<TrapOpeningGroup>('all');
  const [side, setSide] = useState<TrapSideFilter>('all');
  const [onlyUnstudied, setOnlyUnstudied] = useState(false);
  const [studied, setStudied] = useState<Set<string>>(() => loadStudiedTraps());
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [branch, setBranch] = useState(0);

  const groupCounts = useMemo(() => countTrapsByGroup(traps), []);
  const filtered = useMemo(
    () => filterTraps(traps, group, side, studied, onlyUnstudied),
    [group, side, studied, onlyUnstudied]
  );

  const activeItem =
    filtered.find((item) => item.index === selectedIdx) ?? filtered[0] ?? null;
  const studiedCount = useMemo(
    () => traps.filter((item) => studied.has(item[1])).length,
    [studied]
  );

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

        {activeItem ? (
          <>
            <select
              className="p-2 w-full min-h-10 font-bold rounded-lg bg-zemin border border-cizgi text-metin"
              value={activeItem.index}
              aria-label={en ? 'Choose a trap' : 'Tuzak seç'}
              onChange={(e) => {
                setSelectedIdx(Number(e.target.value));
                setBranch(0);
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

            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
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
              <p className="font-mono text-ana">{activeItem.trap[2 + branch]}</p>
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
