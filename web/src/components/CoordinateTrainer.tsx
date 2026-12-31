import { Visualization } from './Visualization';
import { PageHeader } from './ui/PageHeader';
import { uiText, percent } from '../i18n/language.ts';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Crosshair,
  Infinity as InfinityIcon,
  Play,
  RotateCcw,
  Settings,
  Square,
  Timer,
  Trophy,
} from 'lucide-react';
import { soundEngine } from '../audio/sounds';
import { BOARD_THEMES, useSettings } from '../storage/settings';
import {
  loadCoordBest,
  recordCoordScore,
  type CoordinateBest,
} from '../storage/training';

interface CoordinateTrainerProps {
  onBack: () => void;
  onOpenSettings: () => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;
const ROUND_SECONDS = 30;

const START_PIECES: Record<string, { glyph: string; color: 'w' | 'b' }> = {
  a8: { glyph: '♜', color: 'b' },
  b8: { glyph: '♞', color: 'b' },
  c8: { glyph: '♝', color: 'b' },
  d8: { glyph: '♛', color: 'b' },
  e8: { glyph: '♚', color: 'b' },
  f8: { glyph: '♝', color: 'b' },
  g8: { glyph: '♞', color: 'b' },
  h8: { glyph: '♜', color: 'b' },
  a7: { glyph: '♟', color: 'b' },
  b7: { glyph: '♟', color: 'b' },
  c7: { glyph: '♟', color: 'b' },
  d7: { glyph: '♟', color: 'b' },
  e7: { glyph: '♟', color: 'b' },
  f7: { glyph: '♟', color: 'b' },
  g7: { glyph: '♟', color: 'b' },
  h7: { glyph: '♟', color: 'b' },
  a2: { glyph: '♙', color: 'w' },
  b2: { glyph: '♙', color: 'w' },
  c2: { glyph: '♙', color: 'w' },
  d2: { glyph: '♙', color: 'w' },
  e2: { glyph: '♙', color: 'w' },
  f2: { glyph: '♙', color: 'w' },
  g2: { glyph: '♙', color: 'w' },
  h2: { glyph: '♙', color: 'w' },
  a1: { glyph: '♖', color: 'w' },
  b1: { glyph: '♘', color: 'w' },
  c1: { glyph: '♗', color: 'w' },
  d1: { glyph: '♕', color: 'w' },
  e1: { glyph: '♔', color: 'w' },
  f1: { glyph: '♗', color: 'w' },
  g1: { glyph: '♘', color: 'w' },
  h1: { glyph: '♖', color: 'w' },
};

const HEATMAP_KEY = 'cloudchess_coord_heatmap_v1';
type SquareHeatMap = Record<string, { hits: number; misses: number }>;
type DurationMode = '30' | '60' | 'untimed';

function loadSquareHeatmap(): SquareHeatMap {
  try {
    const raw = localStorage.getItem(HEATMAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as SquareHeatMap) : {};
  } catch {
    return {};
  }
}

function saveSquareHeatmap(map: SquareHeatMap): void {
  try {
    localStorage.setItem(HEATMAP_KEY, JSON.stringify(map));
  } catch {
    // ignore storage failures
  }
}

function randomSquare(exclude?: string, weakPool?: string[]): string {
  if (weakPool && weakPool.length > 0 && Math.random() < 0.72) {
    const candidates = weakPool.filter((sq) => sq !== exclude);
    if (candidates.length > 0) {
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
  }
  for (let i = 0; i < 10; i++) {
    const f = FILES[Math.floor(Math.random() * 8)];
    const r = RANKS[Math.floor(Math.random() * 8)];
    const sq = `${f}${r}`;
    if (sq !== exclude) return sq;
  }
  return 'e4';
}

function RoundClock({
  running,
  untimed,
  durationSec,
  endAt,
  orientation,
  target,
  nextTarget,
  onFinish,
}: {
  running: boolean;
  untimed: boolean;
  durationSec: number;
  endAt: number;
  orientation: 'white' | 'black';
  target: string;
  nextTarget: string;
  onFinish: () => void;
}) {
  const [timeLeftMs, setTimeLeftMs] = useState(durationSec * 1000);
  useEffect(() => {
    if (!running || untimed) {
      setTimeLeftMs(durationSec * 1000);
      return;
    }
    setTimeLeftMs(durationSec * 1000);
    let lastBeepSec = 6;

    const id = window.setInterval(() => {
      const rem = Math.max(0, endAt - performance.now());
      setTimeLeftMs(rem);
      const sec = Math.ceil(rem / 1000);
      if (sec <= 5 && sec > 0 && sec < lastBeepSec) {
        lastBeepSec = sec;
        soundEngine.play('tick');
      }
      if (rem <= 0) {
        clearInterval(id);
        onFinish();
      }
    }, 100);

    return () => clearInterval(id);
  }, [running, untimed, durationSec, endAt, onFinish]);

  const pctLeft = untimed
    ? 100
    : Math.max(0, Math.min(100, (timeLeftMs / Math.max(1000, durationSec * 1000)) * 100));

  return (
    <div className="w-[var(--stage-board)] space-y-1.5">
      <div className="flex items-center justify-between text-xs px-1 gap-2">
        <span className="text-metin-soluk shrink-0">
          <span className="hidden sm:inline">{uiText("Bakış:", "View")} </span>
          <strong className="text-metin">
            {orientation === 'white' ? uiText("Beyaz", "White") : uiText("Siyah", "Black")}
          </strong>
        </span>
        {running && (
          <div className="flex items-center gap-2 font-mono tabular">
            <span aria-live="polite" aria-atomic="true" className="px-2 py-0.5 rounded bg-ana text-ana-ustu font-bold text-xs">
              {uiText("Hedef:", "Target")} {target}
            </span>
            <span className="text-[11px] text-metin-soluk">
              {uiText("Sonraki:", "Next")} <strong className="text-metin">{nextTarget}</strong>
            </span>
          </div>
        )}
        {untimed ? (
          <span className="inline-flex items-center gap-1 font-mono font-bold text-safran shrink-0">
            <InfinityIcon className="w-3.5 h-3.5" /> {uiText("Süresiz", "Untimed")}
          </span>
        ) : (
          <span
            className={`inline-flex items-center gap-1 font-mono font-bold tabular shrink-0 ${
              running && timeLeftMs < 6000 ? 'text-tehlike' : 'text-ana'
            }`}
          >
            <Timer className="w-3.5 h-3.5" /> {(timeLeftMs / 1000).toFixed(1)}s
          </span>
        )}
      </div>
      <div className="w-full h-1.5 rounded-full bg-yuzey overflow-hidden border border-cizgi">
        <div
          className={`h-full origin-left transition-transform duration-75 ${
            untimed ? 'bg-safran/70' : timeLeftMs < 6000 ? 'bg-tehlike' : 'bg-ana'
          }`}
          style={{ transform: `scaleX(${pctLeft / 100})` }}
        />
      </div>
    </div>
  );
}

export function CoordinateTrainer({ onBack, onOpenSettings }: CoordinateTrainerProps) {
  const settings = useSettings();
  const themeSwatch =
    BOARD_THEMES.find((t) => t.id === settings.boardTheme)?.swatch ?? ['#f0d9b5', '#b58863'];

  const [mode, setMode] = useState<keyof CoordinateBest>('white');
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [showHelperCoords, setShowHelperCoords] = useState(false);
  const [showPieces, setShowPieces] = useState(false);
  const [durationMode, setDurationMode] = useState<DurationMode>('30');
  const [drillWeakOnly, setDrillWeakOnly] = useState(false);
  const [heatmap, setHeatmap] = useState<SquareHeatMap>(() => loadSquareHeatmap());
  const untimed = durationMode === 'untimed';
  const durationSec = durationMode === '60' ? 60 : ROUND_SECONDS;

  const [exercise, setExercise] = useState(0);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [target, setTarget] = useState<string>('e4');
  const [nextTarget, setNextTarget] = useState<string>('d5');
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [flash, setFlash] = useState<{ sq: string; ok: boolean } | null>(null);
  const [best, setBest] = useState<CoordinateBest>(() => loadCoordBest());
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [assistedRun, setAssistedRun] = useState(false);
  const [wasNonRecordRun, setWasNonRecordRun] = useState<'untimed' | '60s' | 'weak' | null>(null);

  const hitsRef = useRef(0);
  const deadline = useRef(0);
  const flashTimer = useRef<number>();
  useEffect(() => () => window.clearTimeout(flashTimer.current), []);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const durationModeRef = useRef(durationMode);
  durationModeRef.current = durationMode;
  const drillWeakRef = useRef(drillWeakOnly);
  drillWeakRef.current = drillWeakOnly;
  const helperUsedRef = useRef(false);
  if (running && showHelperCoords) helperUsedRef.current = true;

  const weakSquares = Object.entries(heatmap)
    .filter(([, v]) => v.misses > 0 && v.hits / Math.max(1, v.hits + v.misses) < 0.8)
    .sort((a, b) => b[1].misses - a[1].misses)
    .slice(0, 16)
    .map(([sq]) => sq);
  const weakSquaresRef = useRef(weakSquares);
  weakSquaresRef.current = weakSquares;

  const pickOrientation = useCallback((m: keyof CoordinateBest): 'white' | 'black' => {
    if (m === 'random') return Math.random() < 0.5 ? 'white' : 'black';
    return m;
  }, []);

  const startRound = useCallback(() => {
    const ori = pickOrientation(mode);
    setOrientation(ori);
    const pool = drillWeakOnly ? weakSquaresRef.current : undefined;
    const first = randomSquare(undefined, pool);
    const second = randomSquare(first, pool);
    setTarget(first);
    setNextTarget(second);
    setHits(0);
    hitsRef.current = 0;
    setMisses(0);
    setFlash(null);
    setIsNewRecord(false);
    setAssistedRun(showHelperCoords);
    setWasNonRecordRun(
      durationMode === 'untimed'
        ? 'untimed'
        : durationMode === '60'
          ? '60s'
          : drillWeakOnly
            ? 'weak'
            : null
    );
    helperUsedRef.current = showHelperCoords;
    setFinished(false);
    deadline.current =
      durationMode === 'untimed'
        ? Number.POSITIVE_INFINITY
        : performance.now() + (durationMode === '60' ? 60 : ROUND_SECONDS) * 1000;
    setRunning(true);
    soundEngine.play('gameStart');
  }, [mode, pickOrientation, showHelperCoords, durationMode, drillWeakOnly]);

  const finishRound = useCallback(() => {
    setRunning(false);
    setFinished(true);
    if (
      helperUsedRef.current ||
      durationModeRef.current !== '30' ||
      drillWeakRef.current
    ) {
      setAssistedRun(helperUsedRef.current);
      setIsNewRecord(false);
      soundEngine.play('gameEnd');
      return;
    }
    const res = recordCoordScore(modeRef.current, hitsRef.current);
    setBest(res.best);
    setIsNewRecord(res.isNewRecord);
    soundEngine.play(res.isNewRecord ? 'victory' : 'gameEnd');
  }, []);

  useEffect(() => {
    if (running || exercise) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          el.tagName === 'SELECT' ||
          el.tagName === 'BUTTON' ||
          el.tagName === 'A' ||
          el.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startRound();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [running, startRound, exercise]);

  const handleSquareClick = (sq: string) => {
    if (!running || (!untimed && performance.now() >= deadline.current)) return;
    const isHit = sq === target;
    setHeatmap((prev) => {
      const cur = prev[target] ?? { hits: 0, misses: 0 };
      const next: SquareHeatMap = {
        ...prev,
        [target]: {
          hits: cur.hits + (isHit ? 1 : 0),
          misses: cur.misses + (isHit ? 0 : 1),
        },
      };
      saveSquareHeatmap(next);
      return next;
    });

    if (isHit) {
      hitsRef.current += 1;
      setHits(hitsRef.current);
      setFlash({ sq, ok: true });
      soundEngine.play('correct');
      setTarget(nextTarget);
      const pool = drillWeakOnly ? weakSquaresRef.current : undefined;
      setNextTarget(randomSquare(nextTarget, pool));
    } else {
      setMisses((m) => m + 1);
      setFlash({ sq, ok: false });
      soundEngine.play('wrong');
    }
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => {
      setFlash((prev) => (prev?.sq === sq ? null : prev));
    }, 240);
  };

  const displayRanks = orientation === 'white' ? RANKS : [...RANKS].reverse();
  const displayFiles = orientation === 'white' ? FILES : [...FILES].reverse();
  const totalClicks = hits + misses;
  const accuracy = totalClicks > 0 ? Math.round((hits / totalClicks) * 100) : 0;
  const heatmapTrackedCount = Object.keys(heatmap).length;

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      <header className="vision-bar flex items-center justify-between gap-2 px-3 py-2 border-b border-cizgi bg-yuzey">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors shrink-0"
            aria-label={uiText("Bulmacaya dön", "Back to puzzles")}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <Crosshair className="w-4 h-4 text-ana shrink-0" />
          <PageHeader className="truncate" title={uiText("Tahta görüşü", "Board vision")} />
        </div>

        <button
          onClick={onOpenSettings}
          className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin transition-colors shrink-0"
          aria-label={uiText("Ayarlar", "Settings")}
          title={uiText("Ayarlar", "Settings")}
        >
          <Settings className="w-4 h-4" />
        </button>
      </header>

      <div className="choice-bar vision-modes mx-auto" role="group" aria-label={uiText('Görüş alıştırması', 'Vision drill')}>
        {[uiText('Koordinatlar','Coordinates'), uiText('Kare rengi','Square color'), uiText('En kısa at yolu','Shortest knight path'), uiText('Kör hesap','Blind calculation')].map((v,i) =>
          <button key={v} type="button" disabled={running} aria-pressed={exercise===i} onClick={()=>setExercise(i)}>{v}</button>)}
      </div>
      {exercise ? <Visualization key={exercise} mode={exercise} /> : <main className="coordinate-lab flex-1 w-full max-w-5xl mx-auto p-2.5 sm:p-3 grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start">
        {/* Sol kolon: Etkileşimli Koordinat Tahtası */}
        <div className="board-stage board-stage-compact mx-auto w-fit flex flex-col items-center gap-2">
          {/* Süre ve hedef çubuğu */}
          <RoundClock
            running={running}
            untimed={untimed}
            durationSec={durationSec}
            endAt={deadline.current}
            orientation={orientation}
            target={target}
            nextTarget={nextTarget}
            onFinish={finishRound}
          />

          {/* 8x8 Tahta */}
          <div className="relative aspect-square w-[var(--stage-board)] rounded-[10px] overflow-hidden select-none board-shell">
            <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
              {displayRanks.map((rank, rIdx) =>
                displayFiles.map((file, fIdx) => {
                  const sq = `${file}${rank}`;
                  const isLight = (rIdx + fIdx) % 2 === 0;
                  const coordColor = settings.boardTheme === 'toprak'
                    ? 'var(--ana-ustu)'
                    : themeSwatch[isLight ? 1 : 0];
                  const isFlashed = flash?.sq === sq;
                  const piece = showPieces ? START_PIECES[sq] : undefined;
                  return (
                    <button
                      key={sq}
                      type="button"
                      disabled={!running}
                      aria-label={sq}
                      onClick={() => handleSquareClick(sq)}
                      style={{ backgroundColor: isLight ? themeSwatch[0] : themeSwatch[1] }}
                      className="relative w-full h-full flex items-center justify-center focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-safran active:brightness-95"
                    >
                      {piece && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none select-none text-[clamp(1.25rem,4.4vw,2.6rem)] leading-none opacity-80"
                          style={{
                            color: piece.color === 'w' ? '#fbfaf7' : '#1b1a18',
                            textShadow:
                              piece.color === 'w'
                                ? '0 1px 2px rgba(0,0,0,0.75)'
                                : '0 1px 1px rgba(255,255,255,0.28)',
                          }}
                        >
                          {piece.glyph}
                        </span>
                      )}
                      {isFlashed && (
                        <span
                          className={`absolute inset-0 ${
                            flash.ok ? 'bg-ana/25' : 'bg-tehlike/70'
                          }`}
                        />
                      )}
                      {showHelperCoords && fIdx === 0 && (
                        <span
                          style={{ color: coordColor }}
                          className="absolute top-0.5 left-1 text-[10px] font-bold pointer-events-none"
                        >
                          {rank}
                        </span>
                      )}
                      {showHelperCoords && rIdx === 7 && (
                        <span
                          style={{ color: coordColor }}
                          className="absolute bottom-0.5 right-1 text-[10px] font-bold pointer-events-none"
                        >
                          {file}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Kutu olmadan saydam filigran gösterge — orta kareler tamamen görünür ve tıklanabilir */}
            {running && (
              <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center">
                <span
                  className="font-mono text-6xl sm:text-7xl font-extrabold tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]"
                  style={{ color: 'rgba(255,255,255,0.85)' }}
                >
                  {target}
                </span>
              </div>
            )}

            {/* Başlangıç / Bitiş katmanı */}
            {!running && (
              <div className="absolute inset-0 bg-zemin/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4">
                <div className="vision-start w-full max-w-xs bg-yuzey border border-cizgi rounded-2xl p-4 sm:p-5 text-center space-y-3 shadow-2xl">
                  {finished ? (
                    <>
                      <div className="ust-etiket">
                        {wasNonRecordRun === 'untimed' ? uiText("Alıştırma Tamamlandı", "Practice finished") : uiText("Süre Doldu", "Time’s up")}
                      </div>
                      <div className="font-mono text-4xl font-extrabold text-ana tabular">
                        {hits} <span className="text-base font-normal text-metin-soluk">{uiText("kare", "squares")}</span>
                      </div>
                      {isNewRecord && !assistedRun && !wasNonRecordRun && (
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-ana/20 text-ana text-xs font-semibold">
                          <Trophy className="w-3.5 h-3.5" /> {uiText("Yeni Kişisel Rekor!", "New personal best!")}
                        </div>
                      )}
                      {(assistedRun || wasNonRecordRun) && (
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-yuzey-2 border border-cizgi text-metin-soluk text-[11px] font-medium">
                          {wasNonRecordRun === 'untimed'
                            ? uiText("Süresiz alıştırma — 30 sn rekoru değişmedi", "Untimed practice — 30s best unchanged")
                            : wasNonRecordRun === '60s'
                              ? uiText("60 sn alıştırma — 30 sn rekoru değişmedi", "60s endurance — 30s best unchanged")
                              : wasNonRecordRun === 'weak'
                                ? uiText("Zayıf kare çalışması — 30 sn rekoru değişmedi", "Weak-square drill — 30s best unchanged")
                                : uiText("Alıştırma (yardımcı koordinatlar açık — rekor kaydedilmedi)", "Practice (helper labels on — best unchanged)")}
                        </div>
                      )}
                      <div className="text-xs text-metin-soluk">
                        {uiText("Doğruluk:", "Accuracy")} <strong className="text-metin">{percent(accuracy)}</strong> ({misses}{' '}
                        {uiText("hata)", "errors)")}
                      </div>
                      <button
                        onClick={startRound}
                        className="w-full min-h-11 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu font-semibold text-sm"
                      >
                        <RotateCcw className="w-4 h-4" /> {uiText("Tekrar Dene", "Try again")}
                      </button>
                    </>
                  ) : (
                    <>
                      <Crosshair className="w-7 h-7 text-ana mx-auto" />
                      <h2 className="baslik-bolum">{uiText("Koordinat turu", "Coordinate round")}</h2>
                      <p className="text-xs text-metin-soluk leading-relaxed">
                        {durationMode === 'untimed'
                          ? uiText("Süre baskısı olmadan tahtadaki kareleri sakin tempoda bul.", "Find the named squares at your own pace.")
                          : durationMode === '60'
                            ? uiText("60 saniye içinde olabildiğince çok kare bul.", "Find as many squares as you can in 60 seconds.")
                            : uiText("30 saniye içinde beliren kareleri bul. Önce isabet, sonra hız.", "Find as many squares as you can in 30 seconds. Aim for accuracy first, then speed.")}
                      </p>
                      <button
                        onClick={startRound}
                        className="w-full min-h-11 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-safran hover:opacity-95 text-safran-ustu font-semibold text-sm"
                      >
                        <Play className="w-4 h-4" />{' '}
                        {durationMode === 'untimed'
                          ? uiText("Süresiz Alıştırmayı Başlat", "Start untimed practice")
                          : durationMode === '60'
                            ? uiText("60 Saniye Başlat", "Start 60 seconds")
                            : uiText("30 Saniye Başlat", "Start 30 seconds")}
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {running && untimed && (
            <button
              type="button"
              onClick={finishRound}
              className="w-[var(--stage-board)] inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin"
            >
              <Square className="w-3.5 h-3.5" /> {uiText("Alıştırmayı Bitir", "Finish practice")}
            </button>
          )}
        </div>

        {/* Sağ kolon: Ayarlar & Rekorlar */}
        <div className="coordinate-panel space-y-3">
          {/* Canlı skor */}
          <div className="score-strip grid grid-cols-3 gap-2 max-sm:[&>div]:px-1">
            <div className="bg-yuzey border border-cizgi rounded-xl p-3 text-center">
              <div className="text-[10px] text-metin-soluk">{uiText("Skor", "Score")}</div>
              <div className="font-mono text-2xl font-bold text-ana mt-0.5">{hits}</div>
            </div>
            <div className="bg-yuzey border border-cizgi rounded-xl p-3 text-center">
              <div className="text-[10px] text-metin-soluk">{uiText("Doğruluk", "Accuracy")}</div>
              <div className="font-mono text-2xl font-bold text-metin mt-0.5">{totalClicks ? percent(accuracy) : '—'}</div>
            </div>
            <div className="bg-yuzey border border-cizgi rounded-xl p-3 text-center">
              <div className="text-[10px] text-metin-soluk">{uiText("Rekorun", "Personal best")}</div>
              <div className="font-mono text-2xl font-bold text-ana mt-0.5">{best[mode]}</div>
            </div>
          </div>

          {/* Bakış açısı & Alıştırma seçenekleri */}
          <div className="bg-yuzey border border-cizgi rounded-xl p-4 space-y-3 text-xs">
            <div className="font-semibold text-metin">{uiText("Tahta Yönü", "Board orientation")}</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'white', label: uiText("Beyaz", "White") },
                  { id: 'random', label: uiText("Rastgele", "Random") },
                  { id: 'black', label: uiText("Siyah", "Black") },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  aria-pressed={mode === opt.id}
                  disabled={running}
                  onClick={() => {
                    setMode(opt.id);
                    if (opt.id !== 'random') setOrientation(opt.id);
                  }}
                  className={`py-2 rounded-lg border font-medium disabled:opacity-50 transition-colors ${
                    mode === opt.id
                      ? 'bg-safran/15 border-safran text-ana'
                      : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-cizgi space-y-1.5">
              <div className="font-semibold text-metin">{uiText("Süre Modu", "Timer preset")}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: '30', label: uiText('30 sn', '30s') },
                    { id: '60', label: uiText('60 sn', '60s') },
                    { id: 'untimed', label: uiText('Süresiz', 'Untimed') },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={durationMode === opt.id}
                    disabled={running}
                    onClick={() => setDurationMode(opt.id)}
                    className={`py-2 rounded-lg border font-medium disabled:opacity-50 transition-colors ${
                      durationMode === opt.id
                        ? 'bg-ana/15 border-ana text-ana'
                        : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-cizgi gap-3">
              <div>
                <div className="font-medium text-metin">{uiText("Kenar Koordinatlarını Göster", "Show coordinates")}</div>
                <div className="text-[11px] text-metin-soluk">
                  {uiText("Başlangıç seviyesinde pratik için açılabilir", "Keep the labels on while learning the squares.")}
                </div>
              </div>
              <button
                type="button"
                aria-label={uiText('Kenar koordinatlarını göster', 'Show coordinates')}
                role="switch"
                aria-checked={showHelperCoords}
                onClick={() => setShowHelperCoords((v) => !v)}
                className={`w-10 h-5 shrink-0 rounded-full p-0.5 transition-colors ${
                  showHelperCoords ? 'bg-ana' : 'bg-cizgi'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-zemin transition-transform ${
                    showHelperCoords ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-cizgi gap-3">
              <div>
                <div className="font-medium text-metin">{uiText("Taşları Tahtada Göster", "Show starting pieces")}</div>
                <div className="text-[11px] text-metin-soluk">
                  {uiText("Gerçek oyun görünümünde kare bulma pratiği", "Train square vision with starting pieces on the board.")}
                </div>
              </div>
              <button
                type="button"
                aria-label={uiText('Taşları tahtada göster', 'Show starting pieces')}
                role="switch"
                aria-checked={showPieces}
                onClick={() => setShowPieces((v) => !v)}
                className={`w-10 h-5 shrink-0 rounded-full p-0.5 transition-colors ${
                  showPieces ? 'bg-ana' : 'bg-cizgi'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-zemin transition-transform ${
                    showPieces ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-cizgi gap-3">
              <div>
                <div className="font-medium text-metin">{uiText("Zayıf Kareleri Çalış", "Drill weak squares")}</div>
                <div className="text-[11px] text-metin-soluk">
                  {weakSquares.length > 0
                    ? uiText(
                        `Hata yaptığın ${weakSquares.length} kareye öncelik verir`,
                        `Prioritizes your ${weakSquares.length} lowest-accuracy squares`
                      )
                    : uiText(
                        'Önce birkaç tur oyna; zayıf karelerin burada birikir',
                        'Play a few rounds first to identify weak squares'
                      )}
                </div>
              </div>
              <button
                type="button"
                disabled={running || weakSquares.length === 0}
                aria-label={uiText('Zayıf kareleri çalış', 'Drill weak squares')}
                role="switch"
                aria-checked={drillWeakOnly}
                onClick={() => setDrillWeakOnly((v) => !v)}
                className={`w-10 h-5 shrink-0 rounded-full p-0.5 transition-colors disabled:opacity-50 ${
                  drillWeakOnly ? 'bg-safran' : 'bg-cizgi'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-zemin transition-transform ${
                    drillWeakOnly ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* 8x8 Zayıflık Isı Haritası */}
          {heatmapTrackedCount > 0 && (
            <details className="bg-yuzey border border-cizgi rounded-xl p-4 text-xs">
              <summary className="cursor-pointer font-semibold text-metin flex items-center justify-between gap-2">
                <span>
                  {uiText('8×8 Kare Doğruluk Haritası', '8×8 Square Accuracy Heatmap')} ({heatmapTrackedCount}/64)
                </span>
              </summary>
              <div className="pt-3 space-y-2">
                <div className="grid grid-cols-8 gap-0.5 max-w-[240px] mx-auto">
                  {RANKS.map((rank) =>
                    FILES.map((file) => {
                      const sq = `${file}${rank}`;
                      const cell = heatmap[sq];
                      const total = cell ? cell.hits + cell.misses : 0;
                      const pct = total > 0 ? Math.round((cell.hits / total) * 100) : null;
                      const tone =
                        pct === null
                          ? 'bg-zemin text-metin-soluk/40'
                          : pct >= 85
                            ? 'bg-ana/30 text-ana'
                            : pct >= 60
                              ? 'bg-safran/30 text-safran'
                              : 'bg-tehlike/35 text-tehlike';
                      return (
                        <div
                          key={sq}
                          title={
                            pct !== null
                              ? `${sq}: ${pct}% (${cell.hits}/${total})`
                              : `${sq}: —`
                          }
                          className={`aspect-square rounded-[3px] flex items-center justify-center text-[9px] font-mono font-bold ${tone}`}
                        >
                          {sq}
                        </div>
                      );
                    })
                  )}
                </div>
                <div className="flex items-center justify-between text-[10px] text-metin-soluk">
                  <span>{uiText('Yeşil ≥85% · Sarı 60–84% · Kırmızı <60%', 'Green ≥85% · Amber 60–84% · Red <60%')}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setHeatmap({});
                      setDrillWeakOnly(false);
                      saveSquareHeatmap({});
                    }}
                    className="text-tehlike hover:underline font-semibold"
                  >
                    {uiText('Sıfırla', 'Reset')}
                  </button>
                </div>
              </div>
            </details>
          )}

          {/* Kişisel rekorlar */}
          <div className="bg-yuzey border border-cizgi rounded-xl p-4 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-metin">
              <Trophy className="w-4 h-4 text-ana" /> {uiText("Kişisel Rekorların (30 sn)", "Personal bests (30 seconds)")}
            </div>
            <div className="record-bars pt-1">
              {([
                ['white', uiText('Beyaz', 'White')],
                ['black', uiText('Siyah', 'Black')],
                ['random', uiText('Rastgele', 'Random')],
              ] as const).map(([id, label]) => (
                <div key={id}>
                  <span>{label}</span>
                  <progress max={Math.max(1, best.white, best.black, best.random)} value={best[id]} aria-label={label}/>
                  <strong className="font-mono">{best[id]}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>}
    </div>
  );
}

