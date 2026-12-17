import { useMemo } from 'react';
import type { RepertoireEntry, StoredGameRecord } from '../storage/idb';
import { practiceFromGames, type PracticePosition } from '../utils/gamePractice';

export function GamePractice({ games, repertoire, side, en, onImport, onStart }: {
  games: StoredGameRecord[];
  repertoire: RepertoireEntry[];
  side: 'w' | 'b' | 'both';
  en: boolean;
  onImport: () => void;
  onStart: (positions: PracticePosition[]) => void;
}) {
  const { eligible, analyzed, ranked } = useMemo(
    () => practiceFromGames(games, repertoire, side), [games, repertoire, side]
  );
  const session = ranked.slice(0, 10);
  return (
    <section className="rounded-xl border border-cizgi bg-zemin p-3 text-xs space-y-2">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h3 className="font-bold text-sm">{en ? 'Learn from your games' : 'Maçlarından öğren'}</h3>
        <button className="text-ana font-semibold p-1" onClick={onImport}>
          {en ? 'Import & analyze' : 'İçe aktar ve analiz et'}
        </button>
      </div>
      <p className="text-metin-soluk">
        {en ? `Games with a known side · ${eligible}  |  Analyzed · ${analyzed}  |  Positions · ${ranked.length}`
          : `${eligible} maç · ${analyzed} analiz · ${ranked.length} konum`}
      </p>
      {session.length ? <>
        <p>{en ? 'Practice repertoire deviations and analyzed mistakes costing at least one pawn. Answered positions enter FSRS.'
          : 'Repertuvardan sapmaları veya en az bir piyon değerinde puan kaybettiğin hamleleri çalış. Yanıtladığın konumlar FSRS’ye kaydedilir.'}</p>
        <button className="bg-ana text-ana-ustu font-bold w-full rounded-lg py-2" onClick={() => onStart(session)}>
          {en ? `Practice now (${session.length})` : `Şimdi çalış (${session.length})`}
        </button>
      </> : <p className="text-metin-soluk">{!eligible
        ? (en ? 'Import finished games from Lichess or Chess.com, or include your player name with a PGN.'
          : 'Lichess veya Chess.com’dan bitmiş maçlarını içe aktar. PGN kullanıyorsan oyuncu adını belirt.')
        : (en ? 'No new positions to review. Analyze more games or save a repertoire line to compare.'
          : 'Çalışılacak yeni konum yok. Başka maçları analiz et veya karşılaştırmak için repertuvarına bir varyant ekle.')}</p>}
    </section>
  );
}
