import { Eye, Flame, Trophy } from 'lucide-react';
import type { TournamentDetail } from '../../../../shared/protocol';
import { isEnglish, uiText } from '../../i18n/language.ts';
import { TitleBadge } from '../TitleBadge';

interface TournamentStandingsCardProps {
  detail: TournamentDetail;
  myUserId?: string;
  onSelectPlayer: (userId: string) => void;
  onEnterRoom: (roomCode: string, spectate: boolean) => void;
}

export function TournamentStandingsCard({
  detail,
  myUserId,
  onSelectPlayer,
  onEnterRoom,
}: TournamentStandingsCardProps) {
  return (
    <div className="space-y-3">
      {detail.teamStandings && detail.teamStandings.length > 0 && (
        <div className="kart overflow-hidden">
          <div className="px-3.5 py-2.5 bg-yuzey-2 border-b border-cizgi flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-ana" />
              {uiText('Kulüp Sıralaması', 'Team Standings')}
            </span>
            <span className="text-[11px] font-normal text-metin-soluk">
              {uiText(`İlk ${detail.teamLeadersCount ?? 4} lider`, `Top ${detail.teamLeadersCount ?? 4} leaders`)}
            </span>
          </div>
          <div className="divide-y divide-cizgi/60">
            {detail.teamStandings.map((team, idx) => (
              <div key={team.clubId} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-metin-soluk w-5 tabular">{idx + 1}.</span>
                    <span className="px-1.5 py-0.5 rounded bg-ana/15 border border-ana/35 font-mono text-[10px] font-bold text-ana">
                      {team.clubTag}
                    </span>
                    <span className="font-bold text-metin truncate">{team.clubName}</span>
                    <span className="text-[11px] text-metin-soluk">({team.playerCount})</span>
                  </div>
                  {team.leaders.length > 0 && (
                    <div className="pl-7 text-[10px] text-metin-soluk truncate">
                      {team.leaders.map((l) => `${l.handle} (${l.score})`).join(' · ')}
                    </div>
                  )}
                </div>
                <span className="px-2.5 py-0.5 rounded bg-zemin border border-cizgi font-mono font-extrabold text-ana tabular shrink-0">
                  {team.score}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="kart overflow-hidden">
        <div className="px-3.5 py-2.5 bg-yuzey-2 border-b border-cizgi flex items-center justify-between text-xs font-bold">
          <span className="flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-safran" />
            {uiText('Puan Durumu (', 'Standings (')}
            {detail.playerCount}/{detail.maxPlayers})
          </span>
          <span className="text-[11px] font-normal text-metin-soluk">
            {detail.format === 'swiss'
              ? uiText('İsviçre (Buchholz)', 'Swiss (Buchholz)')
              : detail.format === 'team_battle'
                ? uiText('Takım Savaşı', 'Team Battle')
                : uiText('Arena Puanlama', 'Arena scoring')}
          </span>
        </div>
        {detail.players.length === 0 ? (
          <div className="p-6 text-center text-xs text-metin-soluk">
            {uiText('Henüz katılımcı yok.', 'No participants yet.')}
          </div>
        ) : (
          <div className="divide-y divide-cizgi/60">
            {detail.players.map((p, idx) => (
              <div
                key={p.userId}
                className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
                  p.withdrawn ? 'opacity-50' : ''
                } ${myUserId === p.userId ? 'bg-ana/10' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => onSelectPlayer(p.userId)}
                  className="flex items-center gap-2 min-w-0 text-left hover:underline"
                >
                  <span className="font-mono font-bold text-metin-soluk w-5 tabular">{idx + 1}.</span>
                  <TitleBadge title={p.title} size="xs" />
                  {p.clubTag && (
                    <span className="px-1 py-0.5 rounded bg-yuzey-2 border border-cizgi font-mono text-[9px] font-bold text-ana shrink-0">
                      {p.clubTag}
                    </span>
                  )}
                  <span className="font-semibold text-metin truncate">{p.handle}</span>
                  <span className="font-mono text-[11px] text-metin-soluk">({p.rating})</span>
                  {p.streak >= 2 && (
                    <span
                      className="inline-flex items-center text-safran"
                      title={
                        isEnglish()
                          ? `Streak ${p.streak} — next win earns 4 points`
                          : `Seri: ${p.streak} — Sonraki galibiyet 4 puan`
                      }
                    >
                      <Flame className="w-3.5 h-3.5 fill-current" />
                    </span>
                  )}
                  {(p.berserks ?? 0) > 0 && (
                    <span
                      className="text-[10px] font-mono font-bold text-safran shrink-0"
                      title={uiText('Berserk galibiyetleri', 'Berserk wins')}
                    >
                      ⚡{p.berserks}
                    </span>
                  )}
                </button>

                <div className="flex items-center gap-2.5 shrink-0 font-mono tabular">
                  <span className="text-[11px] text-metin-soluk">
                    {p.wins}/{p.draws}/{p.losses}
                  </span>
                  {detail.format === 'swiss' && (
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded bg-zemin border border-cizgi text-metin-soluk"
                      title={uiText('Buchholz Eşitlik Bozma', 'Buchholz tiebreak')}
                    >
                      BH {(p.buchholz ?? 0).toFixed(1)}
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded bg-zemin border border-cizgi font-extrabold text-ana">
                    {p.score}
                  </span>
                  {p.activeRoomCode && (
                    <button
                      type="button"
                      onClick={() => onEnterRoom(p.activeRoomCode!, true)}
                      className="p-1 rounded bg-[var(--bilgi-yuzey)] text-bilgi hover:opacity-80"
                      title={uiText('Maçı canlı izle', 'Watch live')}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
