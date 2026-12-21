import { Compass, Shuffle } from 'lucide-react';
import type { EndgameCategory } from '../../data/endgameLessons';
import { useI18n } from '../../i18n';
import type { EndgameProgressSummary } from '../../utils/endgameFilter';

interface EndgameProgressStripProps {
  summary: EndgameProgressSummary;
  activeCategory: 'all' | EndgameCategory;
  onSelectCategory: (cat: 'all' | EndgameCategory) => void;
  onPickRecommended: () => void;
  onPickRandomUnfinished: () => void;
  hasUnfinished: boolean;
}

const CATEGORY_KEY: Record<EndgameCategory, 'lessons.catBasic' | 'lessons.catPawn' | 'lessons.catRook' | 'lessons.catPractical'> = {
  basic_mates: 'lessons.catBasic',
  pawn_endgames: 'lessons.catPawn',
  rook_endgames: 'lessons.catRook',
  practical: 'lessons.catPractical',
};

export function EndgameProgressStrip({
  summary,
  activeCategory,
  onSelectCategory,
  onPickRecommended,
  onPickRandomUnfinished,
  hasUnfinished,
}: EndgameProgressStripProps) {
  const { t, lang } = useI18n();
  const en = lang === 'en';

  return (
    <div className="kart p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-metin">
          {en ? 'Curriculum progress' : 'Müfredat ilerlemesi'}
          <span className="ml-2 font-mono font-semibold text-metin-soluk tabular">
            {summary.longDone}/{summary.longTotal} {en ? 'full' : 'tam'} · {summary.shortDone}/{summary.shortTotal} {en ? 'drills' : 'seri'}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={onPickRecommended}
            className="px-2.5 min-h-9 rounded-lg bg-ana text-ana-ustu hover:bg-ana-hover font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{en ? 'Recommended next' : 'Önerilen sıradaki'}</span>
          </button>
          <button
            type="button"
            disabled={!hasUnfinished}
            onClick={onPickRandomUnfinished}
            className="px-2.5 min-h-9 rounded-lg bg-zemin border border-cizgi hover:border-ana/50 disabled:opacity-40 text-metin font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Shuffle className="w-3.5 h-3.5 text-ana" />
            <span>{en ? 'Random unfinished' : 'Rastgele kalan'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {summary.byCategory.map((bucket) => {
          const pct = bucket.total ? Math.round((bucket.done / bucket.total) * 100) : 0;
          const active = activeCategory === bucket.category;
          return (
            <button
              key={bucket.category}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectCategory(active ? 'all' : bucket.category)}
              className={`p-2 rounded-xl border text-left transition-colors space-y-1 ${
                active
                  ? 'bg-ana/15 border-ana text-metin'
                  : 'bg-zemin border-cizgi hover:border-ana/50 text-metin'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[11px]">
                <span className="font-bold truncate">{t(CATEGORY_KEY[bucket.category])}</span>
                <span className="font-mono text-metin-soluk tabular shrink-0">
                  {bucket.done}/{bucket.total}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-yuzey-2 overflow-hidden">
                <div
                  className="h-full rounded-full bg-ana transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
