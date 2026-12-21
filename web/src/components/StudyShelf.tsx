import { memo, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { Bookmark, ChevronLeft, ChevronRight, History, Play } from 'lucide-react';
import { useI18n } from '../i18n';
import { percent } from '../i18n/language';
import {
  countStarterLinesByGroup,
  filterStarterLines,
  starterLines,
  type StarterLineGroup,
  type StudyLine,
  type WorkoutSide,
} from '../utils/openingWorkout';
import { replayLine, notation } from '../utils/openingStudy';

const Diagram = memo(function Diagram({ moves }: { moves: string }) {
  const fen = replayLine(moves).at(-1)!.fenAfter;
  return (
    <div className="study-diagram" aria-hidden="true">
      {new Chess(fen)
        .board()
        .flat()
        .map(
          (piece, i) =>
            piece && (
              <img
                key={i}
                draggable={false}
                alt=""
                src={'/pieces/merida/' + piece.color + piece.type.toUpperCase() + '.svg'}
                style={{ gridRow: Math.floor(i / 8) + 1, gridColumn: (i % 8) + 1 }}
              />
            )
        )}
    </div>
  );
});

export function StudyShelf({
  studies,
  select,
  star,
}: {
  studies: StudyLine[];
  select: (line: string) => void;
  star: (moves: string) => void;
}) {
  const en = useI18n().lang === 'en';
  const [page, setPage] = useState(0);
  const [mine, setMine] = useState(false);
  const [group, setGroup] = useState<StarterLineGroup>('all');

  const groupCounts = useMemo(() => countStarterLinesByGroup(), []);
  const activeFeatured = useMemo(() => filterStarterLines(group), [group]);
  const practicedStarterCount = useMemo(
    () =>
      starterLines.filter(([, , , , moves]) => {
        const s = studies.find((r) => r.moves === moves);
        return s && (s.white !== undefined || s.black !== undefined);
      }).length,
    [studies]
  );

  const count = Math.max(1, Math.ceil((mine ? studies.length : activeFeatured.length) / 4));
  const idx = Math.min(page, count - 1);

  const groupTabs: { id: StarterLineGroup; label: string }[] = [
    { id: 'all', label: en ? 'All' : 'Tümü' },
    { id: 'e4', label: '1.e4' },
    { id: 'd4', label: '1.d4' },
    { id: 'other', label: en ? 'Other' : 'Diğer' },
  ];

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-1">
        <div className="flex gap-3 text-xs font-bold items-center">
          <button
            type="button"
            aria-pressed={!mine}
            onClick={() => {
              setMine(false);
              setPage(0);
            }}
            className={mine ? 'text-metin-soluk' : ''}
          >
            {en ? 'Featured' : 'Öne çıkanlar'}
            <span className="ml-1 font-mono text-[10px] font-normal text-metin-soluk">
              {practicedStarterCount}/{starterLines.length}
            </span>
          </button>
          <button
            type="button"
            aria-pressed={mine}
            onClick={() => {
              setMine(true);
              setPage(0);
            }}
            className={'inline-flex items-center gap-1 ' + (mine ? 'text-ana' : 'text-metin-soluk')}
          >
            <History size={14} />
            {en ? 'My lines' : 'Varyantlarım'}
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!idx}
            className="shelf-arrow"
            aria-label={en ? 'Previous page' : 'Önceki sayfa'}
            onClick={() => setPage(idx - 1)}
          >
            <ChevronLeft size={15} />
          </button>
          <span className="text-[11px] text-metin-soluk">
            {idx + 1}/{count}
          </span>
          <button
            type="button"
            disabled={idx + 1 >= count}
            className="shelf-arrow"
            aria-label={en ? 'Next page' : 'Sonraki sayfa'}
            onClick={() => setPage(idx + 1)}
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      {!mine && (
        <div
          className="flex flex-wrap gap-1"
          role="group"
          aria-label={en ? 'Opening family filter' : 'Açılış grubu filtresi'}
        >
          {groupTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={group === tab.id}
              onClick={() => {
                setGroup(tab.id);
                setPage(0);
              }}
              className={`px-2 py-0.5 rounded-lg border text-[10px] font-semibold transition-colors ${
                group === tab.id
                  ? 'bg-ana/15 border-ana text-ana'
                  : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
              }`}
            >
              {tab.label} ({groupCounts[tab.id]})
            </button>
          ))}
        </div>
      )}

      {!mine ? (
        <div className="study-grid">
          {activeFeatured.slice(idx * 4, idx * 4 + 4).map(([eco, tr, name, sub, moves]) => {
            const row = studies.find((s) => s.moves === moves);
            const bestScore =
              row?.white !== undefined && row?.black !== undefined
                ? Math.max(row.white, row.black)
                : row?.white ?? row?.black;
            return (
              <button
                key={eco + moves}
                type="button"
                className="study-tile"
                onClick={() => select(moves)}
              >
                <Diagram moves={moves} />
                <span className="min-w-0">
                  <small className="flex items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1">
                      {eco}
                      {row?.starred && <Bookmark size={11} fill="currentColor" />}
                    </span>
                    {bestScore !== undefined && (
                      <span className="font-mono text-[10px] text-ana font-bold">
                        {percent(bestScore)}
                      </span>
                    )}
                  </small>
                  <strong>{en ? name : tr}</strong>
                  <span>{sub}</span>
                </span>
              </button>
            );
          })}
        </div>
      ) : studies.length ? (
        <div className="divide-y divide-cizgi">
          {studies.slice(idx * 4, idx * 4 + 4).map((r) => (
            <div className="flex items-center gap-2" key={r.moves}>
              <button
                type="button"
                className="flex-1 min-w-0 py-2 text-left"
                onClick={() => select(r.moves)}
              >
                <strong className="text-xs block truncate">
                  {notation(r.moves.split(' '))}
                </strong>
                <span className="text-[11px] text-metin-soluk">
                  {en ? 'Best' : 'En iyi'} · {en ? 'White' : 'Beyaz'}{' '}
                  {r.white === undefined ? '—' : percent(r.white)} · {en ? 'Black' : 'Siyah'}{' '}
                  {r.black === undefined ? '—' : percent(r.black)}
                </span>
              </button>
              <button
                type="button"
                aria-label={en ? 'Bookmark' : 'Favori'}
                aria-pressed={r.starred}
                className="studio-icon"
                onClick={() => star(r.moves)}
              >
                <Bookmark size={16} fill={r.starred ? 'currentColor' : 'none'} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-metin-soluk p-3 rounded-lg bg-zemin">
          {en
            ? 'Bookmark a line or finish a practice run to see it here.'
            : 'Bir varyantı favorilere eklediğinde veya çalışmayı bitirdiğinde burada görebilirsin.'}
        </p>
      )}
    </section>
  );
}

export function WorkoutBar({
  study,
  canBlack,
  star,
  start,
}: {
  study?: StudyLine;
  canBlack: boolean;
  star: () => void;
  start: (side: WorkoutSide) => void;
}) {
  const en = useI18n().lang === 'en';
  const [choice, setChoice] = useState<WorkoutSide>('w');
  const side = canBlack ? choice : 'w';
  const best = side === 'w' ? study?.white : study?.black;
  return (
    <div className="flex items-stretch gap-2">
      <select
        value={side}
        className="rounded-xl border border-cizgi bg-zemin px-2 text-xs font-semibold"
        onChange={(e) => setChoice(e.target.value as WorkoutSide)}
        aria-label={en ? 'Practice color' : 'Pratik rengi'}
      >
        <option value="w">{en ? 'As White' : 'Beyazla'}</option>
        <option value="b" disabled={!canBlack}>
          {en ? 'As Black' : 'Siyahla'}
        </option>
      </select>
      <button
        type="button"
        className="studio-action primary flex-1"
        onClick={() => start(side)}
      >
        <Play size={15} fill="currentColor" />
        {en ? 'Practice line' : 'Varyantı çalış'}
        {best !== undefined && <small>{percent(best)}</small>}
      </button>
      <button
        type="button"
        className="studio-icon"
        aria-pressed={!!study?.starred}
        onClick={star}
        aria-label={en ? 'Bookmark' : 'Favori'}
      >
        <Bookmark size={17} fill={study?.starred ? 'currentColor' : 'none'} />
      </button>
    </div>
  );
}
