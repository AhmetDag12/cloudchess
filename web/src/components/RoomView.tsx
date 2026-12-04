import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import {
  ArrowLeft,
  ArrowUpDown,
  BarChart3,
  BookOpen,
  Clock,
  Copy,
  Eye,
  Flag,
  Focus,
  Handshake,
  History,
  List,
  MessageSquare,
  PlusCircle,
  RotateCcw,
  Settings,
  Undo2,
  Users,
} from 'lucide-react';
import type { PromotionPiece } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import { analyzePgn, type GameAnalysis } from '../engine/analyzer';
import { getWorkerApiUrl, useChessRoom } from '../hooks/useChessRoom';
import { useOpening } from '../hooks/useOpening';
import { saveGame, updateGameAccuracy } from '../storage/history';
import type { UserSettings } from '../storage/settings';
import {
  buildAnalysisArrows,
  buildReplayPositions,
  copyToClipboard,
  isLegalPromotion,
  TERMINATION_TR,
} from '../utils/chessHelpers';
import { AnalysisPanel } from './AnalysisPanel';
import { Board } from './Board';
import { ChatBox } from './ChatBox';
import { EvalBar } from './EvalBar';
import { EvalGraph } from './EvalGraph';
import { MistakeTrainer } from './MistakeTrainer';
import { MoveList } from './MoveList';
import { PlayerBar } from './PlayerBar';
import { PromotionModal } from './PromotionModal';
import { SummaryCard } from './SummaryCard';

export interface SessionConfig {
  roomCode: string;
  name: string;
  spectate: boolean;
}

interface RoomViewProps {
  session: SessionConfig;
  authToken?: string;
  myUserId?: string;
  friendIds: Set<string>;
  settings: UserSettings;
  onLeave: (errorNotice?: string) => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onToggleZen: () => void;
  onOpenFriends: () => void;
  onAddFriendByHandle: (handle: string) => Promise<{ ok: boolean; message?: string; error?: string }>;
  onPresenceChange: (roomCode?: string) => void;
}

export function RoomView({
  session,
  authToken,
  myUserId,
  friendIds,
  settings,
  onLeave,
  onOpenHistory,
  onOpenSettings,
  onToggleZen,
  onOpenFriends,
  onAddFriendByHandle,
  onPresenceChange,
}: RoomViewProps) {
  const { state, role, connected, error, fatalError, pingMs, send, getLocalThinkMs } = useChessRoom(
    session.roomCode,
    session.name,
    session.spectate,
    authToken
  );

  const opening = useOpening(state?.pgn || '');

  const [analysis, setAnalysis] = useState<GameAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState<{ cur: number; total: number } | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [mistakeTrainerOpen, setMistakeTrainerOpen] = useState(false);
  const [viewPly, setViewPly] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'moves' | 'chat' | 'analysis'>('moves');
  const [unreadChat, setUnreadChat] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [resignConfirm, setResignConfirm] = useState(false);
  const [abortCountdown, setAbortCountdown] = useState<number | null>(null);
  const [boardResetSignal, setBoardResetSignal] = useState(0);
  const [clockSyncKey, setClockSyncKey] = useState(0);

  const savedGameIdRef = useRef<string | null>(null);
  const prevPlyRef = useRef(0);
  const prevStatusRef = useRef<string | undefined>(undefined);
  const prevChatCountRef = useRef(0);
  const abortAnalysisRef = useRef<AbortController | null>(null);

  // Presence bildir
  useEffect(() => {
    onPresenceChange(session.roomCode);
    return () => onPresenceChange(undefined);
  }, [session.roomCode, onPresenceChange]);

  // 404 / geçersiz oda hatasında lobiye dön
  useEffect(() => {
    if (fatalError) {
      onLeave(fatalError);
    }
  }, [fatalError, onLeave]);

  const replay = useMemo(
    () => buildReplayPositions(state?.pgn || '', state?.initialFen),
    [state?.pgn, state?.initialFen]
  );
  const totalPlies = replay.moves.length;
  const activePly = viewPly === null ? totalPlies : Math.min(viewPly, totalPlies);
  const isViewingLive = !analysis && activePly === totalPlies;

  useEffect(() => {
    return () => abortAnalysisRef.current?.abort();
  }, []);

  // İlk 2 yarı-hamle için canlı 30 sn iptal geri sayımı
  useEffect(() => {
    if (state?.status !== 'playing' || state.ply >= 2) {
      setAbortCountdown(null);
      return;
    }
    const baseElapsed = Math.max(0, (state.serverNow ?? Date.now()) - state.turnStartedAt);
    const startPerf = performance.now();
    const tick = () => {
      const elapsed = baseElapsed + (performance.now() - startPerf);
      setAbortCountdown(Math.max(0, Math.ceil((30_000 - elapsed) / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => clearInterval(id);
  }, [state?.status, state?.ply, state?.serverNow, state?.turnStartedAt]);

  // Okunmamış sohbet sayacı
  useEffect(() => {
    const count = state?.chat.length ?? 0;
    if (count > prevChatCountRef.current && activeTab !== 'chat') {
      setUnreadChat((u) => u + (count - prevChatCountRef.current));
    }
    prevChatCountRef.current = count;
  }, [state?.chat.length, activeTab]);

  // Klavye ok tuşları
  useEffect(() => {
    if (mistakeTrainerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'f' || e.key === 'F') setFlipped((f) => !f);
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setViewPly(0);
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setViewPly(analysis ? totalPlies : null);
      }
      if (e.key === 'ArrowLeft') setViewPly(Math.max(0, activePly - 1));
      if (e.key === 'ArrowRight') {
        const next = Math.min(totalPlies, activePly + 1);
        setViewPly(next === totalPlies && !analysis ? null : next);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePly, totalPlies, analysis, mistakeTrainerOpen]);

  // Rematch ile yeni oyun başlayınca sıfırla
  useEffect(() => {
    if (state?.status === 'playing' && state.ply === 0) {
      abortAnalysisRef.current?.abort();
      setAnalysis(null);
      setAnalyzing(null);
      setAnalysisError(null);
      setMistakeTrainerOpen(false);
      setPendingPromo(null);
      setResignConfirm(false);
      setViewPly(null);
      setActiveTab('moves');
      savedGameIdRef.current = null;
    }
  }, [state?.status, state?.ply]);

  // Yeni hamle gelince ses çal ve canlıya dön
  useEffect(() => {
    if (!state) return;
    setClockSyncKey((k) => k + 1);
    setResignConfirm(false);

    if (state.status === 'finished' && prevStatusRef.current === 'playing') {
      if (state.termination === 'aborted' || !state.result || state.result === '1/2-1/2') {
        soundEngine.play(state.result === '1/2-1/2' ? 'draw' : 'gameEnd');
      } else if (role === 'spectator') {
        soundEngine.play('gameEnd');
      } else {
        const iWon = (state.result === '1-0') === (role === 'w');
        soundEngine.play(iWon ? 'victory' : 'defeat');
      }
    } else if (
      state.status === 'playing' &&
      (prevStatusRef.current === 'waiting' || prevStatusRef.current === 'finished')
    ) {
      soundEngine.play('gameStart');
    } else if (state.ply > prevPlyRef.current && state.pgn) {
      setViewPly(null);
      // replay zaten useMemo ile hesaplandı; PGN'yi yeniden çözümlemeye gerek yok
      const lastSan = replay.moves[replay.moves.length - 1];
      if (lastSan) soundEngine.playForMove({ san: lastSan });
      else soundEngine.play('move');
    }

    prevPlyRef.current = state.ply;
    prevStatusRef.current = state.status;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // Oyun bitince PGN'yi mükerrer olmayacak deterministik ID ile kaydet
  useEffect(() => {
    if (state?.status === 'finished' && state.pgn && state.termination !== 'aborted') {
      const detId = `${state.roomCode}_${state.ply}_${state.result || 'end'}`;
      savedGameIdRef.current = detId;
      saveGame({
        id: detId,
        date: new Date().toISOString(),
        roomCode: state.roomCode,
        whiteName: state.players.w?.handle || state.players.w?.name || 'Beyaz',
        blackName: state.players.b?.handle || state.players.b?.name || 'Siyah',
        result: state.result || '*',
        termination: state.termination,
        opening: opening ? `${opening.eco} ${opening.name}` : '',
        pgn: state.pgn,
        initialFen: state.initialFen,
      });
    }
  }, [
    state?.status,
    state?.pgn,
    state?.ply,
    state?.result,
    state?.roomCode,
    state?.termination,
    state?.initialFen,
    state?.players.w?.name,
    state?.players.w?.handle,
    state?.players.b?.name,
    state?.players.b?.handle,
    opening,
  ]);

  const showToast = (msg: string) => {
    setCopiedNotice(msg);
    window.setTimeout(() => setCopiedNotice((prev) => (prev === msg ? null : prev)), 2400);
  };

  const runAnalysis = async () => {
    if (!state?.pgn || analyzing) return;
    abortAnalysisRef.current?.abort();
    const controller = new AbortController();
    abortAnalysisRef.current = controller;

    setAnalysisError(null);
    setAnalyzing({ cur: 0, total: Math.max(1, totalPlies) });
    try {
      const res = await analyzePgn(
        state.pgn,
        (cur, total) => setAnalyzing({ cur, total }),
        settings.analysisDepth,
        controller.signal,
        state.initialFen
      );
      setAnalysis(res);
      setViewPly(res.moves.length);
      setActiveTab('analysis');
      if (savedGameIdRef.current) {
        updateGameAccuracy(savedGameIdRef.current, res.whiteAccuracy, res.blackAccuracy);
      }
      if (state.gameId) {
        fetch(`${getWorkerApiUrl()}/api/games/${encodeURIComponent(state.gameId)}/accuracy`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            whiteAccuracy: res.whiteAccuracy,
            blackAccuracy: res.blackAccuracy,
            opening: opening ? `${opening.eco} ${opening.name}` : undefined,
          }),
        }).catch(() => {});
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setAnalysisError('Stockfish analizi başlatılamadı. Sayfayı yenileyip tekrar deneyin.');
      }
    } finally {
      setAnalyzing(null);
    }
  };

  const copyLink = async (spectate: boolean) => {
    const url = `${window.location.origin}/?room=${session.roomCode}${spectate ? '&spectate=1' : ''}`;
    await copyToClipboard(url);
    showToast(spectate ? 'İzleyici linki kopyalandı' : 'Oda davet linki kopyalandı');
  };

  const handleBoardMove = useCallback(
    (from: string, to: string, isPremove: boolean) => {
      if (!state) return;
      const thinkMs = isPremove ? 0 : getLocalThinkMs();

      if (isLegalPromotion(state.fen, from, to)) {
        if (isPremove && settings.autoQueenPremove) {
          send({ type: 'move', from, to, promotion: 'q', thinkMs });
        } else {
          setPendingPromo({ from, to });
        }
        return;
      }

      const probe = new Chess(state.fen);
      try {
        probe.move({ from, to });
        send({ type: 'move', from, to, thinkMs });
      } catch {
        setBoardResetSignal((n) => n + 1);
      }
    },
    [state, settings.autoQueenPremove, send, getLocalThinkMs]
  );

  const confirmPromotion = (piece: PromotionPiece) => {
    if (!pendingPromo) return;
    send({
      type: 'move',
      from: pendingPromo.from,
      to: pendingPromo.to,
      promotion: piece,
      thinkMs: getLocalThinkMs(),
    });
    setPendingPromo(null);
  };

  const cancelPromotion = () => {
    setPendingPromo(null);
    setBoardResetSignal((n) => n + 1);
  };

  const handleResignClick = () => {
    if ((state?.ply ?? 0) < 2) {
      send({ type: 'resign' });
      return;
    }
    if (settings.confirmResign && !resignConfirm) {
      setResignConfirm(true);
      window.setTimeout(() => setResignConfirm(false), 4000);
      return;
    }
    setResignConfirm(false);
    send({ type: 'resign' });
  };

  const handleQuickAddFriend = async (handle?: string) => {
    if (!handle) return;
    const res = await onAddFriendByHandle(handle);
    showToast(res.message || res.error || 'İşlem tamamlandı');
  };

  const baseOrientation = role === 'b' ? 'black' : 'white';
  const orientation = flipped
    ? baseOrientation === 'white'
      ? 'black'
      : 'white'
    : baseOrientation;
  const topColor = orientation === 'white' ? 'b' : 'w';
  const bottomColor = orientation === 'white' ? 'w' : 'b';

  const selectedAnalyzedMove =
    analysis && activePly > 0 ? analysis.moves[activePly - 1] : undefined;

  const displayFen = analysis
    ? selectedAnalyzedMove
      ? selectedAnalyzedMove.fenAfter
      : replay.fens[0]
    : isViewingLive
      ? state?.fen || replay.fens[0]
      : replay.fens[activePly] || replay.fens[0];

  const displayLastMove: [Key, Key] | undefined = analysis
    ? selectedAnalyzedMove
      ? [
          selectedAnalyzedMove.uci.slice(0, 2) as Key,
          selectedAnalyzedMove.uci.slice(2, 4) as Key,
        ]
      : undefined
    : isViewingLive
      ? state?.lastMove
        ? [state.lastMove.from as Key, state.lastMove.to as Key]
        : undefined
      : replay.lastMoves[activePly];

  const arrows = useMemo(() => buildAnalysisArrows(selectedAnalyzedMove), [selectedAnalyzedMove]);

  const movableColor =
    isViewingLive && state?.status === 'playing' && role !== 'spectator'
      ? role === 'w'
        ? 'white'
        : 'black'
      : undefined;

  const zen = settings.zenMode;
  const terminationLabel = state?.termination ? TERMINATION_TR[state.termination] : '';
  const topPlayer = state?.players[topColor];
  const bottomPlayer = state?.players[bottomColor];

  const canAddTopFriend = Boolean(
    topPlayer?.userId &&
      topPlayer.handle &&
      topPlayer.userId !== myUserId &&
      !friendIds.has(topPlayer.userId)
  );
  const canAddBottomFriend = Boolean(
    bottomPlayer?.userId &&
      bottomPlayer.handle &&
      bottomPlayer.userId !== myUserId &&
      !friendIds.has(bottomPlayer.userId)
  );

  return (
    <div className="min-h-screen bg-[#0b0e11] text-slate-100 flex flex-col">
      {/* Üst bar */}
      <header className="flex items-center justify-between px-3 py-2 border-b border-slate-800/80 bg-[#12171e]/90 backdrop-blur">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => onLeave()}
            className="p-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700"
            aria-label="Lobiye dön"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="font-mono font-bold text-[#e5a93c] tracking-wider text-sm">
            {session.roomCode}
          </span>
          {!connected ? (
            <span className="text-[11px] text-rose-400">Bağlanıyor...</span>
          ) : pingMs !== null ? (
            <span className="text-[10px] font-mono text-slate-500 hidden sm:inline">
              {pingMs}ms
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => copyLink(false)}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700 font-medium"
          >
            <Copy className="w-3.5 h-3.5 text-[#e5a93c]" /> Davet
          </button>
          <button
            onClick={() => copyLink(true)}
            className="inline-flex items-center gap-1 text-xs px-2 py-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700"
            title="İzleyici linkini kopyala"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="font-mono text-[11px]">{state?.spectatorCount ?? 0}</span>
          </button>
          <button
            onClick={onToggleZen}
            className={`p-1.5 rounded-lg hover:bg-slate-700 ${zen ? 'bg-[#e5a93c] text-slate-950' : 'bg-[#1b222c] text-slate-300'}`}
            title="Zen Modu (Z) — yalnızca tahta ve saatler"
          >
            <Focus className="w-4 h-4" />
          </button>
          <button
            onClick={() => setFlipped((f) => !f)}
            className="p-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700"
            title="Tahtayı Çevir (F)"
          >
            <ArrowUpDown className="w-4 h-4 text-slate-300" />
          </button>
          <button
            onClick={onOpenFriends}
            className="p-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700"
            title="Arkadaşlar"
          >
            <Users className="w-4 h-4 text-slate-300" />
          </button>
          <button
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700"
            title="Ayarlar"
          >
            <Settings className="w-4 h-4 text-slate-300" />
          </button>
          <button
            onClick={onOpenHistory}
            className="p-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700"
            title="Oyun Geçmişi"
          >
            <History className="w-4 h-4 text-[#e5a93c]" />
          </button>
        </div>
      </header>

      {copiedNotice && (
        <div className="bg-[#2ea06b] text-white text-center text-xs py-1 font-medium">
          {copiedNotice}
        </div>
      )}
      {error && (
        <div className="bg-rose-600 text-white text-center text-xs py-1 font-medium">{error}</div>
      )}

      {mistakeTrainerOpen && analysis ? (
        <main className="flex-1 w-full max-w-5xl mx-auto p-3 sm:p-4">
          <MistakeTrainer
            analysis={analysis}
            theme={settings.boardTheme}
            onClose={() => setMistakeTrainerOpen(false)}
          />
        </main>
      ) : (
        <main
          className={`flex-1 w-full mx-auto p-2.5 sm:p-4 grid grid-cols-1 gap-3.5 items-start ${
            zen ? 'max-w-[600px] zen-layout' : 'max-w-5xl lg:grid-cols-[minmax(0,552px)_1fr]'
          }`}
        >
          {/* Sol kolon */}
          <div className="flex flex-col items-center gap-2">
            {/* Açılış ve ilk hamle geri sayım çubuğu */}
            <div
              className={`${
                zen && abortCountdown === null && isViewingLive ? 'hidden' : 'flex'
              } w-full max-w-[520px] items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#12171e] border border-slate-800 text-xs`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen className="w-3.5 h-3.5 text-[#2ea06b] shrink-0" />
                <span className="truncate text-slate-200">
                  {opening
                    ? `${opening.eco} — ${opening.name}`
                    : state?.status === 'waiting'
                      ? 'Rakip bekleniyor — Oda kodunu veya davet linkini paylaş'
                      : state?.status === 'playing' && (state?.ply ?? 0) < 2
                        ? 'İlk hamle bekleniyor (saat 2. hamlede başlar)'
                        : state?.initialFen
                          ? 'Özel FEN Pozisyonu'
                          : 'Açılış bekleniyor...'}
                </span>
              </div>
              {abortCountdown !== null && state?.status === 'playing' && state.ply < 2 && (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#e5a93c] shrink-0">
                  <Clock className="w-3 h-3" /> {abortCountdown}s
                </span>
              )}
              {!isViewingLive && !analysis && (
                <button
                  onClick={() => setViewPly(null)}
                  className="text-[11px] px-2 py-0.5 rounded bg-[#e5a93c] text-slate-950 font-semibold shrink-0"
                >
                  Canlıya Dön
                </button>
              )}
            </div>

            <PlayerBar
              side={topColor}
              name={topPlayer?.name || 'Rakip bekleniyor...'}
              handle={topPlayer?.handle}
              connected={topPlayer?.connected ?? false}
              disconnectedAt={state?.disconnectedAt[topColor]}
              serverNow={state?.serverNow}
              baseMs={state?.clocks[topColor] ?? 0}
              active={state?.status === 'playing' && state.turn === topColor}
              clockRunning={state?.clockRunning ?? false}
              syncKey={clockSyncKey}
              fen={displayFen}
              canAddFriend={canAddTopFriend}
              onAddFriend={() => handleQuickAddFriend(topPlayer?.handle)}
            />

            <div className="relative w-full max-w-[552px] flex items-stretch justify-center gap-2">
              {analysis && (
                <EvalBar
                  evaluation={selectedAnalyzedMove?.evalAfter}
                  flipped={orientation === 'black'}
                />
              )}
              <Board
                fen={displayFen}
                orientation={orientation}
                theme={settings.boardTheme}
                movableColor={movableColor}
                premoveEnabled={
                  isViewingLive && state?.status === 'playing' && role !== 'spectator'
                }
                lastMove={displayLastMove}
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

            <PlayerBar
              side={bottomColor}
              name={bottomPlayer?.name || session.name}
              handle={bottomPlayer?.handle}
              connected={bottomPlayer?.connected ?? connected}
              disconnectedAt={state?.disconnectedAt[bottomColor]}
              serverNow={state?.serverNow}
              baseMs={state?.clocks[bottomColor] ?? 0}
              active={state?.status === 'playing' && state.turn === bottomColor}
              clockRunning={state?.clockRunning ?? false}
              syncKey={clockSyncKey}
              fen={displayFen}
              canAddFriend={canAddBottomFriend}
              onAddFriend={() => handleQuickAddFriend(bottomPlayer?.handle)}
              onLowTime={() => soundEngine.play('lowTime')}
            />
          </div>

          {/* Sağ kolon */}
          <div className="space-y-3">
            {/* Gelen beraberlik teklifi */}
            {state?.drawOfferedBy &&
              state.drawOfferedBy !== role &&
              role !== 'spectator' &&
              state.status === 'playing' && (
                <div className="p-3 rounded-xl bg-[#e5a93c]/15 border border-[#e5a93c]/40 flex items-center justify-between text-xs">
                  <span className="font-medium text-amber-200">Rakip beraberlik teklif etti.</span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => send({ type: 'accept_draw' })}
                      className="px-2.5 py-1 rounded-lg bg-[#2ea06b] text-white font-semibold"
                    >
                      Kabul Et
                    </button>
                    <button
                      onClick={() => send({ type: 'decline_draw' })}
                      className="px-2.5 py-1 rounded-lg bg-[#1b222c] text-slate-200"
                    >
                      Reddet
                    </button>
                  </div>
                </div>
              )}

            {/* Gelen hamle geri alma (Takeback) teklifi */}
            {state?.takebackOfferedBy &&
              state.takebackOfferedBy !== role &&
              role !== 'spectator' &&
              state.status === 'playing' && (
                <div className="p-3 rounded-xl bg-sky-500/15 border border-sky-500/40 flex items-center justify-between text-xs">
                  <span className="font-medium text-sky-200">Rakip hamle geri almak istiyor.</span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => send({ type: 'accept_takeback' })}
                      className="px-2.5 py-1 rounded-lg bg-sky-600 text-white font-semibold"
                    >
                      Onayla
                    </button>
                    <button
                      onClick={() => send({ type: 'decline_takeback' })}
                      className="px-2.5 py-1 rounded-lg bg-[#1b222c] text-slate-200"
                    >
                      Reddet
                    </button>
                  </div>
                </div>
              )}

            {/* Oyun içi aksiyonlar */}
            {state?.status === 'playing' && role !== 'spectator' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <button
                  disabled={state.ply === 0}
                  onClick={() => send({ type: 'offer_takeback' })}
                  className={`flex items-center justify-center gap-1 py-2 px-2 rounded-xl border text-xs font-medium disabled:opacity-40 transition-colors ${
                    state.takebackOfferedBy === role
                      ? 'bg-sky-500/20 border-sky-500/50 text-sky-200'
                      : 'bg-[#12171e] border-slate-800 hover:bg-[#1b222c] text-slate-200'
                  }`}
                  title="Son hamleyi geri almayı teklif et"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  {state.takebackOfferedBy === role ? 'İptal Et' : 'Geri Al'}
                </button>

                <button
                  onClick={() => send({ type: 'give_time', seconds: 15 })}
                  className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-[#12171e] border border-slate-800 hover:bg-[#1b222c] text-xs font-medium text-slate-200"
                  title="Rakibe +15 saniye süre ekle"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-[#2ea06b]" /> +15s
                </button>

                <button
                  onClick={() => send({ type: 'offer_draw' })}
                  className={`flex items-center justify-center gap-1 py-2 px-2 rounded-xl border text-xs font-medium transition-colors ${
                    state.drawOfferedBy === role
                      ? 'bg-[#e5a93c]/20 border-[#e5a93c]/50 text-amber-200'
                      : 'bg-[#12171e] border-slate-800 hover:bg-[#1b222c] text-slate-200'
                  }`}
                >
                  <Handshake className="w-3.5 h-3.5" />
                  {state.drawOfferedBy === role ? 'Teklifi Çek' : 'Berabere'}
                </button>

                <button
                  onClick={handleResignClick}
                  className={`flex items-center justify-center gap-1 py-2 px-2 rounded-xl border text-xs font-semibold transition-colors ${
                    resignConfirm
                      ? 'bg-rose-600 border-rose-500 text-white'
                      : 'bg-rose-950/50 border-rose-900/70 hover:bg-rose-900/60 text-rose-200'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {(state.ply ?? 0) < 2 ? 'İptal Et' : resignConfirm ? 'Emin misin?' : 'Terk Et'}
                </button>
              </div>
            )}

            {/* Oyun bitti kartı */}
            {state?.status === 'finished' && (
              <div className="bg-[#12171e] border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-[#e5a93c]">Oyun Bitti ({state.result})</span>
                  <span className="text-xs px-2 py-0.5 rounded-lg bg-[#1b222c] text-slate-300">
                    {terminationLabel}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    disabled={Boolean(analyzing) || totalPlies === 0}
                    onClick={runAnalysis}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#2ea06b] hover:bg-[#35b378] disabled:opacity-50 text-xs font-semibold text-white"
                  >
                    <BarChart3 className="w-4 h-4" />
                    {analyzing
                      ? `Analiz (${analyzing.cur}/${analyzing.total})`
                      : analysis
                        ? 'Yeniden Analiz'
                        : 'Stockfish Analiz'}
                  </button>

                  {role !== 'spectator' && (
                    <button
                      onClick={() => send({ type: 'rematch' })}
                      className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#e5a93c] hover:bg-[#eab653] text-xs font-semibold text-slate-950"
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

                {analysisError && <p className="text-xs text-rose-400">{analysisError}</p>}
              </div>
            )}

            {/* Sekmeler (Zen modunda gizli) */}
            {!zen && (<>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#12171e] border border-slate-800 text-xs font-medium">
              <button
                onClick={() => setActiveTab('moves')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-colors ${
                  activeTab === 'moves'
                    ? 'bg-[#1b222c] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <List className="w-3.5 h-3.5" /> Hamleler
              </button>
              <button
                onClick={() => {
                  setActiveTab('chat');
                  setUnreadChat(0);
                }}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-colors ${
                  activeTab === 'chat'
                    ? 'bg-[#1b222c] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" /> Sohbet
                {unreadChat > 0 && (
                  <span className="px-1.5 rounded-full bg-[#e5a93c] text-slate-950 text-[10px] font-bold">
                    {unreadChat}
                  </span>
                )}
              </button>
              <button
                disabled={!analysis}
                onClick={() => setActiveTab('analysis')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-colors disabled:opacity-40 ${
                  activeTab === 'analysis'
                    ? 'bg-[#2ea06b]/25 text-emerald-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" /> Analiz
              </button>
            </div>

            {activeTab === 'moves' && (
              <MoveList
                moves={replay.moves}
                activePly={activePly}
                pgn={state?.pgn || ''}
                startTurn={replay.startTurn}
                onSelectPly={(ply) => setViewPly(ply === totalPlies && !analysis ? null : ply)}
              />
            )}

            {activeTab === 'chat' && (
              <ChatBox
                messages={state?.chat || []}
                onSend={(text) => send({ type: 'chat', text })}
              />
            )}

            {activeTab === 'analysis' && analysis && state && (
              <div className="space-y-3">
                <EvalGraph
                  moves={analysis.moves}
                  selectedPly={activePly}
                  onSelectPly={(ply) => setViewPly(ply)}
                />
                <SummaryCard
                  analysis={analysis}
                  opening={opening}
                  result={state.result}
                  whiteName={state.players.w?.handle || state.players.w?.name}
                  blackName={state.players.b?.handle || state.players.b?.name}
                  onJumpToPly={(ply) => setViewPly(ply)}
                  onStartMistakeTrainer={() => setMistakeTrainerOpen(true)}
                />
                <AnalysisPanel
                  analysis={analysis}
                  selectedPly={activePly}
                  pgn={state.pgn}
                  onSelectPly={(ply) => setViewPly(ply)}
                />
              </div>
            )}
            </>)}
          </div>
        </main>
      )}
    </div>
  );
}
