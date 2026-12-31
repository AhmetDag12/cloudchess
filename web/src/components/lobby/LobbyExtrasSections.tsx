import type { RefObject } from 'react';
import { Calendar, CheckCircle2, Trophy } from 'lucide-react';
import { uiText } from '../../i18n/language.ts';
import { useI18n } from '../../i18n';
import type { PuzzleStats } from '../../storage/training';
import { StudioMenuIcon } from '../MenuIcons';
import { ModeImage } from './ModeImage';

interface LobbyExtrasSectionsProps {
  dailyCard: RefObject<HTMLButtonElement>;
  onOpenOpenings?: () => void;
  onOpenLessons?: () => void;
  onOpenPuzzles: (mode?: 'daily' | 'training' | 'storm') => void;
  onOpenTournaments: () => void;
  activeTournamentsCount: number;
  puzzleStats: PuzzleStats;
  dailyDoneToday: boolean;
  dailyRating: number | null;
  puzzleDbCount: number;
}

export function LobbyExtrasSections({
  dailyCard,
  onOpenOpenings,
  onOpenLessons,
  onOpenPuzzles,
  onOpenTournaments,
  activeTournamentsCount,
  puzzleStats,
  dailyDoneToday,
  dailyRating,
  puzzleDbCount,
}: LobbyExtrasSectionsProps) {
  const { t, lang } = useI18n();
  return (
    <>
<section className="lobby-extras space-y-2 pt-1">
  <h2 className="ust-etiket px-1">
    {t('nav.study')}
  </h2>
  <div className="grid sm:grid-cols-2 gap-2.5">
    {[
      { id: 'study', title: t('nav.openings'), open: onOpenOpenings,
        text: uiText('Varyantları keşfet ve repertuvarını tekrar et.', 'Explore variations and review your repertoire.') },
      { id: 'ending', title: t('nav.lessons'), open: onOpenLessons,
        text: uiText('Oyunsonu, taktik kalıpları ve konumsal planları tahtada çalış.', 'Practice endgames, tactical patterns and positional plans.') },
    ].map(item => item.open && (
      <button type="button" key={item.id} onClick={item.open} className="study-link kart">
        <ModeImage src={`/art/lobby/${item.id}.svg`} width={400} height={160} alt="" />
        <span>
          <strong>{item.title}</strong>
          <span className="block text-xs leading-relaxed text-metin-soluk">{item.text}</span>
        </span>
        <span aria-hidden="true" className="text-ana">→</span>
      </button>
    ))}
  </div>
</section>

<section className="lobby-extras space-y-2 pt-1">
  <h2 className="ust-etiket px-1">
    {t('nav.puzzles')}
  </h2>
  <div className="grid grid-cols-1 gap-2.5">
    <button
      ref={dailyCard}
      type="button"
      onClick={() => onOpenPuzzles('daily')}
      className="group text-left kart overflow-hidden hover:border-safran transition-colors flex flex-col"
    >
      <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-yuzey-ic">
        <ModeImage
          src="/art/modes/mode_puzzles.webp"
          alt=""
          aria-hidden="true"
          width={640}
          height={360}
          className="absolute inset-0 w-full h-full object-contain object-center motion-safe:transition-[filter] group-hover:brightness-110"
          loading="lazy"
          decoding="async"
        />
        <div className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
        {dailyDoneToday ? (
          <span className="absolute top-1 right-1 sm:top-2 sm:right-2 inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-ana/45 text-ana">
            <CheckCircle2 className="w-3 h-3" /> OK
          </span>
        ) : (
          <span className="absolute top-1 right-1 sm:top-2 sm:right-2 inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-cizgi text-metin font-semibold">
            <Calendar className="w-3 h-3" />
            {dailyRating ? `${dailyRating}` : t('lobby.dailyReady')}
          </span>
        )}
      </div>
      <div className="p-2.5 sm:p-3.5 space-y-1.5 flex-1 flex flex-col">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
          <StudioMenuIcon name="puzzles" className="w-[18px] h-[18px] text-ana shrink-0" />
          <span className="leading-snug">{t('lobby.puzzlesTitle')}</span>
        </div>
        <p className="text-[11px] text-metin-soluk leading-snug">
          {puzzleDbCount.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR')} Lichess &amp;{' '}
          {t('lobby.dailyReady')}.
        </p>
        <div className="flex items-center flex-wrap gap-1.5 sm:gap-3 text-[11px] font-mono text-metin pt-0.5 mt-auto tabular">
          <span className="inline-flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-ana" /> {puzzleStats.rating}
          </span>
        </div>
      </div>
    </button>
  </div>
</section>

<section className="lobby-extras space-y-2 pt-1">
  <div className="flex items-center justify-between px-1">
    <h2 className="ust-etiket">
      {t('nav.community')}
    </h2>
    {activeTournamentsCount > 0 && (
      <span className="text-[11px] font-mono text-ana">{activeTournamentsCount}</span>
    )}
  </div>
  <button
    type="button"
    onClick={onOpenTournaments}
    className="group text-left kart overflow-hidden hover:border-ana transition-colors flex items-center gap-3 p-3 w-full"
  >
    <StudioMenuIcon name="tournaments" className="w-[18px] h-[18px] text-ana shrink-0" />
    <span className="min-w-0 flex-1">
      <strong className="block text-xs text-metin">{t('lobby.competeHeading')}</strong>
      <span className="block text-[11px] text-metin-soluk leading-snug">
        {uiText('Turnuva, kulüp, liderlik ve canlı TV.', 'Tournaments, clubs, leaderboard and live TV.')}
      </span>
    </span>
    <span aria-hidden="true" className="text-ana">→</span>
  </button>
</section>
    </>
  );
}
