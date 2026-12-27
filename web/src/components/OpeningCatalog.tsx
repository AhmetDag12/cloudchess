import { useMemo, useState } from 'react';
import { ArrowRight, Search, X, Plus, CheckCircle2 } from 'lucide-react';
import { useI18n } from '../i18n';
import { percent } from '../i18n/language';
import type { ExplorerMoveItem } from '../utils/openingExplorer';
import {
  familyOf,
  isHiddenGem,
  notation,
  openingIndex,
  openingStructureOf,
  resultWidths,
  scoreFor,
  searchLines,
} from '../utils/openingStudy';

type Catalog = ReturnType<typeof openingIndex>;

export function OpeningCatalog({ index, onSelect, showQuick }: { showQuick: boolean; index: Catalog; onSelect: (line: string) => void }) {
  const { lang } = useI18n();
  const en = lang === 'en';
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(20);
  const matches = useMemo(() => searchLines(index, query), [index, query]);
  const label = en ? 'Find an opening' : 'Açılış ara';
  return <section className="space-y-2">
    <div className="flex gap-2 items-center rounded-xl border border-cizgi bg-zemin px-3 focus-within:border-ana">
      <Search size={16} className="shrink-0 text-metin-soluk" />
      <input type="search" aria-label={label} value={query}
        className="w-full min-w-0 py-2.5 bg-transparent text-base sm:text-sm outline-none"
        onChange={e => {setLimit(20); setQuery(e.target.value);}}
        onKeyDown={e => {
          if (e.key === 'Escape') setQuery('');
          if (e.key === 'Enter' && matches.length) {
            onSelect(matches[0].line);
            setQuery('');
          }
        }}
        placeholder={en ? 'Name, ECO or moves · e4 c5' : 'Ad, ECO veya hamle · e4 c5'} />
      {query && <button type="button" aria-label={en ? 'Clear search' : 'Aramayı temizle'} onClick={() => setQuery('')}><X size={16}/></button>}
    </div>
    {!query.trim() ? showQuick && <div className="flex flex-wrap gap-1.5 text-xs">
      {(en ? ['Sicilian','Italian','Ruy Lopez',"Queen’s Gambit"] : ['Sicilya','İtalyan','İspanyol','Vezir Gambiti']).map(q =>
        <button key={q} type="button" className="px-2 py-1.5 rounded-lg bg-yuzey-2 text-metin hover:text-ana" onClick={() => setQuery(q)}>{q}</button>)}
    </div> : <div>
      <p role="status" className="text-xs text-metin-soluk mb-1">
        {!index.length ? (en ? 'Opening catalog unavailable.' : 'Açılış kataloğu yüklenemedi.')
          : matches.length ? (en ? `${matches.length} matches · Select a line to load it` : `${matches.length} sonuç · Tahtaya yüklemek için bir varyant seç`)
          : (en ? 'No matches. Try B90 or 1. e4 c5.' : 'Sonuç yok. B90 veya 1. e4 c5 dene.')}
      </p>
      <div className="max-h-60 overflow-y-auto divide-y divide-cizgi">
        {matches.slice(0, limit).map(row => <button key={row.line} type="button"
          onClick={() => {onSelect(row.line); setQuery('');}}
          className="text-left flex items-center gap-2 w-full py-2 text-xs hover:bg-yuzey-2">
          <span className="font-mono text-ana">{row.eco}</span>
          <span className="min-w-0 flex-1"><strong className="block">{row.name}</strong>
            <span className="block font-mono text-metin-soluk truncate">{notation(row.line.split(' '))}</span></span>
          <ArrowRight size={14} className="shrink-0"/>
        </button>)}
        {matches.length > limit && <button type="button" onClick={() => setLimit(n => n+20)}
          className="w-full p-2 text-xs font-semibold text-ana">{en ? 'Show more lines' : 'Daha fazla varyant göster'}</button>}
      </div>
    </div>}
  </section>;
}

const COURSE_BY_FAMILY: Record<string, string> = {
  'Sicilian Defense': 'course_sicilian_najdorf',
  'Italian Game': 'course_italian',
  'Ruy Lopez': 'course_ruy_lopez',
  "Queen's Gambit": 'course_queens_gambit',
  'Caro-Kann Defense': 'course_caro_kann',
  'French Defense': 'course_french',
  "King's Indian Defense": 'course_kings_indian',
  'Slav Defense': 'course_slav',
  'Semi-Slav Defense': 'course_slav',
  'London System': 'course_london',
  'English Opening': 'course_english_catalan',
  'Catalan Opening': 'course_english_catalan',
};

export function OpeningPlan({
  eco,
  name,
  onOpenCourse,
}: {
  eco: string;
  name: string;
  onOpenCourse?: (courseId: string) => void;
}) {
  const { lang } = useI18n();
  const en = lang === 'en';
  const family = familyOf(name);
  const structure = openingStructureOf(name, en);
  const courseId = family ? COURSE_BY_FAMILY[family[0]] : undefined;
  return <div className="rounded-xl border border-ana/25 bg-ana/5 p-3 text-xs leading-relaxed space-y-1.5">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <div className="flex items-baseline gap-2 min-w-0">
        <span className="font-mono font-bold text-ana">{eco}</span>
        <strong>{!en && family ? name.replace(family[0], family[1]) : name}</strong>
      </div>
      {structure && (
        <span className="px-1.5 py-0.5 rounded bg-zemin border border-cizgi text-[10px] font-medium text-metin-soluk">
          {structure}
        </span>
      )}
    </div>
    {family && <p className="text-metin-soluk">{family[en ? 3 : 2]}</p>}
    {courseId && onOpenCourse && (
      <button
        type="button"
        onClick={() => onOpenCourse(courseId)}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ana/15 border border-ana/40 text-ana font-bold text-[11px] hover:bg-ana hover:text-ana-ustu transition-colors"
      >
        <span>{en ? 'Open full masterclass course' : 'Bu açılışın tam kursunu aç'}</span>
        <ArrowRight size={12} />
      </button>
    )}
  </div>;
}

interface MoveListProps {
  moves: ExplorerMoveItem[];
  side: 'w'|'b';
  saved: Set<string>;
  idPrefix: string;
  play: (m: ExplorerMoveItem) => void;
  save: (m: ExplorerMoveItem) => void;
  preview: (uci: string) => void;
}

export function ExplorerMoveList({ moves, side, saved, idPrefix, play, save, preview }: MoveListProps) {
  const { lang, t } = useI18n();
  const en = lang === 'en';
  const [sort, setSort] = useState<'games' | 'score' | 'gem'>('games');
  const eco = moves[0]?.source === 'offline_eco';
  const maxCount = Math.max(1,...moves.map(m => m.lineCount ?? 0));
  const positionTotal = useMemo(() => moves.reduce((sum, m) => sum + m.total, 0), [moves]);
  const ordered = useMemo(() => {
    if (eco || sort === 'games') return moves;
    if (sort === 'gem') {
      return [...moves].sort((a, b) => {
        const ga = Number(isHiddenGem(a, side, positionTotal));
        const gb = Number(isHiddenGem(b, side, positionTotal));
        return gb - ga || scoreFor(b, side) - scoreFor(a, side) || b.total - a.total;
      });
    }
    return [...moves].sort((a,b) => scoreFor(b,side) - scoreFor(a,side) || b.total - a.total);
  },[moves,side,sort,eco,positionTotal]);
  const sideName = t(side === 'w' ? 'lobby.white' : 'lobby.black');
  const number = new Intl.NumberFormat(en ? 'en-US' : 'tr-TR');
  return <div className="space-y-1.5">
    <div className="flex justify-between items-center gap-2 text-xs">
      <strong>{en ? `${sideName} to move` : (side === 'w' ? 'Beyaz oynar' : 'Siyah oynar')}</strong>
      {eco ? <span className="text-metin-soluk">{en ? 'ECO lines' : 'ECO varyantları'}</span> :
        <select className="bg-zemin rounded-lg p-2 border border-cizgi" aria-label={en ? 'Sort moves' : 'Hamleleri sırala'}
          value={sort} onChange={e => setSort(e.target.value as 'games' | 'score' | 'gem')}>
          <option value="games">{en ? 'Most played' : 'En çok oynanan'}</option>
          <option value="score">{sideName} · {en ? 'Score' : 'Skor'}</option>
          <option value="gem">{en ? 'Hidden gems' : 'Gizli silahlar'}</option>
        </select>}
    </div>
    {!eco && <p className="text-[11px] text-metin-soluk">{en
      ? 'White wins / Draws / Black wins. Score counts a draw as half a point. Small samples can be misleading.'
      : 'Beyaz galibiyeti / Beraberlik / Siyah galibiyeti. Skorda beraberlik yarım puandır. Az maç yanıltıcı olabilir.'}</p>}
    {ordered.map(m => {
      const inRep = saved.has(idPrefix + m.uci);
      const widths = resultWidths(m);
      const gem = !eco && isHiddenGem(m, side, positionTotal);
      const detail = `${t('lobby.white')} ${m.white} · ${en ? 'Draw' : 'Beraberlik'} ${m.draws} · ${t('lobby.black')} ${m.black}`;
      return <div key={m.uci} className="study-move flex items-center gap-1.5 rounded-xl bg-zemin/70 border border-cizgi/60 hover:border-ana/60 px-2">
        <button type="button" onClick={() => play(m)} aria-label={en ? `Play ${m.san}` : `${m.san} oyna`}
          onPointerEnter={e => { if (e.pointerType === 'mouse') preview(m.uci); }}
          onPointerLeave={() => preview('')} onFocus={() => preview(m.uci)} onBlur={() => preview('')}
          className="min-w-0 flex-1 flex items-center gap-2 text-left text-xs min-h-11 py-2">
          <strong className="min-w-11 font-mono text-sm text-ana">{m.san}</strong>
          {eco ? <>
            <span className="flex-1 min-w-0 leading-snug">{m.openingName || (en ? 'Book continuation' : 'Kitap devamı')}</span>
            {!!m.lineCount && <i aria-hidden="true" style={{width:(100*m.lineCount/maxCount)+"%"}}/>}
            <span className="font-mono tabular text-metin-soluk">{m.lineCount ? number.format(m.lineCount) : '—'}</span>
          </> : <span className="flex-1 min-w-0 space-y-1" title={detail}>
            <span className="flex flex-wrap justify-between items-center text-[11px] gap-1">
              <span className="inline-flex items-center gap-1.5 flex-wrap">
                <span>{number.format(m.total)} {en ? (m.total === 1 ? 'game' : 'games') : 'maç'}</span>
                {typeof m.averageRating === 'number' && m.averageRating > 0 && (
                  <span className="font-mono text-[10px] text-metin-soluk">
                    · Ø {Math.round(m.averageRating)}
                  </span>
                )}
                {gem && (
                  <span className="px-1.5 py-0.5 rounded bg-safran/15 border border-safran/40 text-safran text-[10px] font-semibold leading-none">
                    {en ? 'Hidden gem' : 'Gizli silah'}
                  </span>
                )}
              </span>
              <strong>{sideName} {percent(Math.round(scoreFor(m,side)*100))}</strong>
            </span>
            <span className="flex rounded overflow-hidden text-[10px] text-center font-mono" role="img" aria-label={detail}>
              {widths.map((w,i) => <span key={i} style={{width:w+'%'}} className={['bg-[#eef3ec] text-[#16201a]','bg-[#68776e] text-white','bg-[#1e2822] text-white'][i]+' h-4 leading-4'}>{w >= 21 ? percent(w) : ''}</span>)}
            </span>
            <span className="block text-[10px] text-metin-soluk">{detail}</span>
          </span>}
        </button>
        <button type="button" disabled={inRep} title={t('openings.addMoveBtn')}
          aria-label={m.san+' · '+(inRep ? (en ? 'Saved' : 'Kaydedildi') : t('openings.addMoveBtn'))}
          className="p-2 rounded-lg border border-cizgi hover:border-ana disabled:text-ana" onClick={() => save(m)}>
          {inRep ? <CheckCircle2 size={16}/> : <Plus size={16}/>}
        </button>
      </div>;
    })}
  </div>;
}
