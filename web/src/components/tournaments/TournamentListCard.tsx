import { Clock, Lock, Users } from 'lucide-react';
import type { TournamentSummary } from '../../../../shared/protocol';
import { isEnglish, uiText } from '../../i18n/language.ts';
import { formatCountdown, statusMeta } from './helpers';

interface TournamentListCardProps {
  tournament: TournamentSummary;
  nowMs: number;
  onSelect: (id: string) => void;
}

export function TournamentListCard({ tournament: t, nowMs, onSelect }: TournamentListCardProps) {
  const meta = statusMeta(t.status);
  return (
    <button
      type="button"
      onClick={() => onSelect(t.id)}
      className="kart p-4 text-left space-y-3 hover:border-ana/50 transition-colors"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${meta.cls}`}>
              {meta.label}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-zemin border border-cizgi font-mono text-[10px] font-bold">
              {t.timeKey}
            </span>
            {t.format === 'swiss' && (
              <span className="px-2 py-0.5 rounded-full bg-safran/15 border border-safran/35 text-safran text-[10px] font-bold">
                Swiss {t.currentRound ?? 0}/{t.totalRounds ?? 5}
              </span>
            )}
            {t.format === 'team_battle' && (
              <span className="px-2 py-0.5 rounded-full bg-ana/15 border border-ana/35 text-ana text-[10px] font-bold">
                {uiText('Takım Savaşı', 'Team Battle')}
              </span>
            )}
            {t.isPrivate && <Lock className="w-3 h-3 text-safran" />}
          </div>
          <h3 className="font-bold text-sm text-metin truncate">{t.name}</h3>
        </div>
        <span className="text-[11px] font-mono text-metin-soluk shrink-0">
          {t.durationMinutes} {uiText('dk', 'min')}
        </span>
      </div>

      <div className="flex items-center justify-between text-xs text-metin-soluk pt-2 border-t border-cizgi/60">
        <span className="inline-flex items-center gap-1 font-mono tabular">
          <Users className="w-3.5 h-3.5 text-ana" /> {t.playerCount}/{t.maxPlayers}
        </span>
        {t.status === 'upcoming' || t.status === 'running' ? (
          <span className="inline-flex items-center gap-1 font-mono text-ana font-semibold tabular">
            <Clock className="w-3.5 h-3.5" />
            {t.status === 'upcoming'
              ? isEnglish()
                ? `Starts in ${formatCountdown(t.startsAt, nowMs)}`
                : `Başlar: ${formatCountdown(t.startsAt, nowMs)}`
              : isEnglish()
                ? `Time left ${formatCountdown(t.endsAt, nowMs)}`
                : `Kalan: ${formatCountdown(t.endsAt, nowMs)}`}
          </span>
        ) : t.winnerHandle ? (
          <span className="font-semibold text-safran truncate">🏆 {t.winnerHandle}</span>
        ) : (
          <span>{uiText('İncele', 'Review')}</span>
        )}
      </div>
    </button>
  );
}
