import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Copy,
  Eye,
  Flag,
  Handshake,
  History,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';

import type { PromotionPiece } from '../../shared/protocol';
import { soundEngine } from './audio/sounds';
import { Board } from './components/Board';
import { Clock } from './components/Clock';
import { MaterialBar } from './components/MaterialBar';
import { PromotionModal } from './components/PromotionModal';
import { EvalBar } from './components/EvalBar';
import { SummaryCard } from './components/SummaryCard';
import { AnalysisPanel } from './components/AnalysisPanel';
import { ChatBox } from './components/ChatBox';
import { Lobby } from './components/Lobby';
import { HistoryDrawer } from './components/HistoryDrawer';
import { useChessRoom } from './hooks/useChessRoom';
import { useOpening } from './hooks/useOpening';
import { analyzePgn, type GameAnalysis } from './engine/analyzer';
import {
  getGameHistory,
  saveGame,
  updateGameAccuracy,
  type SavedGame,
} from './storage/history';

interface SessionConfig {
  roomCode: string;
  password: string;
  name: string;
  spectate: boolean;
}

function isLegalPromotion(fen: string, from: string, to: string): boolean {
  const chess = new Chess(fen);
  const piece = chess.get(from as Square);
  if (!piece || piece.type !== 'p') return false;
  if (!((piece.color === 'w' && to[1] === '8') || (piece.color === 'b' && to[1] === '1'))) {
    return false;
  }
  return chess.moves({ square: from as Square, verbose: true }).some((m) => m.to === to);
}

export default function App() {
  const [session, setSession] = useState<SessionConfig | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (!code) return null;
    return {
      roomCode: code.toUpperCase(),
      password: params.get('pwd') || '',
      name: localStorage.getItem('chess_username') || 'Oyuncu',
      spectate: params.get('spectate') === '1',
    };
  });

  const [reviewGame, setReviewGame] = useState<SavedGame | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyList, setHistoryList] = useState<SavedGame[]>(() => getGameHistory());

  if (reviewGame) {
    return (
      <OfflineReviewView
        game={reviewGame}
        onBack={() => setReviewGame(null)}
        onUpdated={() => setHistoryList(getGameHistory())}
      />
    );
  }

  if (!session) {
    return (
      <>
        <Lobby
          onEnterRoom={(cfg) => {
            const url = new URL(window.location.href);
            url.searchParams.set('room', cfg.roomCode);
            if (cfg.spectate) url.searchParams.set('spectate', '1');
            else url.searchParams.delete('spectate');
            window.history.replaceState({}, '', url.toString());
            setSession(cfg);
          }}
          onOpenHistory={() => {
            setHistoryList(getGameHistory());
            setHistoryOpen(true);
          }}
        />
        <HistoryDrawer
          open={historyOpen}
          games={historyList}
          onClose={() => setHistoryOpen(false)}
          onInspectGame={(g) => setReviewGame(g)}
        />
      </>
    );
  }

  return (
    <>
      <RoomView
        session={session}
        onLeave={() => {
          window.history.replaceState({}, '', window.location.pathname);
          setSession(null);
        }}
        onOpenHistory={() => {
          setHistoryList(getGameHistory());
          setHistoryOpen(true);
        }}
      />
      <HistoryDrawer
        open={historyOpen}
        games={historyList}
        onClose={() => setHistoryOpen(false)}
        onInspectGame={(g) => {
          setSession(null);
          setReviewGame(g);
        }}
      />
    </>
  );
}

function RoomView({
  session,
  onLeave,
  onOpenHistory,
}: {
  session: SessionConfig;
  onLeave: () => void;
  onOpenHistory: () => void;
}) {
  const { state, role, connected, error, send } = useChessRoom(
    session.roomCode,
    session.password,
    session.name,
    session.spectate
  );

  const opening = useOpening(state?.pgn || '');

  const [analysis, setAnalysis] = useState<GameAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState<{ cur: number; total: number } | null>(null);
  const [selectedPly, setSelectedPly] = useState<number>(0);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [boardResetSignal, setBoardResetSignal] = useState(0);
  const [autoQueenPremove, setAutoQueenPremove] = useState(true);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [clockSyncKey, setClockSyncKey] = useState(0);

  const savedGameIdRef = useRef<string | null>(null);
  const prevPlyRef = useRef(0);
  const prevStatusRef = useRef<string | undefined>(undefined);

  // Analizde klavye ok tuslari
  useEffect(() => {
    if (!analysis) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setSelectedPly((p) => Math.max(0, p - 1));
      if (e.key === 'ArrowRight') setSelectedPly((p) => Math.min(analysis.moves.length, p + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [analysis]);

  // Rematch ile yeni oyun baslayinca analizi sifirla
  useEffect(() => {
    if (state?.status === 'playing' && state.ply === 0) {
      setAnalysis(null);
      setAnalyzing(null);
      setPendingPromo(null);
      savedGameIdRef.current = null;
    }
  }, [state?.status, state?.ply]);

  // Saat senkronizasyonu ve ses efektleri
  useEffect(() => {
    if (!state) return;
    setClockSyncKey((k) => k + 1);

    if (state.status === 'finished' && prevStatusRef.current === 'playing') {
      soundEngine.play('gameEnd');
    } else if (state.ply > prevPlyRef.current && state.pgn) {
      const c = new Chess();
      try {
        c.loadPgn(state.pgn);
        const last = c.history({ verbose: true }).at(-1);
        if (last) {
          if (c.isCheck()) soundEngine.play('check');
          else if (last.promotion) soundEngine.play('promote');
          else if (last.san.startsWith('O-O')) soundEngine.play('castle');
          else if (last.captured) soundEngine.play('capture');
          else soundEngine.play('move');
        }
      } catch {
        soundEngine.play('move');
      }
    }

    prevPlyRef.current = state.ply;
    prevStatusRef.current = state.status;
  }, [state]);

  // Oyun bitince PGN'yi otomatik kaydet
  useEffect(() => {
    if (state?.status === 'finished' && state.pgn && !savedGameIdRef.current) {
      const id = `${state.roomCode}_${Date.now()}`;
      savedGameIdRef.current = id;
      saveGame({
        id,
        date: new Date().toISOString(),
        roomCode: state.roomCode,
        result: state.result || '*',
        opening: opening ? `${opening.eco} ${opening.name}` : '',
        pgn: state.pgn,
      });
    }
  }, [state?.status, state?.pgn, state?.result, state?.roomCode, opening]);

  // Acilis asenkron yuklenirse gecmis kaydini guncelle
  useEffect(() => {
    if (savedGameIdRef.current && opening && state?.status === 'finished') {
      saveGame({
        id: savedGameIdRef.current,
        date: new Date().toISOString(),
        roomCode: state.roomCode,
        result: state.result || '*',
        opening: `${opening.eco} ${opening.name}`,
        pgn: state.pgn,
      });
    }
  }, [opening, state?.status, state?.roomCode, state?.result, state?.pgn]);

  const runAnalysis = async () => {
    if (!state?.pgn || analyzing) return;
    setAnalyzing({ cur: 0, total: 1 });
    try {
      const res = await analyzePgn(state.pgn, (cur, total) => setAnalyzing({ cur, total }), 12);
      setAnalysis(res);
      setSelectedPly(res.moves.length);
      if (savedGameIdRef.current) {
        updateGameAccuracy(savedGameIdRef.current, res.whiteAccuracy, res.blackAccuracy);
      }
    } finally {
      setAnalyzing(null);
    }
  };

  const copyLink = (spectate: boolean) => {
    const url = `${window.location.origin}/?room=${session.roomCode}${spectate ? '&spectate=1' : ''}`;
    navigator.clipboard.writeText(url);
    setCopiedNotice(spectate ? 'Izleyici linki kopyalandi' : 'Davet linki kopyalandi');
    setTimeout(() => setCopiedNotice(null), 2000);
  };

  const handleBoardMove = useCallback(
    (from: string, to: string, isPremove: boolean) => {
      if (!state) return;

      if (isLegalPromotion(state.fen, from, to)) {
        if (isPremove && autoQueenPremove) {
          send({ type: 'move', from, to, promotion: 'q' });
        } else {
          setPendingPromo({ from, to });
        }
        return;
      }

      const probe = new Chess(state.fen);
      try {
        probe.move({ from, to });
        send({ type: 'move', from, to });
      } catch {
        setBoardResetSignal((n) => n + 1);
      }
    },
    [state, autoQueenPremove, send]
  );

  const confirmPromotion = (piece: PromotionPiece) => {
    if (!pendingPromo) return;
    send({ type: 'move', from: pendingPromo.from, to: pendingPromo.to, promotion: piece });
    setPendingPromo(null);
  };

  const cancelPromotion = () => {
    setPendingPromo(null);
    setBoardResetSignal((n) => n + 1);
  };

  const orientation = role === 'b' ? 'black' : 'white';
  const topColor = orientation === 'white' ? 'b' : 'w';
  const bottomColor = orientation === 'white' ? 'w' : 'b';

  const selectedMove = analysis && selectedPly > 0 ? analysis.moves[selectedPly - 1] : undefined;
  const displayFen = analysis
    ? selectedMove
      ? selectedMove.fenAfter
      : new Chess().fen()
    : state?.fen || new Chess().fen();

  const arrows: DrawShape[] = useMemo(() => {
    if (!selectedMove) return [];
    const shapes: DrawShape[] = [
      {
        orig: selectedMove.uci.slice(0, 2) as Key,
        dest: selectedMove.uci.slice(2, 4) as Key,
        brush: selectedMove.classification === 'Blunder' ? 'red' : 'blue',
      },
    ];
    if (selectedMove.bestMoveUci && selectedMove.bestMoveUci.length >= 4) {
      shapes.push({
        orig: selectedMove.bestMoveUci.slice(0, 2) as Key,
        dest: selectedMove.bestMoveUci.slice(2, 4) as Key,
        brush: 'green',
      });
    }
    return shapes;
  }, [selectedMove]);

  const movableColor =
    !analysis && state?.status === 'playing' && role !== 'spectator'
      ? role === 'w'
        ? 'white'
        : 'black'
      : undefined;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <header className="flex items-center justify-between px-3 py-2.5 border-b border-zinc-800 bg-zinc-900/60">
        <div className="flex items-center gap-2">
          <button onClick={onLeave} className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="font-mono font-bold text-amber-400 tracking-wider">
            {session.roomCode}
          </span>
          {!connected && <span className="text-[11px] text-rose-400">Baglaniyor...</span>}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setMuted(soundEngine.toggleMute())}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700"
            title={muted ? 'Sesi Ac' : 'Sesi Kapat'}
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-zinc-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>
          <button
            onClick={() => copyLink(false)}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700"
          >
            <Copy className="w-3.5 h-3.5" /> Davet
          </button>
          <button
            onClick={() => copyLink(true)}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700"
          >
            <Eye className="w-3.5 h-3.5" /> ({state?.spectatorCount ?? 0})
          </button>
          <button onClick={onOpenHistory} className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700">
            <History className="w-4 h-4 text-amber-400" />
          </button>
        </div>
      </header>

      {copiedNotice && (
        <div className="bg-emerald-600 text-white text-center text-xs py-1">{copiedNotice}</div>
      )}
      {error && <div className="bg-rose-600 text-white text-center text-xs py-1">{error}</div>}

      <main className="flex-1 w-full max-w-5xl mx-auto p-3 grid grid-cols-1 lg:grid-cols-[minmax(0,560px)_1fr] gap-4 items-start">
        <div className="flex flex-col items-center gap-1.5">
          <div className="w-full max-w-[520px] flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-zinc-900/90 border border-zinc-800 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate text-zinc-200">
                {opening ? `${opening.eco} — ${opening.name}` : 'Acilis bekleniyor...'}
              </span>
            </div>
            {state?.timeControl && (
              <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 shrink-0">
                {state.timeControl.delayType}
              </span>
            )}
          </div>

          <Clock
            name={state?.players[topColor]?.name || 'Rakip bekleniyor...'}
            connected={state?.players[topColor]?.connected ?? false}
            baseMs={state?.clocks[topColor] ?? 0}
            delayRemainingMs={state?.delayRemainingMs ?? 0}
            delayType={state?.timeControl.delayType ?? 'fischer'}
            active={state?.status === 'playing' && state.turn === topColor}
            clockRunning={state?.clockRunning ?? false}
            syncKey={clockSyncKey}
          />
          <MaterialBar fen={displayFen} pgn={state?.pgn || ''} side={topColor} />

          <div className="relative w-full max-w-[552px] flex items-stretch justify-center gap-2">
            {analysis && (
              <EvalBar evaluation={selectedMove?.evalAfter} flipped={orientation === 'black'} />
            )}
            <Board
              fen={displayFen}
              orientation={orientation}
              movableColor={movableColor}
              premoveEnabled={!analysis && state?.status === 'playing' && role !== 'spectator'}
              lastMove={
                analysis
                  ? selectedMove
                    ? [selectedMove.uci.slice(0, 2) as Key, selectedMove.uci.slice(2, 4) as Key]
                    : undefined
                  : state?.lastMove
                    ? [state.lastMove.from as Key, state.lastMove.to as Key]
                    : undefined
              }
              arrows={arrows}
              resetSignal={boardResetSignal}
              onMove={handleBoardMove}
              onPremoveSet={() => soundEngine.play('premove')}
            />
            {pendingPromo && role !== 'spectator' && (
              <PromotionModal
                color={role}
                onSelect={confirmPromotion}
                onCancel={cancelPromotion}
              />
            )}
          </div>

          <MaterialBar fen={displayFen} pgn={state?.pgn || ''} side={bottomColor} />
          <Clock
            name={state?.players[bottomColor]?.name || session.name}
            connected={state?.players[bottomColor]?.connected ?? connected}
            baseMs={state?.clocks[bottomColor] ?? 0}
            delayRemainingMs={state?.delayRemainingMs ?? 0}
            delayType={state?.timeControl.delayType ?? 'fischer'}
            active={state?.status === 'playing' && state.turn === bottomColor}
            clockRunning={state?.clockRunning ?? false}
            syncKey={clockSyncKey}
            onLowTime={() => soundEngine.play('lowTime')}
          />

          {role !== 'spectator' && (
            <div className="w-full max-w-[520px] flex justify-end px-1 pt-0.5">
              <label className="flex items-center gap-1.5 text-[11px] text-zinc-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoQueenPremove}
                  onChange={(e) => setAutoQueenPremove(e.target.checked)}
                  className="accent-amber-500"
                />
                Premove oto-Vezir
              </label>
            </div>
          )}
        </div>

        <div className="space-y-3">
          {state?.drawOfferedBy &&
            state.drawOfferedBy !== role &&
            role !== 'spectator' &&
            state.status === 'playing' && (
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-between text-xs">
                <span>Rakip beraberlik teklif etti.</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => send({ type: 'accept_draw' })}
                    className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
                  >
                    Kabul Et
                  </button>
                  <button
                    onClick={() => send({ type: 'decline_draw' })}
                    className="px-2.5 py-1 rounded bg-zinc-800 text-zinc-200"
                  >
                    Reddet
                  </button>
                </div>
              </div>
            )}

          {state?.status === 'playing' && role !== 'spectator' && (
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => send({ type: 'offer_draw' })}
                className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-xs font-medium"
              >
                <Handshake className="w-4 h-4" />
                {state.drawOfferedBy === role ? 'Teklif Gonderildi' : 'Beraberlik Teklif Et'}
              </button>
              <button
                onClick={() => send({ type: 'resign' })}
                className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-rose-950/60 border border-rose-900 hover:bg-rose-900/60 text-xs font-medium text-rose-200"
              >
                <Flag className="w-4 h-4" /> Terk Et
              </button>
            </div>
          )}

          {state?.status === 'finished' && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold text-amber-400">Oyun Bitti: {state.result}</span>
                <span className="text-xs text-zinc-400 capitalize">{state.termination}</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  disabled={Boolean(analyzing) || !state.pgn}
                  onClick={runAnalysis}
                  className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-semibold text-white"
                >
                  <BarChart3 className="w-4 h-4" />
                  {analyzing
                    ? `Analiz (${analyzing.cur}/${analyzing.total})`
                    : analysis
                      ? 'Yeniden Analiz Et'
                      : 'Stockfish Analiz'}
                </button>

                {role !== 'spectator' && (
                  <button
                    onClick={() => send({ type: 'rematch' })}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-zinc-950"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {state.rematchOfferedBy && state.rematchOfferedBy !== role
                      ? 'Rematch Kabul Et'
                      : state.rematchOfferedBy === role
                        ? 'Rakip Bekleniyor...'
                        : 'Rematch'}
                  </button>
                )}
              </div>
            </div>
          )}

          {analysis && state && (
            <>
              <SummaryCard
                analysis={analysis}
                opening={opening}
                result={state.result}
                onJumpToPly={(ply) => setSelectedPly(ply)}
              />
              <AnalysisPanel
                analysis={analysis}
                selectedPly={selectedPly}
                pgn={state.pgn}
                onSelectPly={setSelectedPly}
              />
            </>
          )}

          <ChatBox
            messages={state?.chat || []}
            onSend={(text) => send({ type: 'chat', text })}
          />
        </div>
      </main>
    </div>
  );
}

function OfflineReviewView({
  game,
  onBack,
  onUpdated,
}: {
  game: SavedGame;
  onBack: () => void;
  onUpdated: () => void;
}) {
  const opening = useOpening(game.pgn);
  const [analysis, setAnalysis] = useState<GameAnalysis | null>(null);
  const [progress, setProgress] = useState({ cur: 0, total: 1 });
  const [selectedPly, setSelectedPly] = useState(0);

  useEffect(() => {
    let cancelled = false;
    analyzePgn(game.pgn, (cur, total) => !cancelled && setProgress({ cur, total }), 12).then(
      (res) => {
        if (cancelled) return;
        setAnalysis(res);
        setSelectedPly(res.moves.length);
        updateGameAccuracy(game.id, res.whiteAccuracy, res.blackAccuracy);
        onUpdated();
      }
    );
    return () => {
      cancelled = true;
    };
  }, [game.id, game.pgn]);

  const selectedMove = analysis && selectedPly > 0 ? analysis.moves[selectedPly - 1] : undefined;
  const fen = selectedMove ? selectedMove.fenAfter : new Chess().fen();
  const arrows: DrawShape[] = selectedMove
    ? [
        {
          orig: selectedMove.uci.slice(0, 2) as Key,
          dest: selectedMove.uci.slice(2, 4) as Key,
          brush: selectedMove.classification === 'Blunder' ? 'red' : 'blue',
        },
        ...(selectedMove.bestMoveUci
          ? [
              {
                orig: selectedMove.bestMoveUci.slice(0, 2) as Key,
                dest: selectedMove.bestMoveUci.slice(2, 4) as Key,
                brush: 'green' as const,
              },
            ]
          : []),
      ]
    : [];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-3 space-y-4">
      <div className="max-w-5xl mx-auto flex items-center gap-3">
        <button onClick={onBack} className="p-2 rounded-lg bg-zinc-900 border border-zinc-800">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h2 className="text-sm font-bold">Arsiv Mac Analizi ({game.result})</h2>
          <p className="text-xs text-emerald-300">
            {opening ? `${opening.eco} — ${opening.name}` : game.opening}
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,560px)_1fr] gap-4 items-start">
        <div className="flex items-stretch justify-center gap-2">
          <EvalBar evaluation={selectedMove?.evalAfter} />
          <Board fen={fen} orientation="white" arrows={arrows} />
        </div>

        <div className="space-y-3">
          {!analysis ? (
            <div className="p-6 rounded-xl bg-zinc-900 border border-zinc-800 text-center text-sm text-zinc-300">
              Stockfish analiz ediyor... ({progress.cur} / {progress.total})
            </div>
          ) : (
            <>
              <SummaryCard
                analysis={analysis}
                opening={opening}
                result={game.result}
                onJumpToPly={setSelectedPly}
              />
              <AnalysisPanel
                analysis={analysis}
                selectedPly={selectedPly}
                pgn={game.pgn}
                onSelectPly={setSelectedPly}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
