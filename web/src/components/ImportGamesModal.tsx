import { uiText, isEnglish } from '../i18n/language.ts';
import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Play,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { analyzePgn } from '../engine/analyzer';
import { StockfishClient } from '../engine/stockfish';
import { useI18n } from '../i18n';
import { loadLichessSession } from '../lichess/auth';
import {
  getAllStoredGames,
  putStoredGames,
  updateStoredGameAnalysis,
  type StoredGameRecord,
} from '../storage/idb';
import { buildPersistedAnalysisSummary } from '../utils/analysisPersistence';
import {
  importChessComGames,
  importLichessGames,
} from '../utils/gameImporter';
import { parsePgnAsync } from '../utils/pgnImport';
import type { ReviewContext } from './AnalysisSandboxView';

interface ImportGamesModalProps {
  open: boolean;
  onClose: () => void;
  onGamesImported: () => void;
  onAnalyzeGame: (ctx: ReviewContext) => void;
}

const LS_LICHESS_USER = 'cloudchess_import_lichess_user_v1';
const LS_CHESSCOM_USER = 'cloudchess_import_chesscom_user_v1';

export function storedGameToReviewContext(g: StoredGameRecord): ReviewContext {
  return {
    id: g.id,
    userColor: g.userColor,
    pgn: g.pgn,
    initialFen: g.initialFen,
    result: g.result,
    whiteName: g.whiteName,
    blackName: g.blackName,
    openingLabel: g.opening,
    autoAnalyze: true,
  };
}

export function ImportGamesModal({
  open,
  onClose,
  onGamesImported,
  onAnalyzeGame,
}: ImportGamesModalProps) {
  const { lang } = useI18n();
  const [tab, setTab] = useState<'lichess' | 'chesscom' | 'pgn'>('lichess');
  const [lichessUser, setLichessUser] = useState(
    () =>
      localStorage.getItem(LS_LICHESS_USER) ||
      loadLichessSession()?.account.username ||
      ''
  );
  const [chessComUser, setChessComUser] = useState(
    () => localStorage.getItem(LS_CHESSCOM_USER) || ''
  );
  const [maxGames, setMaxGames] = useState(30);
  const [batchDepth, setBatchDepth] = useState<10 | 12 | 14>(10);
  const [batchCount, setBatchCount] = useState<10 | 25 | 50>(10);
  const [pgnText, setPgnText] = useState('');
  const [pgnPlayerName, setPgnPlayerName] = useState('');

  const [pgnProgress, setPgnProgress] = useState<number | null>(null);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [games, setGames] = useState<StoredGameRecord[]>([]);

  const [batchProgress, setBatchProgress] = useState<{
    gameIdx: number;
    totalGames: number;
    moveCur: number;
    moveTotal: number;
  } | null>(null);

  const fetchAbortRef = useRef<AbortController | null>(null);
  const batchAbortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isOpenRef = useRef(open);

  useEffect(() => {
    isOpenRef.current = open;
    if (!open) {
      setFetching(false);
      setPgnProgress(null);
      return;
    }
    let active = true;
    getAllStoredGames(100).then((rows) => {
      if (active && isOpenRef.current) setGames(rows);
    });
    return () => {
      active = false;
      isOpenRef.current = false;
      fetchAbortRef.current?.abort();
      batchAbortRef.current?.abort();
    };
  }, [open]);

  if (!open) return null;

  const persistAndRefresh = async (fetched: StoredGameRecord[], signal?: AbortSignal) => {
    if (signal?.aborted || !isOpenRef.current) return;
    if (fetched.length === 0) {
      setStatusMsg(lang === 'en' ? 'No standard games found.' : 'Uygun standart maç bulunamadı.');
      return;
    }
    const { added, updated } = await putStoredGames(fetched);
    if (signal?.aborted || !isOpenRef.current) return;
    if (added + updated !== fetched.length) {
      setError(lang === 'en'
        ? 'Could not save games. Check browser storage permissions and available space.'
        : 'Maçlar kaydedilemedi. Tarayıcı depolama izinlerini ve boş alanı kontrol edin.');
      return;
    }
    const all = await getAllStoredGames(100);
    if (signal?.aborted || !isOpenRef.current) return;
    setGames(all);
    onGamesImported();
    setStatusMsg(
      lang === 'en'
        ? `Games added · ${added}  |  Updated · ${updated}`
        : `${added} yeni maç eklendi (${updated} güncellendi).`
    );
    return true;
  };

  const handleFetchLichess = async () => {
    setError(null);
    setStatusMsg(null);
    fetchAbortRef.current?.abort();
    const ctrl = new AbortController();
    fetchAbortRef.current = ctrl;
    setFetching(true);
    try {
      const clean = lichessUser.trim();
      if (clean) localStorage.setItem(LS_LICHESS_USER, clean);
      const imported = await importLichessGames(clean, {
        max: maxGames,
        signal: ctrl.signal,
      });
      await persistAndRefresh(imported, ctrl.signal);
    } catch (err) {
      if (!ctrl.signal.aborted && isOpenRef.current && !(err instanceof DOMException && err.name === 'AbortError')) {
        setError(err instanceof Error ? err.message : uiText("Lichess içe aktarma hatası.", "Lichess import failed."));
      }
    } finally {
      if (!ctrl.signal.aborted && isOpenRef.current) {
        setFetching(false);
      }
    }
  };

  const handleFetchChessCom = async () => {
    setError(null);
    setStatusMsg(null);
    fetchAbortRef.current?.abort();
    const ctrl = new AbortController();
    fetchAbortRef.current = ctrl;
    setFetching(true);
    try {
      const clean = chessComUser.trim();
      if (clean) localStorage.setItem(LS_CHESSCOM_USER, clean);
      const imported = await importChessComGames(clean, {
        max: maxGames,
        signal: ctrl.signal,
      });
      await persistAndRefresh(imported, ctrl.signal);
    } catch (err) {
      if (!ctrl.signal.aborted && isOpenRef.current && !(err instanceof DOMException && err.name === 'AbortError')) {
        setError(err instanceof Error ? err.message : uiText("Chess.com içe aktarma hatası.", "Chess.com import failed."));
      }
    } finally {
      if (!ctrl.signal.aborted && isOpenRef.current) {
        setFetching(false);
      }
    }
  };

  const handleImportPgn = async () => {
    setError(null);
    setStatusMsg(null);
    const ctrl = new AbortController();
    fetchAbortRef.current = ctrl;
    setFetching(true);
    setPgnProgress(0);
    try {
      const parsed = await parsePgnAsync(pgnText, pgnPlayerName, ctrl.signal, setPgnProgress);
      if (ctrl.signal.aborted || !isOpenRef.current) return;
      setPgnProgress(null);
      if (parsed.length === 0) {
        setError(lang === 'en'
          ? 'No valid PGN games found in input.'
          : 'Metin içinde geçerli bir PGN maçı bulunamadı.');
        return;
      }
      if (await persistAndRefresh(parsed, ctrl.signal)) {
        setPgnText((current) => current === pgnText ? '' : current);
      }
    } catch {
      if (!ctrl.signal.aborted) {
        setError(lang === 'en' ? 'Could not import PGN.' : 'PGN içe aktarılamadı.');
      }
    } finally {
      if (fetchAbortRef.current === ctrl && isOpenRef.current) {
        setFetching(false);
        setPgnProgress(null);
      }
    }
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPgnText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const allUnanalyzed = games.filter((g) => !g.analysisSummary && g.pgn);
  const unanalyzedTargets = allUnanalyzed.slice(0, batchCount);

  const handleBatchAnalyze = async () => {
    if (unanalyzedTargets.length === 0 || batchProgress) return;
    batchAbortRef.current?.abort();
    const ctrl = new AbortController();
    batchAbortRef.current = ctrl;
    setError(null);

    const targets = [...unanalyzedTargets];
    const sharedSf = new StockfishClient();
    try {
      for (let i = 0; i < targets.length; i++) {
        if (ctrl.signal.aborted || !isOpenRef.current) break;
        const g = targets[i];
        setBatchProgress({
          gameIdx: i + 1,
          totalGames: targets.length,
          moveCur: 0,
          moveTotal: 1,
        });
        try {
          const res = await analyzePgn(
            g.pgn,
            (cur, total) => {
              if (!ctrl.signal.aborted && isOpenRef.current) {
                setBatchProgress({
                  gameIdx: i + 1,
                  totalGames: targets.length,
                  moveCur: cur,
                  moveTotal: Math.max(1, total),
                });
              }
            },
            batchDepth,
            ctrl.signal,
            g.initialFen,
            undefined,
            sharedSf
          );
          if (ctrl.signal.aborted || !isOpenRef.current) break;
          const summary = buildPersistedAnalysisSummary(res, g.pgn, batchDepth);
          await updateStoredGameAnalysis(g.id, summary, { ...g, cachedAnalysis: res });
        } catch (err) {
          if (ctrl.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) break;
        }
      }
    } finally {
      sharedSf.terminate();
    }

    if (batchAbortRef.current === ctrl) batchAbortRef.current = null;
    if (!isOpenRef.current) return;
    setBatchProgress(null);
    const refreshed = await getAllStoredGames(100);
    if (!isOpenRef.current) return;
    setGames(refreshed);
    onGamesImported();
    if (!ctrl.signal.aborted) {
      setStatusMsg(
        lang === 'en'
          ? 'Batch Stockfish analysis complete! Open Insights to view your report.'
          : 'Toplu Stockfish taraması tamamlandı! Zayıf noktalarını İçgörüler ekranında görebilirsin.'
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'en' ? 'Import Games' : 'Oyun İçe Aktar'}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-yuzey border border-cizgi rounded-2xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi shrink-0">
          <div className="flex items-center gap-2 text-sm font-bold text-metin">
            <Download className="w-4 h-4 text-ana" />
            <span>{lang === 'en' ? 'Import & Scan Games' : 'Maç İçe Aktar & Tara'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'en' ? 'Close' : 'Kapat'}
            className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto text-xs">
          {/* Kaynak Sekmeleri */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-zemin border border-cizgi font-semibold">
            {(
              [
                { id: 'lichess', label: 'Lichess' },
                { id: 'chesscom', label: 'Chess.com' },
                { id: 'pgn', label: lang === 'en' ? 'PGN / File' : 'PGN / Dosya' },
              ] as const
            ).map((tItem) => (
              <button
                key={tItem.id}
                disabled={fetching}
                type="button"
                onClick={() => {
                  setTab(tItem.id);
                  setError(null);
                }}
                className={`py-1.5 rounded-lg transition-colors ${
                  tab === tItem.id
                    ? 'bg-ana text-ana-ustu'
                    : 'text-metin-soluk hover:text-metin'
                }`}
              >
                {tItem.label}
              </button>
            ))}
          </div>

          {tab === 'lichess' && (
            <div className="space-y-2.5 bg-zemin border border-cizgi rounded-xl p-3">
              <div className="flex flex-wrap gap-2">
                <input
                  value={lichessUser}
                  onChange={(e) => setLichessUser(e.target.value)}
                  placeholder={lang === 'en' ? 'Lichess username' : 'Lichess kullanıcı adı'}
                  className="flex-1 min-w-[160px] px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin focus:outline-none focus:border-ana"
                />
                <select
                  value={maxGames}
                  onChange={(e) => setMaxGames(Number(e.target.value))}
                  className="px-2.5 py-2 rounded-xl bg-yuzey border border-cizgi text-metin"
                >
                  <option value={15}>15 {lang === 'en' ? 'games' : 'maç'}</option>
                  <option value={30}>30 {lang === 'en' ? 'games' : 'maç'}</option>
                  <option value={50}>50 {lang === 'en' ? 'games' : 'maç'}</option>
                </select>
                <button
                  type="button"
                  disabled={fetching || !lichessUser.trim()}
                  onClick={handleFetchLichess}
                  className="px-4 py-2 rounded-xl bg-ana hover:bg-ana-hover disabled:opacity-45 text-ana-ustu font-semibold inline-flex items-center gap-1.5"
                >
                  {fetching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  {lang === 'en' ? 'Fetch Games' : 'Maçları Getir'}
                </button>
              </div>
              <p className="text-[11px] text-metin-soluk">
                {lang === 'en'
                  ? 'Imports standard & Chess960 games with clock timestamps ([%clk]) and openings.'
                  : 'Standart ve Chess960 maçlarını saat verisi ([%clk]) ve açılış isimleriyle indirir.'}
              </p>
            </div>
          )}

          {tab === 'chesscom' && (
            <div className="space-y-2.5 bg-zemin border border-cizgi rounded-xl p-3">
              <div className="flex flex-wrap gap-2">
                <input
                  value={chessComUser}
                  onChange={(e) => setChessComUser(e.target.value)}
                  placeholder={lang === 'en' ? 'Chess.com username' : 'Chess.com kullanıcı adı'}
                  className="flex-1 min-w-[160px] px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin focus:outline-none focus:border-ana"
                />
                <select
                  value={maxGames}
                  onChange={(e) => setMaxGames(Number(e.target.value))}
                  className="px-2.5 py-2 rounded-xl bg-yuzey border border-cizgi text-metin"
                >
                  <option value={15}>15 {lang === 'en' ? 'games' : 'maç'}</option>
                  <option value={30}>30 {lang === 'en' ? 'games' : 'maç'}</option>
                  <option value={50}>50 {lang === 'en' ? 'games' : 'maç'}</option>
                </select>
                <button
                  type="button"
                  disabled={fetching || !chessComUser.trim()}
                  onClick={handleFetchChessCom}
                  className="px-4 py-2 rounded-xl bg-ana hover:bg-ana-hover disabled:opacity-45 text-ana-ustu font-semibold inline-flex items-center gap-1.5"
                >
                  {fetching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  {lang === 'en' ? 'Fetch Games' : 'Maçları Getir'}
                </button>
              </div>
              <p className="text-[11px] text-metin-soluk">
                {lang === 'en'
                  ? 'Fetches recent monthly archives directly from Chess.com public API into your browser.'
                  : 'Son aylık arşivleri doğrudan Chess.com açık API üzerinden tarayıcına kaydeder.'}
              </p>
            </div>
          )}

          {tab === 'pgn' && (
            <div className="space-y-2.5 bg-zemin border border-cizgi rounded-xl p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  disabled={fetching}
                  value={pgnPlayerName}
                  onChange={(e) => setPgnPlayerName(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'Your name in PGN (for personal practice)'
                      : 'PGN içindeki adın (kişisel çalışma için)'
                  }
                  className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin focus:outline-none focus:border-ana"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pgn,text/plain"
                  onChange={(e) => handleFileUpload(e.target.files?.[0])}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={fetching}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium"
                >
                  <Upload className="w-3.5 h-3.5 text-ana" /> {uiText(".PGN Dosyası Seç", "Choose PGN file")}
                </button>
              </div>
              <textarea
                rows={4}
                spellCheck={false}
                readOnly={fetching}
                value={pgnText}
                onChange={(e) => setPgnText(e.target.value)}
                placeholder={
                  lang === 'en'
                    ? 'Paste one or multiple PGN games here...'
                    : 'Tekli veya çoklu PGN metnini buraya yapıştır...'
                }
                className="w-full p-2.5 rounded-xl bg-yuzey border border-cizgi font-mono text-xs text-metin focus:outline-none focus:border-ana"
              />
              <button
                type="button"
                disabled={fetching || !pgnText.trim()}
                onClick={handleImportPgn}
                className="w-40 justify-center tabular-nums px-4 py-2 rounded-xl bg-ana hover:bg-ana-hover disabled:opacity-45 text-ana-ustu font-semibold inline-flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                {pgnProgress !== null
                  ? `PGN ${pgnProgress}%`
                  : fetching
                    ? lang === 'en' ? 'Saving…' : 'Kaydediliyor…'
                    : lang === 'en' ? 'Import PGN' : 'PGN İçe Aktar'}
              </button>
              {pgnProgress !== null && (
                <button type="button" className="ml-3 text-tehlike font-semibold"
                  onClick={() => fetchAbortRef.current?.abort()}>
                  {lang === 'en' ? 'Cancel' : 'İptal'}
                </button>
              )}
            </div>
          )}

          {error && (
            <div className="p-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-tehlike">
              {error}
            </div>
          )}

          {statusMsg && (
            <div className="p-2.5 rounded-xl bg-ana/15 border border-ana/40 text-ana font-medium flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {/* Toplu Stockfish Analizi */}
          {allUnanalyzed.length > 0 && (
            <div className="p-3 rounded-xl bg-safran/10 border border-safran/40 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-metin">
                    {lang === 'en'
                      ? `Games ready for Stockfish analysis · ${allUnanalyzed.length}`
                      : `${allUnanalyzed.length} maç Stockfish zayıf nokta taraması bekliyor`}
                  </div>
                  <div className="text-[11px] text-metin-soluk">
                    {lang === 'en'
                      ? `Runs in-browser at depth ${batchDepth} using one shared engine instance and caches results locally.`
                      : `Tek paylaşımlı Stockfish örneğiyle ${batchDepth} derinlikte tarar ve sonuçları yerel önbelleğe kaydeder.`}
                  </div>
                </div>
                {batchProgress ? (
                  <button
                    type="button"
                    onClick={() => batchAbortRef.current?.abort()}
                    className="px-3 py-1.5 rounded-lg bg-tehlike text-tehlike-ustu font-semibold"
                  >
                    {lang === 'en' ? 'Cancel' : 'İptal'}
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      aria-label={lang === 'en' ? 'Batch depth' : 'Tarama derinliği'}
                      value={batchDepth}
                      onChange={(e) => setBatchDepth(Number(e.target.value) as 10 | 12 | 14)}
                      className="px-2 py-1.5 rounded-lg bg-zemin border border-cizgi text-[11px] text-metin"
                    >
                      <option value={10}>{lang === 'en' ? 'Depth 10 (Fast)' : 'Derinlik 10 (Hızlı)'}</option>
                      <option value={12}>{lang === 'en' ? 'Depth 12 (Balanced)' : 'Derinlik 12 (Dengeli)'}</option>
                      <option value={14}>{lang === 'en' ? 'Depth 14 (Deep)' : 'Derinlik 14 (Derin)'}</option>
                    </select>
                    <select
                      aria-label={lang === 'en' ? 'Games to scan' : 'Taranacak maç sayısı'}
                      value={batchCount}
                      onChange={(e) => setBatchCount(Number(e.target.value) as 10 | 25 | 50)}
                      className="px-2 py-1.5 rounded-lg bg-zemin border border-cizgi text-[11px] text-metin"
                    >
                      <option value={10}>10 {lang === 'en' ? 'games' : 'maç'}</option>
                      <option value={25}>25 {lang === 'en' ? 'games' : 'maç'}</option>
                      <option value={50}>50 {lang === 'en' ? 'games' : 'maç'}</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleBatchAnalyze}
                      className="px-3.5 py-2 rounded-xl bg-safran hover:opacity-95 text-safran-ustu font-bold inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {lang === 'en'
                        ? `Analyze (${unanalyzedTargets.length})`
                        : `${unanalyzedTargets.length} Maçı Analiz Et`}
                    </button>
                  </div>
                )}
              </div>
              {batchProgress && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono text-metin">
                    <span>
                      {lang === 'en' ? 'Game' : 'Maç'} {batchProgress.gameIdx}/{batchProgress.totalGames}
                    </span>
                    <span>
                      {batchProgress.moveCur}/{batchProgress.moveTotal}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zemin overflow-hidden">
                    <div
                      className="h-full bg-safran transition-all"
                      style={{
                        width: `${Math.round(
                          (((batchProgress.gameIdx - 1) +
                            batchProgress.moveCur / batchProgress.moveTotal) /
                            batchProgress.totalGames) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Kayıtlı / İçe Aktarılan Maçlar Listesi */}
          {games.length > 0 && (
            <div className="space-y-2">
              <div className="font-semibold text-metin-soluk uppercase tracking-wider text-[10px]">
                {lang === 'en' ? `Stored Library (${games.length})` : `Yerel Maç Kütüphanesi (${games.length})`}
              </div>
              <div className="max-h-60 overflow-y-auto divide-y divide-cizgi border border-cizgi rounded-xl bg-zemin">
                {games.slice(0, 30).map((g) => (
                  <div key={g.id} className="p-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-yuzey-2 border border-cizgi font-mono text-[10px] uppercase text-metin-soluk shrink-0">
                          {g.source}
                        </span>
                        <span className="font-semibold text-metin truncate">
                          {g.whiteName || uiText("Beyaz", "White")} vs {g.blackName || uiText("Siyah", "Black")}
                        </span>
                        <span className="font-mono text-ana font-bold shrink-0">{g.result}</span>
                      </div>
                      <div className="text-[11px] text-metin-soluk truncate mt-0.5">
                        {g.opening || '—'}
                        {g.whiteAccuracy !== undefined
                          ? (isEnglish() ? ` • W ${g.whiteAccuracy}% / B ${g.blackAccuracy}%` : ` • B %${g.whiteAccuracy} / S %${g.blackAccuracy}`)
                          : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onAnalyzeGame(storedGameToReviewContext(g));
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey hover:border-ana/50 border border-cizgi text-ana font-semibold shrink-0"
                    >
                      <Play className="w-3 h-3" />
                      {lang === 'en' ? 'Analyze' : 'Analiz'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
