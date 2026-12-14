import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import {
  ArrowLeft,
  ArrowUpDown,
  BookOpen,
  Cloud,
  Copy,
  Cpu,
  Download,
  FileText,
  ImageDown,
  Layers,
  Play,
  RotateCcw,
  Settings,
  Swords,
} from 'lucide-react';
import type { Color, PromotionPiece } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import { analyzePgn, type GameAnalysis } from '../engine/analyzer';
import { StockfishClient, type EngineEval } from '../engine/stockfish';
import { getWorkerApiUrl } from '../hooks/useChessRoom';
import { fetchLichessCloudEval, formatEvalScore, uciLineToSan } from '../utils/cloudEval';
import { useOpening } from '../hooks/useOpening';
import { useI18n } from '../i18n';
import { updateGameAccuracy, type SavedGame } from '../storage/history';
import { updateStoredGameAnalysis } from '../storage/idb';
import type { UserSettings } from '../storage/settings';
import { buildPersistedAnalysisSummary } from '../utils/analysisPersistence';
import {
  buildAnalysisArrows,
  buildReplayPositions,
  copyToClipboard,
  isLegalPromotion,
} from '../utils/chessHelpers';
import {
  queryLichessExplorer,
  queryOfflineEcoMoves,
  type ExplorerMoveItem,
} from '../utils/openingExplorer';
import { downloadShareCardPng } from '../utils/shareCard';
import { Board } from './Board';
import { BoardMoveControls } from './BoardMoveControls';
import { BoardStage } from './BoardStage';
import { EvalBar } from './EvalBar';
import { StudioMenuIcon } from './MenuIcons';
import { MistakeTrainer } from './MistakeTrainer';
import { MoveList } from './MoveList';
import { PlayerBar } from './PlayerBar';
import { PostGameAnalysisSection } from './PostGameAnalysisSection';
import { PromotionModal } from './PromotionModal';

export interface ReviewContext {
  id?: string;
  isCloudGame?: boolean;
  pgn: string;
  initialFen?: string;
  result?: string;
  whiteName?: string;
  blackName?: string;
  openingLabel?: string;
  autoAnalyze?: boolean;
}

interface AnalysisSandboxViewProps {
  initial?: ReviewContext;
  authToken?: string;
  settings: UserSettings;
  onBack: () => void;
  onOpenSettings: () => void;
  onOpenImport?: () => void;
  onHistoryUpdated?: () => void;
  onCreateRoomFromFen: (fen: string) => void;
  onPlayBotFromFen: (fen: string) => void;
}

export function AnalysisSandboxView({
  initial,
  authToken,
  settings,
  onBack,
  onOpenSettings,
  onOpenImport,
  onHistoryUpdated,
  onCreateRoomFromFen,
  onPlayBotFromFen,
}: AnalysisSandboxViewProps) {
  const { t } = useI18n();
  const [pgn, setPgn] = useState(initial?.pgn || '');
  const [initialFen, setInitialFen] = useState<string | undefined>(initial?.initialFen);
  const [importText, setImportText] = useState('');
  const [importErr, setImportErr] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);

  const [analysis, setAnalysis] = useState<GameAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState<{ cur: number; total: number } | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [selectedPly, setSelectedPly] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mistakeTrainerOpen, setMistakeTrainerOpen] = useState(false);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [resetSig, setResetSig] = useState(0);

  // Canlı tek-konum değerlendirmesi (serbest varyant gezerken)
  const [liveEval, setLiveEval] = useState<EngineEval | undefined>(undefined);
  const [multiPvCount, setMultiPvCount] = useState<1 | 3>(3);
  const [cloudEnabled, setCloudEnabled] = useState(true);
  const [forceLocal, setForceLocal] = useState(false);
  const [explorerMoves, setExplorerMoves] = useState<ExplorerMoveItem[]>([]);
  const [tablebaseText, setTablebaseText] = useState<string | null>(null);

  const abortAnalysisRef = useRef<AbortController | null>(null);
  const liveSfRef = useRef<StockfishClient | null>(null);
  const liveAbortRef = useRef<AbortController | null>(null);

  const opening = useOpening(pgn);
  const replay = useMemo(() => buildReplayPositions(pgn, initialFen), [pgn, initialFen]);
  const totalPlies = replay.moves.length;
  const clampedPly = Math.min(selectedPly, totalPlies);

  const selectedAnalyzedMove =
    analysis && clampedPly > 0 ? analysis.moves[clampedPly - 1] : undefined;

  const currentFen = analysis
    ? selectedAnalyzedMove
      ? selectedAnalyzedMove.fenAfter
      : replay.fens[0]
    : replay.fens[clampedPly] || replay.fens[0];

  const currentLastMove: [Key, Key] | undefined = analysis
    ? selectedAnalyzedMove
      ? [selectedAnalyzedMove.uci.slice(0, 2) as Key, selectedAnalyzedMove.uci.slice(2, 4) as Key]
      : undefined
    : replay.lastMoves[clampedPly];

  const runFullAnalysis = async (targetPgn: string, targetFen?: string) => {
    if (!targetPgn) return;
    abortAnalysisRef.current?.abort();
    const controller = new AbortController();
    abortAnalysisRef.current = controller;

    setAnalysis(null);
    setAnalysisError(null);
    setAnalyzing({ cur: 0, total: 1 });

    try {
      const res = await analyzePgn(
        targetPgn,
        (cur, total) => setAnalyzing({ cur, total }),
        settings.analysisDepth,
        controller.signal,
        targetFen
      );
      setAnalysis(res);
      setSelectedPly(res.moves.length);
      const summary = buildPersistedAnalysisSummary(
        res,
        targetPgn,
        settings.analysisDepth,
        opening
      );
      if (initial?.id) {
        updateGameAccuracy(initial.id, res.whiteAccuracy, res.blackAccuracy, summary);
        void updateStoredGameAnalysis(initial.id, summary, {
          pgn: targetPgn,
          initialFen: targetFen,
          whiteName: initial.whiteName,
          blackName: initial.blackName,
          result: initial.result,
          opening: initial.openingLabel,
        });
        onHistoryUpdated?.();
        if (initial.isCloudGame && authToken) {
          fetch(`${getWorkerApiUrl()}/api/games/${encodeURIComponent(initial.id)}/accuracy`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              whiteAccuracy: res.whiteAccuracy,
              blackAccuracy: res.blackAccuracy,
              opening: opening ? `${opening.eco} ${opening.name}` : initial.openingLabel,
            }),
          }).catch(() => {});
        }
      } else {
        void updateStoredGameAnalysis(`SANDBOX_${Date.now()}`, summary, {
          source: 'pgn',
          pgn: targetPgn,
          initialFen: targetFen,
          whiteName: initial?.whiteName || 'Beyaz',
          blackName: initial?.blackName || 'Siyah',
          result: initial?.result || '*',
          opening: opening ? `${opening.eco} ${opening.name}` : initial?.openingLabel || '',
        });
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setAnalysisError('Stockfish analizi başarısız oldu.');
      }
    } finally {
      setAnalyzing(null);
    }
  };

  // İlk açılışta autoAnalyze istenmişse başlat
  useEffect(() => {
    if (initial?.autoAnalyze && initial.pgn) {
      runFullAnalysis(initial.pgn, initial.initialFen);
    } else {
      setSelectedPly(replay.moves.length);
    }
    return () => {
      abortAnalysisRef.current?.abort();
      liveAbortRef.current?.abort();
      liveSfRef.current?.terminate();
    };
  }, [initial?.id, initial?.pgn, initial?.initialFen, settings.analysisDepth]);

  useEffect(() => {
    setForceLocal(false);
  }, [currentFen]);

  // Analiz yoksa mevcut konum için Lichess Cloud Eval + yerel Stockfish MultiPV değerlendirmesi çalıştır
  useEffect(() => {
    if (analysis || analyzing || mistakeTrainerOpen) return;
    liveAbortRef.current?.abort();
    const controller = new AbortController();
    liveAbortRef.current = controller;

    const timer = window.setTimeout(async () => {
      try {
        if (cloudEnabled && !forceLocal) {
          const cloudEv = await fetchLichessCloudEval(currentFen, multiPvCount, controller.signal);
          if (!controller.signal.aborted && cloudEv) {
            setLiveEval(cloudEv);
            return;
          }
        }
        if (controller.signal.aborted) return;
        if (!liveSfRef.current) liveSfRef.current = new StockfishClient();
        const ev = await liveSfRef.current.evaluateFenMultiPv(currentFen, {
          depth: Math.max(12, Math.min(16, settings.analysisDepth)),
          multiPv: multiPvCount,
          signal: controller.signal,
          onUpdate: (partial) => {
            if (!controller.signal.aborted) setLiveEval(partial);
          },
        });
        if (!controller.signal.aborted) setLiveEval(ev);
      } catch {
        // ignore
      }
    }, 160);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    currentFen,
    analysis,
    analyzing,
    mistakeTrainerOpen,
    multiPvCount,
    cloudEnabled,
    forceLocal,
    settings.analysisDepth,
  ]);

  // Lichess Açılış Kaşifi & Syzygy Oyunsonu (çevrimiçiyse, sessiz hata korumalı)
  useEffect(() => {
    if (mistakeTrainerOpen) return;
    const controller = new AbortController();

    const pieces = currentFen.split(' ')[0].replace(/[^pnbrqkPNBRQK]/g, '').length;
    setExplorerMoves([]);
    setTablebaseText(null);

    if (pieces <= 7) {
      fetch(`https://tablebase.lichess.ovh/standard?fen=${encodeURIComponent(currentFen)}`, {
        signal: controller.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { category?: string; dtm?: number; moves?: Array<{ san: string }> } | null) => {
          if (!data?.category) return;
          const map: Record<string, string> = {
            win: 'Kazanıyor',
            loss: 'Kaybediyor',
            draw: 'Berabere',
            'cursed-win': 'Teorik Galibiyet (50 hamle)',
            'blessed-loss': 'Kurtarılabilir (50 hamle)',
          };
          const best = data.moves?.[0]?.san ? ` • En iyi: ${data.moves[0].san}` : '';
          setTablebaseText(`Syzygy Oyunsonu: ${map[data.category] || data.category}${best}`);
        })
        .catch(() => {});
    } else if (clampedPly <= 24) {
      queryLichessExplorer(currentFen, 'masters', controller.signal)
        .then(async (res) => {
          if (controller.signal.aborted) return;
          if (res.moves.length > 0) {
            setExplorerMoves(res.moves.slice(0, 5));
            return;
          }
          const ecoRes = await queryOfflineEcoMoves(currentFen);
          if (!controller.signal.aborted) {
            setExplorerMoves(ecoRes.moves.slice(0, 5));
          }
        })
        .catch(() => {});
    }

    return () => controller.abort();
  }, [currentFen, clampedPly, mistakeTrainerOpen]);

  // Klavye ok tuşları
  useEffect(() => {
    if (mistakeTrainerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowLeft') setSelectedPly((p) => Math.max(0, p - 1));
      if (e.key === 'ArrowRight') setSelectedPly((p) => Math.min(totalPlies, p + 1));
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedPly(0);
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedPly(totalPlies);
      }
      if (e.key === 'f' || e.key === 'F') setFlipped((f) => !f);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [totalPlies, mistakeTrainerOpen]);

  const applySandboxMove = (from: string, to: string, promotion?: PromotionPiece) => {
    try {
      const c = initialFen ? new Chess(initialFen) : new Chess();
      if (pgn) {
        const src = new Chess();
        src.loadPgn(pgn);
        const hist = src.history({ verbose: true }).slice(0, clampedPly);
        for (const h of hist) c.move(h);
      }
      const played = c.move({ from, to, ...(promotion ? { promotion } : {}) });
      soundEngine.playForMove(played, c.isCheck());
      if (initialFen) {
        c.setHeader('SetUp', '1');
        c.setHeader('FEN', initialFen);
      }
      const nextPgn = c.pgn();
      setAnalysis(null);
      setPgn(nextPgn);
      setSelectedPly(c.history().length);
    } catch {
      setResetSig((n) => n + 1);
    }
  };

  const handleBoardMove = (from: string, to: string) => {
    if (isLegalPromotion(currentFen, from, to)) {
      setPendingPromo({ from, to });
      return;
    }
    applySandboxMove(from, to);
  };

  const handleImport = () => {
    const raw = importText.trim();
    if (!raw) return;
    setImportErr(null);

    // Önce FEN dene
    if (raw.split(' ').length >= 4 && raw.includes('/') && !raw.includes('1.')) {
      try {
        const c = new Chess(raw);
        setAnalysis(null);
        setInitialFen(c.fen());
        setPgn('');
        setSelectedPly(0);
        setShowImport(false);
        return;
      } catch {
        // PGN olarak dene
      }
    }

    try {
      const c = new Chess();
      c.loadPgn(raw);
      const headerFen = c.getHeaders().FEN;
      setAnalysis(null);
      setInitialFen(headerFen || undefined);
      setPgn(c.pgn());
      setSelectedPly(c.history().length);
      setShowImport(false);
    } catch {
      setImportErr('Geçerli bir FEN pozisyonu veya PGN metni yapıştırın.');
    }
  };

  const arrows = useMemo(() => {
    if (selectedAnalyzedMove) return buildAnalysisArrows(selectedAnalyzedMove);
    if (!analysis && liveEval) {
      if (liveEval.lines && liveEval.lines.length > 0) {
        const brushes = ['green', 'blue', 'yellow'] as const;
        const seen = new Set<string>();
        const out: Array<{ orig: Key; dest: Key; brush: 'green' | 'blue' | 'yellow' }> = [];
        for (const line of liveEval.lines.slice(0, multiPvCount)) {
          const uci = line.pvUci[0];
          if (!uci || uci.length < 4) continue;
          const orig = uci.slice(0, 2) as Key;
          const dest = uci.slice(2, 4) as Key;
          const pairKey = `${orig}${dest}`;
          if (seen.has(pairKey)) continue;
          seen.add(pairKey);
          out.push({ orig, dest, brush: brushes[out.length] ?? 'yellow' });
          if (out.length >= 3) break;
        }
        if (out.length > 0) return out;
      }
      if (liveEval.bestMove && liveEval.bestMove.length >= 4) {
        return [
          {
            orig: liveEval.bestMove.slice(0, 2) as Key,
            dest: liveEval.bestMove.slice(2, 4) as Key,
            brush: 'green' as const,
          },
        ];
      }
    }
    return [];
  }, [selectedAnalyzedMove, analysis, liveEval, multiPvCount]);

  const activeEval = analysis
    ? selectedAnalyzedMove
      ? selectedAnalyzedMove.evalAfter
      : (analysis.initialEval ?? analysis.moves[0]?.evalBefore)
    : liveEval;
  const turnColor: Color = currentFen.split(' ')[1] === 'b' ? 'b' : 'w';
  const topColor: Color = flipped ? 'w' : 'b';
  const bottomColor: Color = flipped ? 'b' : 'w';
  const whiteName = initial?.whiteName || 'Beyaz';
  const blackName = initial?.blackName || 'Siyah';

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      <header className="flex items-center justify-between px-3 py-2.5 border-b border-cizgi bg-yuzey">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
            aria-label="Geri"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-sm font-bold truncate">
              {initial?.result ? `Maç Analizi (${initial.result})` : 'Analiz Tahtası & FEN / PGN'}
            </h2>
            <p className="text-[11px] text-ana truncate">
              {opening ? `${opening.eco} — ${opening.name}` : initial?.openingLabel || 'Serbest İnceleme'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowImport((v) => !v)}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-ana" /> FEN / PGN
          </button>
          <button
            onClick={() => setFlipped((f) => !f)}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin transition-colors"
            title="Tahtayı Çevir"
          >
            <ArrowUpDown className="w-4 h-4" />
          </button>
          <button
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin transition-colors"
            title="Ayarlar"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto p-3 sm:p-4 space-y-4">
        {showImport && (
          <div className="bg-yuzey border border-cizgi rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-metin">FEN veya PGN İçe Aktar</span>
              <button
                onClick={() => {
                  setInitialFen(undefined);
                  setPgn('');
                  setAnalysis(null);
                  setSelectedPly(0);
                  setShowImport(false);
                }}
                className="inline-flex items-center gap-1 text-metin-soluk hover:text-metin"
              >
                <RotateCcw className="w-3 h-3" /> Başlangıç Konumu
              </button>
            </div>
            <textarea
              rows={3}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="FEN satırı veya PGN hamlelerini buraya yapıştırın..."
              className="w-full p-2.5 rounded-xl bg-zemin border border-cizgi font-mono text-xs text-metin focus:outline-none focus:border-safran"
            />
            {importErr && <p className="text-xs text-tehlike">{importErr}</p>}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleImport}
                className="px-3.5 py-1.5 rounded-xl bg-safran hover:opacity-95 text-safran-ustu text-xs font-semibold"
              >
                Tahtaya Yükle
              </button>
              <button
                onClick={() => copyToClipboard(currentFen)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin text-xs transition-colors"
              >
                <Copy className="w-3.5 h-3.5" /> Mevcut FEN Kopyala
              </button>
              {onOpenImport && (
                <button
                  type="button"
                  onClick={() => {
                    setShowImport(false);
                    onOpenImport();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-ana/15 border border-ana/45 hover:bg-ana/25 text-ana text-xs font-semibold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Lichess / Chess.com İçe Aktar
                </button>
              )}
            </div>
          </div>
        )}

        {mistakeTrainerOpen && analysis ? (
          <MistakeTrainer
            analysis={analysis}
            theme={settings.boardTheme}
            onClose={() => setMistakeTrainerOpen(false)}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start">
            {/* Sol kolon: Oyuncu barları + EvalBar + Tahta + İleri/Geri kontroller */}
            <BoardStage
              controls
              className="lg:sticky lg:top-3"
              topBar={
                <PlayerBar
                  side={topColor}
                  name={topColor === 'w' ? whiteName : blackName}
                  connected={true}
                  baseMs={0}
                  hideClock={true}
                  active={turnColor === topColor}
                  clockRunning={false}
                  syncKey={clampedPly}
                  fen={currentFen}
                />
              }
              evalBar={<EvalBar evaluation={activeEval} flipped={flipped} />}
              board={
                <Board
                  fill
                  fen={currentFen}
                  orientation={flipped ? 'black' : 'white'}
                  theme={settings.boardTheme}
                  movableColor="both"
                  lastMove={currentLastMove}
                  arrows={arrows}
                  resetSignal={resetSig}
                  onMove={handleBoardMove}
                />
              }
              overlay={
                pendingPromo ? (
                  <PromotionModal
                    color={turnColor}
                    onSelect={(piece) => {
                      applySandboxMove(pendingPromo.from, pendingPromo.to, piece);
                      setPendingPromo(null);
                    }}
                    onCancel={() => {
                      setPendingPromo(null);
                      setResetSig((n) => n + 1);
                    }}
                  />
                ) : undefined
              }
              bottomBar={
                <PlayerBar
                  side={bottomColor}
                  name={bottomColor === 'w' ? whiteName : blackName}
                  connected={true}
                  baseMs={0}
                  hideClock={true}
                  active={turnColor === bottomColor}
                  clockRunning={false}
                  syncKey={clampedPly}
                  fen={currentFen}
                />
              }
              footer={
                <BoardMoveControls
                  moves={replay.moves}
                  activePly={clampedPly}
                  startTurn={replay.startTurn}
                  analyzedMove={selectedAnalyzedMove}
                  onSelectPly={setSelectedPly}
                />
              }
            />

            {/* Sağ kolon */}
            <div className="space-y-3 min-w-0">
              {/* Tam Maç Analiz Tetikleyici */}
              {!analysis && (
                <div className="bg-yuzey border border-cizgi rounded-xl p-3.5 flex items-center justify-between gap-3">
                  <div className="text-xs text-metin-soluk">
                    {analyzing
                      ? `Stockfish maçı inceliyor (${analyzing.cur}/${analyzing.total})...`
                      : totalPlies > 0
                        ? `${totalPlies} yarı-hamlelik tam Stockfish raporu oluştur.`
                        : 'Tahtada hamle yap veya PGN yükleyerek maç analizi başlat.'}
                  </div>
                  <button
                    disabled={Boolean(analyzing) || totalPlies === 0}
                    onClick={() => runFullAnalysis(pgn, initialFen)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-ana hover:bg-ana-hover disabled:opacity-40 text-xs font-semibold text-ana-ustu shrink-0"
                  >
                    <StudioMenuIcon name="analysis" active className="w-3.5 h-3.5 shrink-0" /> Tam Analiz
                  </button>
                </div>
              )}

              {analysisError && (
                <div className="p-3 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike">
                  {analysisError}
                </div>
              )}

              {/* Aday Hamleler (Lichess Bulut + Yerel Stockfish MultiPV) */}
              {!analysis && !analyzing && (
                <div className="bg-yuzey border border-cizgi rounded-xl p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-metin">
                      <Layers className="w-3.5 h-3.5 text-ana" />
                      <span>Aday Hamleler</span>
                      {liveEval && (
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold border ${
                            liveEval.source === 'cloud'
                              ? 'bg-[var(--bilgi-yuzey)] border-[var(--bilgi-cizgi)] text-bilgi'
                              : 'bg-zemin border-cizgi text-metin-soluk'
                          }`}
                        >
                          {liveEval.source === 'cloud' ? (
                            <>
                              <Cloud className="w-3 h-3" /> Bulut D{liveEval.depth}
                            </>
                          ) : (
                            <>
                              <Cpu className="w-3 h-3" /> Stockfish D{liveEval.depth}
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setMultiPvCount((c) => (c === 3 ? 1 : 3))}
                        className="px-2 py-0.5 rounded-md bg-zemin border border-cizgi hover:border-ana/50 text-metin font-semibold transition-colors"
                        title="Aday hamle sayısını değiştir"
                      >
                        {multiPvCount === 3 ? '3 Hat' : '1 Hat'}
                      </button>
                      {liveEval?.source === 'cloud' && (
                        <button
                          type="button"
                          onClick={() => setForceLocal(true)}
                          className="px-2 py-0.5 rounded-md bg-zemin border border-cizgi hover:border-safran/60 text-metin-soluk hover:text-metin font-semibold transition-colors"
                          title="Bu konumu yerel Stockfish ile yeniden hesapla"
                        >
                          Yerel Motor
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setForceLocal(false);
                          setCloudEnabled((v) => !v);
                        }}
                        className={`px-2 py-0.5 rounded-md border font-semibold transition-colors ${
                          cloudEnabled
                            ? 'bg-[var(--bilgi-yuzey)] border-[var(--bilgi-cizgi)] text-bilgi'
                            : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                        }`}
                        title="Önce Lichess Bulut Analizini kullan"
                      >
                        {cloudEnabled ? 'Bulut Açık' : 'Sadece Yerel'}
                      </button>
                    </div>
                  </div>

                  {(() => {
                    const candidateLines =
                      liveEval?.lines && liveEval.lines.length > 0
                        ? liveEval.lines.slice(0, multiPvCount)
                        : liveEval?.pvUci && liveEval.pvUci.length > 0
                          ? [
                              {
                                multipv: 1,
                                cp: liveEval.cp,
                                mate: liveEval.mate,
                                pvUci: liveEval.pvUci,
                              },
                            ]
                          : [];

                    if (candidateLines.length === 0) {
                      return (
                        <div className="text-[11px] text-metin-soluk py-1">
                          {liveEval?.mated
                            ? 'Mat konumu — başka yasal hamle yok.'
                            : liveEval
                              ? 'Konum değerlendirildi.'
                              : 'Aday hamleler hesaplanıyor...'}
                        </div>
                      );
                    }

                    const dotClasses = ['bg-ana', 'bg-bilgi', 'bg-safran'];
                    return (
                      <div className="space-y-1">
                        {candidateLines.map((line, idx) => {
                          const firstUci = line.pvUci[0];
                          const sanMoves = uciLineToSan(currentFen, line.pvUci, 7);
                          const scoreText = formatEvalScore({
                            cp: line.cp,
                            mate: line.mate,
                            mated: liveEval?.mated,
                          });
                          const isPositive =
                            (line.mate !== undefined && line.mate > 0) ||
                            (line.cp !== undefined && line.cp >= 0);
                          return (
                            <button
                              key={`${line.multipv}-${firstUci || idx}`}
                              type="button"
                              disabled={!firstUci || firstUci.length < 4}
                              onClick={() => {
                                if (!firstUci || firstUci.length < 4) return;
                                applySandboxMove(
                                  firstUci.slice(0, 2),
                                  firstUci.slice(2, 4),
                                  firstUci.length > 4
                                    ? (firstUci[4] as PromotionPiece)
                                    : undefined
                                );
                              }}
                              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg bg-zemin/70 hover:bg-yuzey-2 border border-cizgi/70 hover:border-ana/50 text-left text-[11px] transition-colors disabled:opacity-50"
                            >
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  dotClasses[idx] ?? 'bg-safran'
                                }`}
                              />
                              <span
                                className={`font-mono font-bold tabular w-12 shrink-0 ${
                                  isPositive ? 'text-ana' : 'text-safran'
                                }`}
                              >
                                {scoreText}
                              </span>
                              <span className="font-mono text-metin truncate flex-1">
                                {sanMoves.join(' ') || firstUci}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Lichess Syzygy veya Açılış Kaşifi */}
              {tablebaseText && (
                <div className="p-3 rounded-xl bg-yuzey border border-ana/40 text-xs text-ana font-medium">
                  {tablebaseText}
                </div>
              )}

              {explorerMoves.length > 0 && (() => {
                const isOfflineEco = explorerMoves.every((m) => m.source === 'offline_eco');
                return (
                  <div className="bg-yuzey border border-cizgi rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-metin-soluk">
                      <span className="flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-ana" />
                        {isOfflineEco ? 'Açılış Kitabı (ECO)' : 'Lichess Usta Açılış Kaşifi'}
                      </span>
                      {isOfflineEco && (
                        <span className="text-[10px] font-mono text-metin-soluk">
                          Yerleşik ECO
                        </span>
                      )}
                    </div>
                    <div className="space-y-1">
                      {explorerMoves.map((em) => {
                        const total = em.white + em.draws + em.black;
                        const wPct = total ? Math.round((em.white / total) * 100) : 0;
                        const dPct = total ? Math.round((em.draws / total) * 100) : 0;
                        const bPct = Math.max(0, 100 - wPct - dPct);
                        return (
                          <button
                            key={em.uci}
                            onClick={() =>
                              applySandboxMove(
                                em.uci.slice(0, 2),
                                em.uci.slice(2, 4),
                                em.uci.length > 4 ? (em.uci[4] as PromotionPiece) : undefined
                              )
                            }
                            className={`w-full grid ${
                              em.source === 'offline_eco'
                                ? 'grid-cols-[54px_1fr]'
                                : 'grid-cols-[54px_54px_1fr]'
                            } items-center gap-2 px-2 py-1 rounded-lg hover:bg-yuzey-2 text-left text-[11px] transition-colors`}
                            title={em.openingName}
                          >
                            <span className="font-mono font-bold text-metin flex items-center gap-1">
                              <Play className="w-2.5 h-2.5 text-ana shrink-0" /> {em.san}
                            </span>
                            {em.source === 'offline_eco' ? (
                              <span className="text-metin-soluk text-[10px] truncate">
                                {em.openingName || 'ECO devam hamlesi'}
                              </span>
                            ) : (
                              <>
                                <span className="font-mono text-metin-soluk text-[10px]">
                                  {total.toLocaleString('tr-TR')}
                                </span>
                                <div className="h-3 rounded overflow-hidden flex border border-cizgi text-[9px] font-mono font-bold">
                                  <div
                                    style={{ width: `${wPct}%` }}
                                    className="bg-[#eef3ec] text-[#16201a] flex items-center justify-center"
                                  >
                                    {wPct >= 18 ? `${wPct}%` : ''}
                                  </div>
                                  <div
                                    style={{ width: `${dPct}%` }}
                                    className="bg-[#68776e] text-white flex items-center justify-center"
                                  >
                                    {dPct >= 18 ? `${dPct}%` : ''}
                                  </div>
                                  <div
                                    style={{ width: `${bPct}%` }}
                                    className="bg-[#1e2822] text-[#eef3ec] flex items-center justify-center"
                                  >
                                    {bPct >= 18 ? `${bPct}%` : ''}
                                  </div>
                                </div>
                              </>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {analysis ? (
                <PostGameAnalysisSection
                  analysis={analysis}
                  selectedPly={clampedPly}
                  pgn={pgn}
                  opening={opening}
                  result={initial?.result}
                  whiteName={whiteName}
                  blackName={blackName}
                  finalFen={replay.fens[replay.fens.length - 1]}
                  onSelectPly={setSelectedPly}
                  onStartMistakeTrainer={() => setMistakeTrainerOpen(true)}
                />
              ) : (
                <MoveList
                  moves={replay.moves}
                  activePly={clampedPly}
                  pgn={pgn}
                  startTurn={replay.startTurn}
                  allowPgnExport={true}
                  hideNavControls={true}
                  onSelectPly={setSelectedPly}
                />
              )}

              {/* Konum Araçları */}
              <div className="bg-yuzey border border-cizgi rounded-xl p-3 space-y-2">
                <div className="text-[11px] font-semibold text-metin-soluk">
                  {t('analysis.boardTools')}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onCreateRoomFromFen(currentFen)}
                    className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-zemin border border-cizgi hover:border-safran/60 text-xs font-medium text-metin transition-colors"
                  >
                    <Swords className="w-3.5 h-3.5 text-ana shrink-0" />
                    <span className="truncate">Bu Konumdan Oda Kur</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPlayBotFromFen(currentFen)}
                    className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-zemin border border-cizgi hover:border-ana/60 text-xs font-medium text-metin transition-colors"
                  >
                    <StudioMenuIcon name="bot" className="w-3.5 h-3.5 text-ana shrink-0" />
                    <span className="truncate">Bu Konumu Botla Oyna</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void downloadShareCardPng({
                        fen: currentFen,
                        flip: flipped,
                        lastMove: currentLastMove,
                        opening: opening ? `${opening.eco} ${opening.name}` : undefined,
                        whiteName,
                        blackName,
                        result: initial?.result,
                      })
                    }
                    className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-[11px] font-medium text-metin transition-colors"
                  >
                    <ImageDown className="w-3.5 h-3.5 text-ana shrink-0" />
                    <span className="truncate">Konum Kartı (PNG)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const params = new URLSearchParams({
                        fen: currentFen,
                        ...(flipped ? { flip: '1' } : {}),
                      });
                      void copyToClipboard(
                        `${getWorkerApiUrl()}/api/share/board.svg?${params.toString()}`
                      );
                    }}
                    className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-safran/60 text-[11px] font-medium text-metin transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5 text-safran shrink-0" />
                    <span className="truncate">SVG Kart Linki Kopyala</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export function savedGameToReviewContext(g: SavedGame): ReviewContext {
  return {
    id: g.id,
    isCloudGame: false,
    pgn: g.pgn,
    initialFen: g.initialFen,
    result: g.result,
    whiteName: g.whiteName,
    blackName: g.blackName,
    openingLabel: g.opening,
    autoAnalyze: true,
  };
}
