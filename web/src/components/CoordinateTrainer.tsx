import { uiText, percent } from '../i18n/language.ts';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Crosshair,
  Play,
  RotateCcw,
  Settings,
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

function randomSquare(exclude?: string): string {
  for (let i = 0; i < 10; i++) {
    const f = FILES[Math.floor(Math.random() * 8)];
    const r = RANKS[Math.floor(Math.random() * 8)];
    const sq = `${f}${r}`;
    if (sq !== exclude) return sq;
  }
  return 'e4';
}

function RoundClock({ running, endAt, orientation, target, nextTarget, onFinish }: {
  running: boolean;
  endAt: number;
  orientation: 'white' | 'black';
  target: string;
  nextTarget: string;
  onFinish: () => void;
}) {
  const [timeLeftMs, setTimeLeftMs] = useState(ROUND_SECONDS * 1000);
  useEffect(() => {
    if (!running) return;
    setTimeLeftMs(ROUND_SECONDS * 1000);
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
  }, [running, endAt, onFinish]);

  const pctLeft = Math.max(0, Math.min(100, (timeLeftMs / (ROUND_SECONDS * 1000)) * 100));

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
        <span
          className={`inline-flex items-center gap-1 font-mono font-bold tabular shrink-0 ${
            running && timeLeftMs < 6000 ? 'text-tehlike' : 'text-ana'
          }`}
        >
          <Timer className="w-3.5 h-3.5" /> {(timeLeftMs / 1000).toFixed(1)}s
        </span>
      </div>
      <div className="w-full h-1.5 rounded-full bg-yuzey overflow-hidden border border-cizgi">
        <div
          className={`h-full origin-left transition-transform duration-75 ${
            timeLeftMs < 6000 ? 'bg-tehlike' : 'bg-ana'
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

  const hitsRef = useRef(0);
  const deadline = useRef(0);
  const flashTimer = useRef<number>();
  useEffect(() => () => window.clearTimeout(flashTimer.current), []);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const helperUsedRef = useRef(false);
  if (running && showHelperCoords) helperUsedRef.current = true;

  const pickOrientation = useCallback((m: keyof CoordinateBest): 'white' | 'black' => {
    if (m === 'random') return Math.random() < 0.5 ? 'white' : 'black';
    return m;
  }, []);

  const startRound = useCallback(() => {
    const ori = pickOrientation(mode);
    setOrientation(ori);
    const first = randomSquare();
    const second = randomSquare(first);
    setTarget(first);
    setNextTarget(second);
    setHits(0);
    hitsRef.current = 0;
    setMisses(0);
    setFlash(null);
    setIsNewRecord(false);
    setAssistedRun(showHelperCoords);
    helperUsedRef.current = showHelperCoords;
    setFinished(false);
    deadline.current = performance.now() + ROUND_SECONDS * 1000;
    setRunning(true);
    soundEngine.play('gameStart');
  }, [mode, pickOrientation, showHelperCoords]);

  const finishRound = useCallback(() => {
    setRunning(false);
    setFinished(true);
    if (helperUsedRef.current) {
      setAssistedRun(true);
      setIsNewRecord(false);
      soundEngine.play('gameEnd');
      return;
    }
    const res = recordCoordScore(modeRef.current, hitsRef.current);
    setBest(res.best);
    setIsNewRecord(res.isNewRecord);
    soundEngine.play(res.isNewRecord ? 'victory' : 'gameEnd');
  }, []);

  const handleSquareClick = (sq: string) => {
    if (!running || performance.now() >= deadline.current) return;
    if (sq === target) {
      hitsRef.current += 1;
      setHits(hitsRef.current);
      setFlash({ sq, ok: true });
      soundEngine.play('correct');
      setTarget(nextTarget);
      setNextTarget(randomSquare(nextTarget));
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
  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      <header className="flex items-center justify-between px-3 py-2 border-b border-cizgi bg-yuzey">
        <div className="flex items-center gap-2">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
            aria-label={uiText("Lobiye dön", "Back to lobby")}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <Crosshair className="w-4 h-4 text-ana" />
          <span className="text-sm font-bold">{uiText("Koordinat Antrenörü", "Coordinate trainer")}</span>
        </div>

        <button
          onClick={onOpenSettings}
          className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin transition-colors"
          title={uiText("Ayarlar", "Settings")}
        >
          <Settings className="w-4 h-4" />
        </button>
      </header>

      <main className="coordinate-lab flex-1 w-full max-w-5xl mx-auto p-2.5 sm:p-3 grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start">
        {/* Sol kolon: Etkileşimli Koordinat Tahtası */}
        <div className="board-stage board-stage-compact mx-auto w-fit flex flex-col items-center gap-2">
          {/* Süre ve hedef çubuğu */}
          <RoundClock running={running} endAt={deadline.current} orientation={orientation}
            target={target} nextTarget={nextTarget} onFinish={finishRound} />

          {/* 8x8 Tahta */}
          <div className="relative aspect-square w-[var(--stage-board)] rounded-[10px] overflow-hidden select-none board-shell">
            <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
              {displayRanks.map((rank, rIdx) =>
                displayFiles.map((file, fIdx) => {
                  const sq = `${file}${rank}`;
                  const isLight = (rIdx + fIdx) % 2 === 0;
                  const isFlashed = flash?.sq === sq;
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
                      {isFlashed && (
                        <span
                          className={`absolute inset-0 ${
                            flash.ok ? 'bg-ana/15' : 'bg-tehlike/70'
                          }`}
                        />
                      )}
                      {showHelperCoords && fIdx === 0 && (
                        <span
                          className={`absolute top-0.5 left-1 text-[10px] font-bold pointer-events-none ${
                            isLight ? 'text-slate-900/60' : 'text-white/70'
                          }`}
                        >
                          {rank}
                        </span>
                      )}
                      {showHelperCoords && rIdx === 7 && (
                        <span
                          className={`absolute bottom-0.5 right-1 text-[10px] font-bold pointer-events-none ${
                            isLight ? 'text-slate-900/60' : 'text-white/70'
                          }`}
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
                <span className="font-mono text-6xl sm:text-7xl font-extrabold tracking-tight text-white/80 drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
                  {target}
                </span>
              </div>
            )}

            {/* Başlangıç / Bitiş katmanı */}
            {!running && (
              <div className="absolute inset-0 bg-zemin/70 backdrop-blur-[2px] flex items-center justify-center p-4">
                <div className="w-full max-w-xs bg-yuzey border border-cizgi rounded-2xl p-5 text-center space-y-3 shadow-2xl">
                  {finished ? (
                    <>
                      <div className="text-xs uppercase tracking-wider text-metin-soluk">
                        {uiText("Süre Doldu", "Time’s up")}
                      </div>
                      <div className="font-mono text-4xl font-extrabold text-ana">
                        {hits} <span className="text-base font-normal text-metin-soluk">{uiText("kare", "squares")}</span>
                      </div>
                      {isNewRecord && !assistedRun && (
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-ana/20 text-ana text-xs font-semibold">
                          <Trophy className="w-3.5 h-3.5" /> {uiText("Yeni Kişisel Rekor!", "New personal best!")}
                        </div>
                      )}
                      {assistedRun && (
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-yuzey-2 border border-cizgi text-metin-soluk text-[11px] font-medium">
                          {uiText("Alıştırma (yardımcı koordinatlar açık — rekor kaydedilmedi)", "Practice (helper labels on — best unchanged)")}
                        </div>
                      )}
                      <div className="text-xs text-metin-soluk">
                        {uiText("Doğruluk:", "Accuracy")} <strong className="text-metin">{percent(accuracy)}</strong> ({misses}{' '}
                        {uiText("hata)", "errors)")}
                      </div>
                      <button
                        onClick={startRound}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu font-semibold text-sm"
                      >
                        <RotateCcw className="w-4 h-4" /> {uiText("Tekrar Dene", "Try again")}
                      </button>
                    </>
                  ) : (
                    <>
                      <Crosshair className="w-8 h-8 text-ana mx-auto" />
                      <h2 className="text-base font-bold text-metin">{uiText("Tahta Görüşü Testi", "Board vision test")}</h2>
                      <p className="text-xs text-metin-soluk leading-relaxed">
                        {uiText("30 saniye içinde ekranda beliren kareleri olabildiğince hızlı bul. Notasyonu refleks haline getir!", "Find as many squares as you can in 30 seconds. Aim for accuracy first, then speed.")}
                      </p>
                      <button
                        onClick={startRound}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-safran hover:opacity-95 text-safran-ustu font-semibold text-sm"
                      >
                        <Play className="w-4 h-4" /> {uiText("30 Saniye Başlat", "Start 30 seconds")}
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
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

          {/* Bakış açısı seçimi */}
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

            <div className="flex items-center justify-between pt-2 border-t border-cizgi">
              <div>
                <div className="font-medium text-metin">{uiText("Kenar Koordinatlarını Göster", "Show coordinates")}</div>
                <div className="text-[11px] text-metin-soluk">
                  {uiText("Başlangıç seviyesinde pratik için açılabilir", "Keep the labels on while learning the squares.")}
                </div>
              </div>
              <button
                aria-label={uiText('Kenar koordinatlarını göster', 'Show coordinates')}
                role="switch" aria-checked={showHelperCoords}
                onClick={() => setShowHelperCoords((v) => !v)}
                className={`w-10 h-5 rounded-full p-0.5 transition-colors ${
                  showHelperCoords ? 'bg-ana' : 'bg-cizgi'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    showHelperCoords ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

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
      </main>
    </div>
  );
}
