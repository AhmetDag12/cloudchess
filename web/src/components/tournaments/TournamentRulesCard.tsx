import { uiText } from '../../i18n/language.ts';
import type { TournamentFormat } from '../../../../shared/protocol';

interface TournamentRulesCardProps {
  format?: TournamentFormat;
  currentRound?: number;
  totalRounds?: number;
  allowBerserk?: boolean;
}

export function TournamentRulesCard({
  format,
  currentRound,
  totalRounds,
  allowBerserk,
}: TournamentRulesCardProps) {
  if (format === 'swiss') {
    return (
      <div className="kart p-3.5 space-y-1.5 text-xs text-metin-soluk">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-metin">
            {uiText('İsviçre (Swiss) Kuralları', 'Swiss scoring rules')}
          </span>
          <span className="font-mono text-[11px] font-semibold text-safran">
            {uiText(
              `Tur ${currentRound ?? 0} / ${totalRounds ?? 5}`,
              `Round ${currentRound ?? 0} / ${totalRounds ?? 5}`
            )}
          </span>
        </div>
        <div>
          {uiText('• Galibiyet:', '• Win:')}{' '}
          <span className="font-mono font-bold text-ana">{uiText('+1 puan', '+1 point')}</span>
        </div>
        <div>
          {uiText('• Beraberlik:', '• Draw:')}{' '}
          <span className="font-mono font-bold text-metin">{uiText('+0.5 puan', '+0.5 points')}</span>
        </div>
        <div>{uiText('• Mağlubiyet: 0 puan', '• Loss: 0 points')}</div>
        <div>{uiText('• Bay (tek sayıda oyuncu): +1 puan', '• Bye (odd player count): +1 point')}</div>
        <div>{uiText('• Eşitlik bozma: Buchholz puanı', '• Tie-break: Buchholz score')}</div>
      </div>
    );
  }

  return (
    <div className="kart p-3.5 space-y-1.5 text-xs text-metin-soluk">
      <div className="font-bold text-metin">
        {format === 'team_battle'
          ? uiText('Takım Savaşı Kuralları', 'Team Battle scoring rules')
          : uiText('Arena Puanlama Kuralları', 'Arena scoring rules')}
      </div>
      <div>
        {uiText('• Galibiyet:', '• Win')}{' '}
        <span className="font-mono font-bold text-ana">{uiText('+2 puan', '+2 points')}</span>
      </div>
      <div>
        {uiText('• 2+ Üst Üste Galibiyet Serisi:', '• Winning streak of 2 or more')}{' '}
        <span className="font-mono font-bold text-safran">{uiText('+4 puan', '+4 points')}</span>
      </div>
      {allowBerserk !== false && (
        <div>
          {uiText('• ⚡ Berserk (yarı süre, artış yok): Galibiyette', '• ⚡ Berserk (half clock, no increment): Win adds')}{' '}
          <span className="font-mono font-bold text-safran">{uiText('+1 bonus puan', '+1 bonus point')}</span>
        </div>
      )}
      <div>
        {uiText('• Beraberlik:', '• Draw')}{' '}
        <span className="font-mono font-bold text-metin">{uiText('+1 puan', '+1 point')}</span>{' '}
        {uiText('(seriyi bozar)', '(breaks streak)')}
      </div>
      <div>{uiText('• Mağlubiyet: 0 puan', '• Loss — 0 points')}</div>
      {format === 'team_battle' && (
        <div>
          {uiText(
            '• Kulüp puanı: Her kulübün en yüksek puanlı liderlerinin toplamı.',
            '• Club score: Sum of each club’s top-scoring leaders.'
          )}
        </div>
      )}
    </div>
  );
}
