import { useMemo, useState } from 'react';
import { Award, Crown, Eye, Flame, Medal, Table2, Trophy } from 'lucide-react';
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
  const [viewMode, setViewMode] = useState<'standings' | 'crosstable'>('standings');

  const { perfByUser, rankByUser, crossRounds, crossCells } = useMemo(() => {
    const ratingByUser = new Map<string, number>();
    const rankMap = new Map<string, number>();
    detail.players.forEach((p, idx) => {
      ratingByUser.set(p.userId, p.rating);
      rankMap.set(p.userId, idx + 1);
    });

    const stats = new Map<string, { oppSum: number; score: number; games: number }>();
    const addPerf = (uid: string, oppUid: string, pts: number) => {
      const oppR = ratingByUser.get(oppUid);
      if (oppR === undefined) return;
      const cur = stats.get(uid) ?? { oppSum: 0, score: 0, games: 0 };
      cur.oppSum += oppR;
      cur.score += pts;
      cur.games += 1;
      stats.set(uid, cur);
    };

    const roundsSet = new Set<number>();
    const cells = new Map<string, { text: string; tone: 'win' | 'loss' | 'draw' | 'live' }>();
    const allGames = [...detail.recentGames, ...detail.activeGames];
    allGames.forEach((g, idx) => {
      const r = g.round ?? idx + 1;
      if (g.round) roundsSet.add(g.round);
      const wRank = rankMap.get(g.whiteUserId) ?? '?';
      const bRank = rankMap.get(g.blackUserId) ?? '?';
      if (g.result === '1-0') {
        addPerf(g.whiteUserId, g.blackUserId, 1);
        addPerf(g.blackUserId, g.whiteUserId, 0);
        if (g.round) {
          cells.set(`${g.whiteUserId}:${r}`, { text: `+${bRank}W`, tone: 'win' });
          cells.set(`${g.blackUserId}:${r}`, { text: `-${wRank}B`, tone: 'loss' });
        }
      } else if (g.result === '0-1') {
        addPerf(g.whiteUserId, g.blackUserId, 0);
        addPerf(g.blackUserId, g.whiteUserId, 1);
        if (g.round) {
          cells.set(`${g.whiteUserId}:${r}`, { text: `-${bRank}W`, tone: 'loss' });
          cells.set(`${g.blackUserId}:${r}`, { text: `+${wRank}B`, tone: 'win' });
        }
      } else if (g.result === '1/2-1/2') {
        addPerf(g.whiteUserId, g.blackUserId, 0.5);
        addPerf(g.blackUserId, g.whiteUserId, 0.5);
        if (g.round) {
          cells.set(`${g.whiteUserId}:${r}`, { text: `=${bRank}W`, tone: 'draw' });
          cells.set(`${g.blackUserId}:${r}`, { text: `=${wRank}B`, tone: 'draw' });
        }
      } else if (g.round) {
        cells.set(`${g.whiteUserId}:${r}`, { text: `*${bRank}W`, tone: 'live' });
        cells.set(`${g.blackUserId}:${r}`, { text: `*${wRank}B`, tone: 'live' });
      }
    });

    const perfMap = new Map<string, number>();
    for (const [uid, s] of stats.entries()) {
      if (s.games < 2) continue;
      const avgOpp = s.oppSum / s.games;
      const ratio = s.score / s.games;
      const dp = Math.max(-400, Math.min(400, Math.round(800 * (ratio - 0.5))));
      perfMap.set(uid, Math.round(avgOpp + dp));
    }

    const rounds = Array.from(roundsSet).sort((a, b) => a - b);
    return { perfByUser: perfMap, rankByUser: rankMap, crossRounds: rounds, crossCells: cells };
  }, [detail.players, detail.recentGames, detail.activeGames]);

  const canCrossTable = detail.format === 'swiss' && crossRounds.length > 0;
  const showPodium =
    detail.players.length >= 3 && (detail.status === 'running' || detail.status === 'finished');
  const podium = showPodium ? detail.players.slice(0, 3) : [];
  void rankByUser;

  return (
    <div className="space-y-3">
      {podium.length === 3 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {podium.map((p, idx) => {
            const Icon = idx === 0 ? Crown : idx === 1 ? Medal : Award;
            const cls =
              idx === 0
                ? 'border-safran/60 bg-safran/10'
                : idx === 1
                  ? 'border-[var(--bilgi-cizgi)] bg-[var(--bilgi-yuzey)]'
                  : 'border-ana/45 bg-ana/10';
            const iconCls = idx === 0 ? 'text-safran' : idx === 1 ? 'text-bilgi' : 'text-ana';
            const perf = perfByUser.get(p.userId);
            return (
              <button
                key={p.userId}
                type="button"
                onClick={() => onSelectPlayer(p.userId)}
                className={`kart p-3 text-left border space-y-1 hover:opacity-95 transition-opacity ${cls}`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className={`inline-flex items-center gap-1 font-mono font-extrabold ${iconCls}`}>
                    <Icon className="w-3.5 h-3.5" /> #{idx + 1}
                  </span>
                  <span className="font-mono font-extrabold text-ana tabular">{p.score} pts</span>
                </div>
                <div className="flex items-center gap-1.5 min-w-0">
                  <TitleBadge title={p.title} size="xs" />
                  <span className="font-bold text-xs text-metin truncate">{p.handle}</span>
                </div>
                <div className="text-[10px] font-mono text-metin-soluk flex items-center justify-between tabular">
                  <span>{p.wins}/{p.draws}/{p.losses}</span>
                  <span>{perf ? `Perf ${perf}` : `ELO ${p.rating}`}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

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
        <div className="px-3.5 py-2.5 bg-yuzey-2 border-b border-cizgi flex items-center justify-between gap-2 text-xs font-bold">
          <span className="flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-safran" />
            {uiText('Puan Durumu (', 'Standings (')}
            {detail.playerCount}/{detail.maxPlayers})
          </span>
          <div className="flex items-center gap-2">
            {canCrossTable && (
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'standings' ? 'crosstable' : 'standings'))}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                  viewMode === 'crosstable'
                    ? 'bg-ana/15 border-ana text-ana'
                    : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                }`}
              >
                <Table2 className="w-3 h-3" />
                {viewMode === 'crosstable'
                  ? uiText('Liste', 'Standings')
                  : uiText('Çapraz Tablo', 'Cross-Table')}
              </button>
            )}
            <span className="text-[11px] font-normal text-metin-soluk hidden sm:inline">
              {detail.format === 'swiss'
                ? uiText('İsviçre (Buchholz)', 'Swiss (Buchholz)')
                : detail.format === 'team_battle'
                  ? uiText('Takım Savaşı', 'Team Battle')
                  : uiText('Arena Puanlama', 'Arena scoring')}
            </span>
          </div>
        </div>
        {detail.players.length === 0 ? (
          <div className="p-6 text-center text-xs text-metin-soluk">
            {uiText('Henüz katılımcı yok.', 'No participants yet.')}
          </div>
        ) : viewMode === 'crosstable' && canCrossTable ? (
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] font-mono tabular border-collapse">
              <thead>
                <tr className="bg-zemin border-b border-cizgi text-metin-soluk">
                  <th className="py-2 px-2 text-left">#</th>
                  <th className="py-2 px-2 text-left font-sans">{uiText('Oyuncu', 'Player')}</th>
                  {crossRounds.map((r) => (
                    <th key={r} className="py-2 px-1.5 text-center">
                      R{r}
                    </th>
                  ))}
                  <th className="py-2 px-2 text-right">{uiText('Puan', 'Pts')}</th>
                  <th className="py-2 px-2 text-right">BH</th>
                  <th className="py-2 px-2 text-right">Perf</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cizgi/60">
                {detail.players.map((p, idx) => {
                  const perf = perfByUser.get(p.userId);
                  return (
                    <tr key={p.userId} className={myUserId === p.userId ? 'bg-ana/10' : ''}>
                      <td className="py-1.5 px-2 font-bold text-metin-soluk">{idx + 1}</td>
                      <td className="py-1.5 px-2 font-sans">
                        <button
                          type="button"
                          onClick={() => onSelectPlayer(p.userId)}
                          className="font-semibold text-metin hover:underline truncate max-w-[140px] block text-left"
                        >
                          {p.handle}
                        </button>
                      </td>
                      {crossRounds.map((r) => {
                        const cell = crossCells.get(`${p.userId}:${r}`);
                        const toneCls = !cell
                          ? 'text-metin-soluk/50'
                          : cell.tone === 'win'
                            ? 'text-ana font-bold'
                            : cell.tone === 'loss'
                              ? 'text-tehlike'
                              : cell.tone === 'live'
                                ? 'text-safran font-bold'
                                : 'text-metin';
                        return (
                          <td key={r} className={`py-1.5 px-1.5 text-center ${toneCls}`}>
                            {cell ? cell.text : '–'}
                          </td>
                        );
                      })}
                      <td className="py-1.5 px-2 text-right font-extrabold text-ana">{p.score}</td>
                      <td className="py-1.5 px-2 text-right text-metin-soluk">{(p.buchholz ?? 0).toFixed(1)}</td>
                      <td className="py-1.5 px-2 text-right text-metin-soluk">{perf ?? '–'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="divide-y divide-cizgi/60">
            {detail.players.map((p, idx) => {
              const perf = perfByUser.get(p.userId);
              return (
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
                    {(p.byes ?? 0) > 0 && (
                      <span
                        className="px-1 py-0.5 rounded bg-yuzey-2 border border-cizgi text-[9px] font-mono font-semibold text-metin-soluk shrink-0"
                        title={uiText('Bay (rakipsiz tur) sayısı', 'Byes received')}
                      >
                        BYE{p.byes && p.byes > 1 ? `×${p.byes}` : ''}
                      </span>
                    )}
                  </button>

                  <div className="flex items-center gap-2 shrink-0 font-mono tabular">
                    {perf !== undefined && (
                      <span
                        className="hidden sm:inline text-[10px] px-1.5 py-0.5 rounded bg-zemin border border-cizgi text-metin-soluk"
                        title={uiText('Tahmini turnuva performans reytingi', 'Estimated performance rating')}
                      >
                        Perf {perf}
                      </span>
                    )}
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
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
