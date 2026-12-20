import { Swords } from 'lucide-react';
import { useI18n } from '../../i18n';
import type { LichessChallengeInfo, LichessNowPlaying } from '../../lichess/boardApi';
import { formatChallengeTime } from './presets';

interface LichessChallengesSectionProps {
  nowPlaying: LichessNowPlaying[];
  incomingChallenges: LichessChallengeInfo[];
  outgoingChallenges: LichessChallengeInfo[];
  onResumeGame: (gameId: string) => void;
  onAcceptChallenge: (challengeId: string) => void;
  onDeclineChallenge: (challengeId: string) => void;
  onCancelChallenge: (challengeId: string) => void;
}

export function LichessChallengesSection({
  nowPlaying,
  incomingChallenges,
  outgoingChallenges,
  onResumeGame,
  onAcceptChallenge,
  onDeclineChallenge,
  onCancelChallenge,
}: LichessChallengesSectionProps) {
  const { t } = useI18n();

  return (
    <>
      {nowPlaying.length > 0 && (
        <section className="kart p-3.5 space-y-2.5">
          <div className="text-xs font-bold text-metin flex items-center gap-1.5">
            <Swords className="w-3.5 h-3.5 text-ana" />
            {t('lichess.ongoingGames')} ({nowPlaying.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {nowPlaying.map((g) => (
              <button
                key={g.gameId}
                type="button"
                onClick={() => onResumeGame(g.gameId)}
                className={`p-2.5 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 text-xs ${
                  g.isMyTurn
                    ? 'bg-ana/10 border-ana/50 hover:border-ana'
                    : 'bg-zemin border-cizgi hover:border-ana/40'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-semibold text-metin truncate">
                    vs {g.opponent.username}
                    {g.opponent.rating ? ` (${g.opponent.rating})` : ''}
                  </div>
                  <div className="text-[10px] font-mono text-metin-soluk">
                    {g.speed} • {g.color === 'white' ? t('lobby.white') : t('lobby.black')}
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                    g.isMyTurn ? 'bg-ana text-ana-ustu' : 'bg-yuzey-2 text-metin-soluk'
                  }`}
                >
                  {t('lichess.returnGame')}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {(incomingChallenges.length > 0 || outgoingChallenges.length > 0) && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {incomingChallenges.length > 0 && (
            <div className="kart p-3.5 space-y-2">
              <div className="text-xs font-bold text-safran">
                {t('lichess.incomingChallenges')} ({incomingChallenges.length})
              </div>
              {incomingChallenges.map((c) => (
                <div
                  key={c.id}
                  className="p-2.5 rounded-xl bg-zemin border border-cizgi flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-metin truncate">
                      {c.challenger.name} {c.challenger.rating ? `(${c.challenger.rating})` : ''}
                    </div>
                    <div className="text-[10px] font-mono text-metin-soluk">
                      {formatChallengeTime(c.timeControl, t('lichess.unlimited'))} •{' '}
                      {c.rated ? t('lichess.rated') : t('lichess.casual')}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onAcceptChallenge(c.id)}
                      className="px-2.5 py-1 rounded-lg bg-ana text-ana-ustu text-[11px] font-bold"
                    >
                      {t('lichess.accept')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeclineChallenge(c.id)}
                      className="px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-[11px] font-semibold"
                    >
                      {t('lichess.decline')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {outgoingChallenges.length > 0 && (
            <div className="kart p-3.5 space-y-2">
              <div className="text-xs font-bold text-metin">
                {t('lichess.outgoingChallenges')} ({outgoingChallenges.length})
              </div>
              {outgoingChallenges.map((c) => (
                <div
                  key={c.id}
                  className="p-2.5 rounded-xl bg-zemin border border-cizgi flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-metin truncate">
                      → {c.destUser?.name || c.id}
                    </div>
                    <div className="text-[10px] font-mono text-metin-soluk">
                      {formatChallengeTime(c.timeControl, t('lichess.unlimited'))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCancelChallenge(c.id)}
                    className="px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-[11px] font-semibold shrink-0"
                  >
                    {t('lichess.cancel')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </>
  );
}
