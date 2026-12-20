import type { RefObject } from 'react';
import { Calendar, CheckCircle2, Trophy } from 'lucide-react';
import { isEnglish, uiText } from '../../i18n/language.ts';
import { useI18n } from '../../i18n';
import type { PuzzleStats, PuzzleStormStats } from '../../storage/training';
import { StudioMenuIcon } from '../MenuIcons';
import { ModeImage } from './ModeImage';

interface LobbyExtrasSectionsProps {
  dailyCard: RefObject<HTMLButtonElement>;
  onOpenOpenings?: () => void;
  onOpenLessons?: () => void;
  onOpenPuzzles: (mode?: 'daily' | 'training' | 'storm') => void;
  onOpenCoordinates: () => void;
  onOpenAnalysis: () => void;
  onOpenTv: () => void;
  onOpenLichess?: () => void;
  onOpenTournaments: () => void;
  onOpenClubs?: () => void;
  onOpenLeaderboard: () => void;
  activeTournamentsCount: number;
  stormStats: PuzzleStormStats;
  puzzleStats: PuzzleStats;
  dailyDoneToday: boolean;
  dailyRating: number | null;
  puzzleDbCount: number;
  bestCoordOverall: number;
}

export function LobbyExtrasSections({
  dailyCard,
  onOpenOpenings,
  onOpenLessons,
  onOpenPuzzles,
  onOpenCoordinates,
  onOpenAnalysis,
  onOpenTv,
  onOpenLichess,
  onOpenTournaments,
  onOpenClubs,
  onOpenLeaderboard,
  activeTournamentsCount,
  stormStats,
  puzzleStats,
  dailyDoneToday,
  dailyRating,
  puzzleDbCount,
  bestCoordOverall,
}: LobbyExtrasSectionsProps) {
  const { t, lang } = useI18n();
  return (
    <>
<section className="lobby-extras space-y-2 pt-1">
  <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-metin-soluk">
    {uiText('Açılış ve oyunsonu', 'Openings and endgames')}
  </h2>
  <div className="grid sm:grid-cols-2 gap-2.5">
    {[
      { id: 'study', title: t('nav.openings'), open: onOpenOpenings,
        text: uiText('Varyantları keşfet ve repertuvarını tekrar et.', 'Explore variations and review your repertoire.') },
      { id: 'ending', title: t('nav.lessons'), open: onOpenLessons,
        text: uiText('Mat, terfi ve beraberlik tekniklerini tahtada çalış.', 'Practice mates, promotions and drawing techniques.') },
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
  <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-metin-soluk">
    {t('lobby.trainHeading')}
  </h2>
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
    <button
      type="button"
      onClick={() => onOpenPuzzles('storm')}
      className="group text-left kart overflow-hidden hover:border-safran transition-colors flex flex-col"
    >
      <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-yuzey-ic">
        <ModeImage
          src="/art/modes/mode_storm.webp"
          alt=""
          aria-hidden="true"
          width={640}
          height={360}
          className="absolute inset-0 w-full h-full object-contain object-center motion-safe:transition-[filter] group-hover:brightness-110"
          loading="lazy"
          decoding="async"
        />
        <div className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
        <span className="absolute top-1 right-1 sm:top-2 sm:right-2 inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-safran/45 text-safran font-bold">
          3m
        </span>
      </div>
      <div className="p-2.5 sm:p-3.5 space-y-1.5 flex-1 flex flex-col">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
          <StudioMenuIcon name="storm" className="w-[18px] h-[18px] text-safran shrink-0" />
          <span className="leading-snug">{t('lobby.stormTitle')}</span>
        </div>
        <p className="text-[11px] text-metin-soluk leading-snug">
          {t('lobby.stormDesc')}
        </p>
        <div className="flex items-center flex-wrap gap-1.5 sm:gap-3 text-[11px] font-mono text-metin pt-0.5 mt-auto tabular">
          <span className={stormStats.bestScore > 0 ? 'text-ana font-bold' : 'text-metin-soluk'}>
            {stormStats.bestScore > 0 ? (isEnglish() ? `Record ${stormStats.bestScore}` : `Rekor: ${stormStats.bestScore}`) : '—'}
          </span>
        </div>
      </div>
    </button>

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
            <Trophy className="w-3 h-3 text-ana" /> {puzzleStats.rating}
          </span>
        </div>
      </div>
    </button>

    <button
      type="button"
      onClick={onOpenCoordinates}
      className="group text-left kart overflow-hidden hover:border-ana transition-colors flex flex-col"
    >
      <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-yuzey-ic">
        <ModeImage
          src="/art/modes/mode_coordinates.webp"
          alt=""
          aria-hidden="true"
          width={640}
          height={360}
          className="absolute inset-0 w-full h-full object-contain object-center motion-safe:transition-[filter] group-hover:brightness-110"
          loading="lazy"
          decoding="async"
        />
        <div className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
        <span className="absolute top-1 right-1 sm:top-2 sm:right-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-cizgi text-metin font-semibold">
          30s
        </span>
      </div>
      <div className="p-2.5 sm:p-3.5 space-y-1.5 flex-1 flex flex-col">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
          <StudioMenuIcon name="coordinates" className="w-[18px] h-[18px] text-ana shrink-0" />
          <span className="leading-snug">{t('lobby.coordTitle')}</span>
        </div>
        <p className="text-[11px] text-metin-soluk leading-snug">
          {t('lobby.coordDesc')}
        </p>
        <div className="text-[11px] font-mono text-metin pt-0.5 mt-auto tabular">
          {bestCoordOverall > 0 ? (
            <span className="text-ana">{bestCoordOverall} {uiText('puan','pts')}</span>
          ) : (
            <span className="text-metin-soluk">30s</span>
          )}
        </div>
      </div>
    </button>

    <button
      type="button"
      onClick={onOpenTv}
      className="group text-left kart overflow-hidden hover:border-ana transition-colors flex flex-col"
    >
      <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-yuzey-ic">
        <ModeImage
          src="/art/modes/mode_tv.webp"
          alt=""
          aria-hidden="true"
          width={640}
          height={360}
          className="absolute inset-0 w-full h-full object-contain object-center motion-safe:transition-[filter] group-hover:brightness-110"
          loading="lazy"
          decoding="async"
        />
        <div className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
        <span className="absolute top-1 right-1 sm:top-2 sm:right-2 inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-tehlike/45 text-tehlike">
          <span className="w-1.5 h-1.5 rounded-full bg-tehlike animate-pulse" /> {uiText('CANLI', 'LIVE')}
        </span>
      </div>
      <div className="p-2.5 sm:p-3.5 space-y-1.5 flex-1 flex flex-col">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
          <StudioMenuIcon name="tv" className="w-[18px] h-[18px] text-tehlike shrink-0" />
          <span className="leading-snug">{t('lobby.tvTitle')}</span>
        </div>
        <p className="text-[11px] text-metin-soluk leading-snug">
          {t('lobby.tvDesc')}
        </p>
        <div className="text-[11px] text-metin-soluk pt-0.5 mt-auto">
          Bullet • Blitz • Rapid • 960
        </div>
      </div>
    </button>
  </div>
</section>

{/* Yarışma & Topluluk: Turnuvalar, Kulüpler, Liderlik */}
<section className="lobby-extras space-y-2 pt-1">
  <div className="flex items-center justify-between px-1">
    <h2 className="text-xs font-semibold uppercase tracking-wider text-metin-soluk">
      {t('lobby.competeHeading')}
    </h2>
    <span className="text-[11px] text-metin-soluk">Arena • Swiss • Glicko-2</span>
  </div>

  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
    <button
      type="button"
      onClick={onOpenTournaments}
      className="group text-left kart overflow-hidden hover:border-ana transition-colors flex items-center sm:items-stretch sm:flex-col"
    >
      <div className="relative aspect-video w-[36%] ml-2.5 rounded-lg sm:rounded-none sm:ml-0 sm:w-full shrink-0 overflow-hidden bg-yuzey-ic">
        <ModeImage
          src="/art/modes/mode_tournaments.webp"
          alt=""
          aria-hidden="true"
          width={640}
          height={360}
          className="absolute inset-0 w-full h-full object-contain object-center motion-safe:transition-[filter] group-hover:brightness-110"
          loading="lazy"
          decoding="async"
        />
        <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
        {activeTournamentsCount > 0 ? (
          <span className="absolute bottom-0 right-0 sm:bottom-auto sm:top-2 sm:right-2 inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-ana/50 text-ana font-bold">
            {activeTournamentsCount}
          </span>
        ) : (
          <span className="absolute bottom-0 right-0 sm:bottom-auto sm:top-2 sm:right-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-cizgi text-metin font-semibold">
            Arena/Swiss
          </span>
        )}
      </div>
      <div className="p-2.5 sm:p-3.5 space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
          <StudioMenuIcon name="tournaments" className="w-[18px] h-[18px] text-ana shrink-0" />
          <span className="leading-snug">{t('lobby.tournamentsTitle')}</span>
        </div>
        <p className="text-[11px] text-metin-soluk leading-snug">
          {t('lobby.tournamentsDesc')}
        </p>
        <div className="text-[11px] font-mono text-ana pt-0.5">
          {t('lobby.tournamentsCta')}
        </div>
      </div>
    </button>

    {onOpenClubs && (
      <button
        type="button"
        onClick={onOpenClubs}
        className="group text-left kart overflow-hidden hover:border-ana transition-colors flex items-center sm:items-stretch sm:flex-col"
      >
        <div className="relative aspect-video w-[36%] ml-2.5 rounded-lg sm:rounded-none sm:ml-0 sm:w-full shrink-0 overflow-hidden bg-yuzey-ic">
          <ModeImage
            src="/art/modes/mode_clubs.webp"
            alt=""
            aria-hidden="true"
            width={640}
            height={360}
            className="absolute inset-0 w-full h-full object-contain object-center motion-safe:transition-[filter] group-hover:brightness-110"
            loading="lazy"
            decoding="async"
          />
          <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
          <span className="absolute bottom-0 right-0 sm:bottom-auto sm:top-2 sm:right-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-cizgi text-metin font-semibold">
            {t('lobby.clubsBadge')}
          </span>
        </div>
        <div className="p-2.5 sm:p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
            <StudioMenuIcon name="clubs" className="w-[18px] h-[18px] text-ana shrink-0" />
            <span className="leading-snug">{t('lobby.clubsTitle')}</span>
          </div>
          <p className="text-[11px] text-metin-soluk leading-snug">
            {t('lobby.clubsDesc')}
          </p>
          <div className="text-[11px] font-mono text-ana pt-0.5">
            {t('lobby.clubsCta')}
          </div>
        </div>
      </button>
    )}

    <button
      type="button"
      onClick={onOpenLeaderboard}
      className="group text-left kart overflow-hidden hover:border-safran transition-colors flex items-center sm:items-stretch sm:flex-col"
    >
      <div className="relative aspect-video w-[36%] ml-2.5 rounded-lg sm:rounded-none sm:ml-0 sm:w-full shrink-0 overflow-hidden bg-yuzey-ic">
        <ModeImage
          src="/art/modes/mode_leaderboard.webp"
          alt=""
          aria-hidden="true"
          width={640}
          height={360}
          className="absolute inset-0 w-full h-full object-contain object-center motion-safe:transition-[filter] group-hover:brightness-110"
          loading="lazy"
          decoding="async"
        />
        <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
        <span className="absolute bottom-0 right-0 sm:bottom-auto sm:top-2 sm:right-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-cizgi text-metin font-semibold">
          Glicko-2
        </span>
      </div>
      <div className="p-2.5 sm:p-3.5 space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
          <StudioMenuIcon name="leaderboard" className="w-[18px] h-[18px] text-safran shrink-0" />
          <span className="leading-snug">{t('lobby.leaderboardTitle')}</span>
        </div>
        <p className="text-[11px] text-metin-soluk leading-snug">
          {t('lobby.leaderboardDesc')}
        </p>
        <div className="text-[11px] font-mono text-safran pt-0.5">
          {t('lobby.leaderboardCta')}
        </div>
      </div>
    </button>
  </div>
</section>
    </>
  );
}
