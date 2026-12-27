import { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Compass,
  Crosshair,
  Loader2,
  Search,
  Target,
  UserSearch,
  X,
} from 'lucide-react';
import type { CloudGameRecord } from '../../../../shared/protocol';
import { getWorkerApiUrl } from '../../hooks/useChessRoom';
import type { OpeningInfo } from '../../hooks/useOpening';
import {
  buildPlayerDossier,
  cloudGamesToDossierInputs,
  fetchChessComDossierGames,
  fetchLichessDossierGames,
  type DossierOpeningRow,
  type DossierSource,
  type PlayerDossierReport,
} from '../../utils/playerDossier';

interface OpponentDossierPanelProps {
  en: boolean;
  initialSource?: DossierSource;
  initialUsername?: string;
  preloadedCloudGames?: CloudGameRecord[];
  ecoDict?: Record<string, OpeningInfo>;
  compact?: boolean;
  onLoadLine?: (lineSans: string, oppSide: 'w' | 'b') => void;
  onSaveCounterLine?: (lineSans: string, mySide: 'w' | 'b', title: string) => Promise<number | void> | void;
}

export function OpponentDossierPanel({
  en,
  initialSource = 'lichess',
  initialUsername = '',
  preloadedCloudGames,
  ecoDict,
  compact = false,
  onLoadLine,
  onSaveCounterLine,
}: OpponentDossierPanelProps) {
  const [source, setSource] = useState<DossierSource>(initialSource);
  const [username, setUsername] = useState(initialUsername);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<PlayerDossierReport | null>(null);
  const [sideTab, setSideTab] = useState<'w' | 'b'>('w');
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (initialUsername && initialUsername !== username) {
      setUsername(initialUsername);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUsername]);

  useEffect(() => {
    if (source !== 'cloudchess' || !preloadedCloudGames || !initialUsername) return;
    const inputs = cloudGamesToDossierInputs(preloadedCloudGames);
    const dossier = buildPlayerDossier(initialUsername, 'cloudchess', inputs, ecoDict);
    if (dossier.style.totalGames > 0) {
      setReport(dossier);
      setError(null);
      if (dossier.asWhite.length === 0 && dossier.asBlack.length > 0) setSideTab('b');
      else setSideTab('w');
    } else {
      setReport(null);
    }
  }, [source, preloadedCloudGames, initialUsername, ecoDict]);

  const runScout = async (targetName = username, targetSource = source) => {
    const clean = targetName.trim();
    if (!clean) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    setReport(null);

    try {
      let inputs;
      let resolvedName = clean;
      if (targetSource === 'lichess') {
        inputs = await fetchLichessDossierGames(clean, 80, controller.signal);
      } else if (targetSource === 'chesscom') {
        inputs = await fetchChessComDossierGames(clean, 80, controller.signal);
      } else {
        const res = await fetch(
          `${getWorkerApiUrl()}/api/users/${encodeURIComponent(clean)}/games`,
          { signal: controller.signal }
        );
        if (res.status === 404) throw new Error(`NOT_FOUND:${clean}`);
        if (!res.ok) throw new Error(`HTTP_${res.status}`);
        const data = (await res.json()) as {
          ok?: boolean;
          profile?: { handle?: string; username?: string };
          games?: CloudGameRecord[];
          error?: string;
        };
        if (!data.ok || !data.games) throw new Error(data.error || 'NOT_FOUND');
        resolvedName = data.profile?.handle || data.profile?.username || clean;
        inputs = cloudGamesToDossierInputs(data.games);
      }
      if (controller.signal.aborted) return;
      const dossier = buildPlayerDossier(resolvedName, targetSource, inputs, ecoDict);
      if (dossier.style.totalGames === 0) {
        setError(
          en
            ? `No standard games found for "${clean}".`
            : `"${clean}" için standart maç bulunamadı.`
        );
      } else {
        setReport(dossier);
        if (dossier.asWhite.length === 0 && dossier.asBlack.length > 0) setSideTab('b');
        else setSideTab('w');
      }
    } catch (e) {
      if (controller.signal.aborted) return;
      const msg = e instanceof Error ? e.message : '';
      if (msg.startsWith('NOT_FOUND')) {
        setError(en ? `Player "${clean}" not found.` : `"${clean}" oyuncusu bulunamadı.`);
      } else if (msg === 'RATE_LIMIT') {
        setError(en ? 'Rate limit reached — wait a moment.' : 'İstek sınırı aşıldı — biraz bekleyin.');
      } else {
        setError(en ? 'Could not build player dossier.' : 'Oyuncu dosyası oluşturulamadı.');
      }
    } finally {
      if (abortRef.current === controller) setLoading(false);
    }
  };

  useEffect(() => {
    if (compact && initialUsername.trim()) {
      void runScout(initialUsername, initialSource);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact, initialUsername, initialSource]);

  const handleSaveCounter = async (row: DossierOpeningRow, oppColor: 'w' | 'b') => {
    if (!onSaveCounterLine || !row.sampleLine) return;
    const mySide: 'w' | 'b' = oppColor === 'w' ? 'b' : 'w';
    await onSaveCounterLine(
      row.sampleLine,
      mySide,
      `${row.eco ? `${row.eco} ` : ''}${row.name}`
    );
    setSavedKey(`${oppColor}|${row.key}`);
    window.setTimeout(() => setSavedKey((cur) => (cur === `${oppColor}|${row.key}` ? null : cur)), 2000);
  };

  const activeRows = report ? (sideTab === 'w' ? report.asWhite : report.asBlack) : [];

  const body = (
    <div className="space-y-2.5 text-xs">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runScout();
        }}
        className="space-y-2"
      >
        <div className="flex flex-wrap gap-1" role="group" aria-label={en ? 'Dossier source' : 'Dosya kaynağı'}>
          {(
            [
              ['lichess', 'Lichess'],
              ['chesscom', 'Chess.com'],
              ['cloudchess', 'CloudChess'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={source === id}
              onClick={() => setSource(id)}
              className={`px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                source === id
                  ? 'bg-ana/15 border-ana text-ana'
                  : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-metin-soluk absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={
                source === 'cloudchess'
                  ? en ? 'CloudChess handle (e.g. Player#1234)…' : 'CloudChess kullanıcı adı / etiket…'
                  : en ? 'Opponent username…' : 'Rakip kullanıcı adı…'
              }
              aria-label={en ? 'Opponent username' : 'Rakip kullanıcı adı'}
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-zemin border border-cizgi text-xs text-metin placeholder:text-metin-soluk focus:outline-none focus:border-ana"
            />
          </div>
          {loading ? (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-metin font-semibold shrink-0"
            >
              <X className="w-3.5 h-3.5" /> {en ? 'Cancel' : 'İptal'}
            </button>
          ) : (
            <button
              type="submit"
              disabled={!username.trim()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-ana text-ana-ustu font-semibold disabled:opacity-40 shrink-0"
            >
              <Crosshair className="w-3.5 h-3.5" /> {en ? 'Scout' : 'Hazırlan'}
            </button>
          )}
        </div>
      </form>

      {loading && (
        <p role="status" className="text-[11px] text-metin-soluk inline-flex items-center gap-1.5">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-ana" />
          {en ? 'Analyzing opponent games & opening tree…' : 'Rakibin son maçları ve açılış ağacı taranıyor…'}
        </p>
      )}

      {error && (
        <p role="alert" className="p-2 rounded-lg bg-tehlike/15 border border-tehlike/40 text-tehlike text-[11px]">
          {error}
        </p>
      )}

      {report && (
        <div className="space-y-2.5">
          {/* Style Report Summary */}
          <div className="rounded-xl bg-zemin border border-cizgi p-2.5 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-metin truncate">{report.username}</strong>
              <span className="px-2 py-0.5 rounded-md bg-safran/15 border border-safran/40 text-safran font-semibold text-[10px]">
                {en ? report.style.archetypeEn : report.style.archetypeTr}
              </span>
            </div>
            <p className="text-[11px] text-metin-soluk leading-relaxed">
              {en ? report.style.summaryEn : report.style.summaryTr}
            </p>
            <div className="grid grid-cols-3 gap-1.5 pt-1 text-center font-mono text-[10px]">
              <div className="rounded-lg bg-yuzey border border-cizgi/70 p-1.5">
                <strong className="block text-xs text-ana">{report.style.scorePct}%</strong>
                <span className="text-metin-soluk">
                  {report.style.totalGames} {en ? 'games' : 'maç'}
                </span>
              </div>
              <div className="rounded-lg bg-yuzey border border-cizgi/70 p-1.5">
                <strong className="block text-xs text-metin">
                  {report.style.avgMoves || '—'}
                </strong>
                <span className="text-metin-soluk">{en ? 'Avg moves' : 'Ort. hamle'}</span>
              </div>
              <div className="rounded-lg bg-yuzey border border-cizgi/70 p-1.5">
                <strong className="block text-xs text-metin">
                  {report.style.shortGamePct}% / {report.style.endgamePct}%
                </strong>
                <span className="text-metin-soluk">{en ? 'Sharp / Endg' : 'Kısa / Son'}</span>
              </div>
            </div>
            {(report.firstMovesWhite.length > 0 ||
              report.firstMovesBlackVsE4.length > 0 ||
              report.firstMovesBlackVsD4.length > 0) && (
              <div className="pt-1.5 border-t border-cizgi/70 space-y-1 text-[10px]">
                {report.firstMovesWhite.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-metin-soluk font-semibold mr-0.5">
                      {en ? '1. White:' : '1. Beyaz:'}
                    </span>
                    {report.firstMovesWhite.map((m) => (
                      <span
                        key={`w-${m.san}`}
                        className="px-1.5 py-0.5 rounded bg-yuzey border border-cizgi font-mono text-metin"
                      >
                        1.{m.san} <span className="text-ana">{m.pct}%</span>
                      </span>
                    ))}
                  </div>
                )}
                {report.firstMovesBlackVsE4.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-metin-soluk font-semibold mr-0.5">
                      {en ? 'vs 1.e4:' : '1.e4’e:'}
                    </span>
                    {report.firstMovesBlackVsE4.map((m) => (
                      <span
                        key={`be4-${m.san}`}
                        className="px-1.5 py-0.5 rounded bg-yuzey border border-cizgi font-mono text-metin"
                      >
                        1...{m.san} <span className="text-safran">{m.pct}%</span>
                      </span>
                    ))}
                  </div>
                )}
                {report.firstMovesBlackVsD4.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-metin-soluk font-semibold mr-0.5">
                      {en ? 'vs 1.d4:' : '1.d4’e:'}
                    </span>
                    {report.firstMovesBlackVsD4.map((m) => (
                      <span
                        key={`bd4-${m.san}`}
                        className="px-1.5 py-0.5 rounded bg-yuzey border border-cizgi font-mono text-metin"
                      >
                        1...{m.san} <span className="text-safran">{m.pct}%</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Weak Target Lines */}
          {report.weakTargets.length > 0 && (
            <div className="rounded-xl bg-tehlike/10 border border-tehlike/35 p-2.5 space-y-1.5">
              <div className="text-[11px] font-bold text-tehlike inline-flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" />
                {en ? 'Target lines (opponent struggles here)' : 'Hedef hatlar (rakibin zorlandığı açılışlar)'}
              </div>
              <div className="space-y-1">
                {report.weakTargets.slice(0, 4).map(({ color, row }) => (
                  <div
                    key={`${color}-${row.key}`}
                    className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-zemin/90 border border-cizgi"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-metin truncate text-[11px]">
                        <span className="font-mono text-[10px] text-metin-soluk mr-1">
                          [{color === 'w' ? (en ? 'W' : 'B') : (en ? 'B' : 'S')}]
                        </span>
                        {row.eco && <span className="font-mono text-ana mr-1">{row.eco}</span>}
                        {row.name}
                      </div>
                      <div className="font-mono text-[10px] text-tehlike">
                        {row.scorePct}% ({row.wins}-{row.draws}-{row.losses})
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {onLoadLine && row.sampleLine && (
                        <button
                          type="button"
                          onClick={() => onLoadLine(row.sampleLine, color)}
                          className="p-1.5 rounded-md bg-yuzey-2 border border-cizgi hover:border-ana text-ana"
                          title={en ? 'Load line in explorer' : 'Hattı gezginde aç'}
                        >
                          <Compass className="w-3 h-3" />
                        </button>
                      )}
                      {onSaveCounterLine && row.sampleLine && (
                        <button
                          type="button"
                          onClick={() => void handleSaveCounter(row, color)}
                          className="px-1.5 py-1 rounded-md bg-ana/15 border border-ana/40 text-ana text-[10px] font-semibold"
                        >
                          {savedKey === `${color}|${row.key}`
                            ? en ? 'Saved' : 'Eklendi'
                            : en ? 'Prep' : 'Hazırla'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* White / Black Repertoire Breakdown */}
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-zemin border border-cizgi font-semibold text-[11px]">
              <button
                type="button"
                aria-pressed={sideTab === 'w'}
                onClick={() => setSideTab('w')}
                className={`py-1 rounded-md ${
                  sideTab === 'w' ? 'bg-ana text-ana-ustu' : 'text-metin-soluk hover:text-metin'
                }`}
              >
                {en ? 'As White' : 'Beyazla'} ({report.style.whiteGames})
                {report.style.whiteScorePct !== null ? ` · ${report.style.whiteScorePct}%` : ''}
              </button>
              <button
                type="button"
                aria-pressed={sideTab === 'b'}
                onClick={() => setSideTab('b')}
                className={`py-1 rounded-md ${
                  sideTab === 'b' ? 'bg-ana text-ana-ustu' : 'text-metin-soluk hover:text-metin'
                }`}
              >
                {en ? 'As Black' : 'Siyahla'} ({report.style.blackGames})
                {report.style.blackScorePct !== null ? ` · ${report.style.blackScorePct}%` : ''}
              </button>
            </div>

            <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
              {activeRows.length === 0 ? (
                <p className="text-[11px] text-metin-soluk text-center py-2">
                  {en ? 'No games recorded with this color.' : 'Bu renkle maç kaydı bulunamadı.'}
                </p>
              ) : (
                activeRows.map((row) => (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg bg-zemin border border-cizgi"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-metin truncate text-[11px]">
                        {row.eco && <span className="font-mono text-ana mr-1">{row.eco}</span>}
                        {row.name}
                      </div>
                      <div className="font-mono text-[10px] text-metin-soluk">
                        {row.games} {en ? 'g' : 'm'} · {row.wins}W-{row.draws}D-{row.losses}L ·{' '}
                        <span className={row.isWeakTarget ? 'text-tehlike font-bold' : 'text-ana font-semibold'}>
                          {row.scorePct}%
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {onLoadLine && row.sampleLine && (
                        <button
                          type="button"
                          onClick={() => onLoadLine(row.sampleLine, sideTab)}
                          className="p-1.5 rounded-md bg-yuzey-2 border border-cizgi hover:border-ana text-metin hover:text-ana"
                          title={en ? 'Explore line' : 'Gezginde incele'}
                        >
                          <Compass className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onSaveCounterLine && row.sampleLine && (
                        <button
                          type="button"
                          onClick={() => void handleSaveCounter(row, sideTab)}
                          className="p-1.5 rounded-md bg-yuzey-2 border border-cizgi hover:border-ana text-ana"
                          title={en ? 'Save counter-line to repertoire' : 'Karşı hattı repertuvara ekle'}
                        >
                          <BookmarkPlus className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (compact) return body;

  return (
    <details className="kart p-3 text-xs">
      <summary className="cursor-pointer font-bold text-sm text-metin flex items-center gap-2">
        <UserSearch className="w-4 h-4 text-safran shrink-0" />
        <span className="flex-1">
          {en ? 'Player Dossier & Opponent Prep' : 'Oyuncu Dosyası ve Rakip Hazırlığı'}
        </span>
        <span className="text-[10px] font-mono text-metin-soluk">ChessBase</span>
      </summary>
      <div className="mt-3">{body}</div>
    </details>
  );
}
