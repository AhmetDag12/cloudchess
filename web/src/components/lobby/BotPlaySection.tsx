import { StudyArt } from '../StudyArt';
import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { CheckCircle2, Clock, GraduationCap, Swords } from 'lucide-react';
import type { Color, ColorPreference, TimeControl } from '../../../../shared/protocol';
import {
  buildOddsFen,
  getOddsPresetLabel,
  ODDS_PRESETS,
  type OddsPresetId,
} from '../../../../shared/odds';
import {
  ensureMaiaLoaded,
  getBotProfile,
  isMaiaLoaded,
  MAIA_BOTS,
  type BotPersonalityId,
} from '../../engine/maia';
import type { EndgameLesson } from '../../data/endgameLessons';
import { useI18n } from '../../i18n';
import { percent } from '../../i18n/language.ts';
import { getAllRepertoire, type RepertoireEntry } from '../../storage/idb';
import { BLINDFOLD_MODES, type BlindfoldMode } from '../../storage/settings';
import type { BotConfig } from '../BotGameView';
import { StudioMenuIcon } from '../MenuIcons';
import { TitleBadge } from '../TitleBadge';

export type BotStartOptions = BotConfig;

interface BotPlaySectionProps {
  onStartBot: (opts: BotStartOptions) => void;
}

const BOT_PREFS_KEY = 'cloudchess_bot_prefs_v1';

type BotClockPresetId = 'unlimited' | '1+0' | '3+2' | '5+3' | '10+5' | '15+10';
type StartPositionKind = 'standard' | 'opening' | 'repertoire' | 'endgame' | 'fen';

const BOT_CLOCK_PRESETS: Array<{
  id: BotClockPresetId;
  labelTr: string;
  labelEn: string;
  tc?: TimeControl;
}> = [
  { id: 'unlimited', labelTr: 'Süresiz', labelEn: 'Unlimited' },
  { id: '1+0', labelTr: '1 + 0', labelEn: '1 + 0', tc: { initialMs: 60_000, incrementMs: 0 } },
  { id: '3+2', labelTr: '3 + 2', labelEn: '3 + 2', tc: { initialMs: 180_000, incrementMs: 2_000 } },
  { id: '5+3', labelTr: '5 + 3', labelEn: '5 + 3', tc: { initialMs: 300_000, incrementMs: 3_000 } },
  { id: '10+5', labelTr: '10 + 5', labelEn: '10 + 5', tc: { initialMs: 600_000, incrementMs: 5_000 } },
  { id: '15+10', labelTr: '15 + 10', labelEn: '15 + 10', tc: { initialMs: 900_000, incrementMs: 10_000 } },
];

interface CuratedOpeningPreset {
  id: string;
  eco: string;
  nameTr: string;
  nameEn: string;
  moves: string[];
}

const CURATED_OPENINGS: CuratedOpeningPreset[] = [
  { id: 'italian', eco: 'C50', nameTr: 'İtalyan Açılışı', nameEn: 'Italian Game', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'] },
  { id: 'ruy_lopez', eco: 'C65', nameTr: 'İspanyol (Ruy Lopez)', nameEn: 'Ruy Lopez', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6'] },
  { id: 'scotch', eco: 'C45', nameTr: 'İskoç Açılışı', nameEn: 'Scotch Game', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4'] },
  { id: 'vienna', eco: 'C25', nameTr: 'Viyana Açılışı', nameEn: 'Vienna Game', moves: ['e4', 'e5', 'Nc3', 'Nf6'] },
  { id: 'petrov', eco: 'C42', nameTr: 'Petrov Savunması', nameEn: 'Petrov Defense', moves: ['e4', 'e5', 'Nf3', 'Nf6'] },
  { id: 'sicilian_najdorf', eco: 'B90', nameTr: 'Sicilya Najdorf', nameEn: 'Sicilian Najdorf', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'] },
  { id: 'sicilian_dragon', eco: 'B70', nameTr: 'Sicilya Ejder', nameEn: 'Sicilian Dragon', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6'] },
  { id: 'sicilian_rossolimo', eco: 'B30', nameTr: 'Sicilya Rossolimo', nameEn: 'Sicilian Rossolimo', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5'] },
  { id: 'sicilian_alapin', eco: 'B22', nameTr: 'Sicilya Alapin', nameEn: 'Sicilian Alapin', moves: ['e4', 'c5', 'c3'] },
  { id: 'french', eco: 'C00', nameTr: 'Fransız Savunması', nameEn: 'French Defense', moves: ['e4', 'e6', 'd4', 'd5'] },
  { id: 'caro_kann', eco: 'B12', nameTr: 'Caro-Kann Savunması', nameEn: 'Caro-Kann Defense', moves: ['e4', 'c6', 'd4', 'd5'] },
  { id: 'scandinavian', eco: 'B01', nameTr: 'İskandinav Savunması', nameEn: 'Scandinavian Defense', moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3'] },
  { id: 'pirc', eco: 'B07', nameTr: 'Pirc Savunması', nameEn: 'Pirc Defense', moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6'] },
  { id: 'qgd', eco: 'D30', nameTr: 'Vezir Gambiti Reddedilen', nameEn: "Queen's Gambit Declined", moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6'] },
  { id: 'qga', eco: 'D20', nameTr: 'Vezir Gambiti Kabul', nameEn: "Queen's Gambit Accepted", moves: ['d4', 'd5', 'c4', 'dxc4'] },
  { id: 'slav', eco: 'D10', nameTr: 'Slav Savunması', nameEn: 'Slav Defense', moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6'] },
  { id: 'london', eco: 'D02', nameTr: 'Londra Sistemi', nameEn: 'London System', moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3'] },
  { id: 'catalan', eco: 'E04', nameTr: 'Katalan Açılışı', nameEn: 'Catalan Opening', moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2'] },
  { id: 'nimzo', eco: 'E20', nameTr: 'Nimzo-Hint Savunması', nameEn: 'Nimzo-Indian Defense', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4'] },
  { id: 'kid', eco: 'E61', nameTr: 'Şah Hint Savunması', nameEn: "King's Indian Defense", moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6'] },
  { id: 'grunfeld', eco: 'D85', nameTr: 'Grünfeld Savunması', nameEn: 'Grünfeld Defense', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5'] },
  { id: 'dutch', eco: 'A80', nameTr: 'Hollanda Savunması', nameEn: 'Dutch Defense', moves: ['d4', 'f5', 'c4', 'Nf6'] },
  { id: 'english', eco: 'A20', nameTr: 'İngiliz Açılışı', nameEn: 'English Opening', moves: ['c4', 'e5', 'Nc3', 'Nf6'] },
  { id: 'reti', eco: 'A09', nameTr: 'Réti Açılışı', nameEn: 'Réti Opening', moves: ['Nf3', 'd5', 'c4'] },
];

function movesToFen(moves: string[]): string {
  const c = new Chess();
  for (const san of moves) {
    c.move(san);
  }
  return c.fen();
}

function loadSavedBotPrefs(): { botId: BotPersonalityId; colorPref: ColorPreference } {
  try {
    const raw = localStorage.getItem(BOT_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { botId?: string; colorPref?: string };
      const validBot = MAIA_BOTS.some((b) => b.id === parsed.botId)
        ? (parsed.botId as BotPersonalityId)
        : 'mert';
      const validColor =
        parsed.colorPref === 'w' || parsed.colorPref === 'b' || parsed.colorPref === 'random'
          ? parsed.colorPref
          : 'w';
      return { botId: validBot, colorPref: validColor };
    }
  } catch {
    // ignore storage errors
  }
  return { botId: 'mert', colorPref: 'w' };
}

export function BotPlaySection({ onStartBot }: BotPlaySectionProps) {
  const { t, lang } = useI18n();
  const en = lang === 'en';
  const [maiaPreload, setMaiaPreload] = useState<'idle' | 'loading' | 'ready' | 'failed'>(
    () => (isMaiaLoaded() ? 'ready' : 'idle')
  );
  const [preloadPct, setPreloadPct] = useState<number | null>(null);
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const savedPrefs = useMemo(loadSavedBotPrefs, []);
  const [botId, setBotId] = useState<BotPersonalityId>(savedPrefs.botId);
  const selectedBot = getBotProfile(botId);
  const [engineKind, setEngineKind] = useState<'maia_preset' | 'maia_custom' | 'stockfish'>('maia_preset');
  const [customElo, setCustomElo] = useState<number>(1500);
  const [stockfishLevel, setStockfishLevel] = useState<number>(4);
  const [playMode, setPlayMode] = useState<'match' | 'coach'>('match');
  const [humanPacing, setHumanPacing] = useState<boolean>(false);
  const [repertoireGuided, setRepertoireGuided] = useState<boolean>(false);

  const [botColorPref, setBotColorPref] = useState<ColorPreference>(savedPrefs.colorPref);
  const [botOddsPreset, setBotOddsPreset] = useState<OddsPresetId>('none');
  const [botOddsSide, setBotOddsSide] = useState<'bot' | 'player'>('bot');
  const [botBlindfold, setBotBlindfold] = useState<BlindfoldMode>('off');
  const [clockPresetId, setClockPresetId] = useState<BotClockPresetId>('unlimited');

  const [startKind, setStartKind] = useState<StartPositionKind>('standard');
  const [openingPresetId, setOpeningPresetId] = useState<string>(CURATED_OPENINGS[0].id);
  const [endgameLessons, setEndgameLessons] = useState<EndgameLesson[]>([]);
  const [endgameLessonId, setEndgameLessonId] = useState<string>('');
  const [repertoireEntries, setRepertoireEntries] = useState<RepertoireEntry[]>([]);
  const [repertoireId, setRepertoireId] = useState<string>('');
  const [customFen, setCustomFen] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(BOT_PREFS_KEY, JSON.stringify({ botId, colorPref: botColorPref }));
    } catch {
      // ignore storage errors
    }
  }, [botId, botColorPref]);

  useEffect(() => {
    if (startKind !== 'endgame' || endgameLessons.length > 0) return;
    let active = true;
    import('../../data/endgameLessons')
      .then((mod) => {
        if (!active) return;
        setEndgameLessons(mod.ENDGAME_LESSONS);
        if (mod.ENDGAME_LESSONS.length > 0 && !endgameLessonId) {
          setEndgameLessonId(mod.ENDGAME_LESSONS[0].id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [startKind, endgameLessons.length, endgameLessonId]);

  useEffect(() => {
    if (startKind !== 'repertoire') return;
    let active = true;
    getAllRepertoire()
      .then((list) => {
        if (!active) return;
        const usable = list.filter((e) => !e.suspended);
        setRepertoireEntries(usable);
        if (usable.length > 0 && !repertoireId) {
          setRepertoireId(usable[0].id);
        }
      })
      .catch(() => {
        if (active) setRepertoireEntries([]);
      });
    return () => {
      active = false;
    };
  }, [startKind, repertoireId]);

  const fenValidation = useMemo(() => {
    if (startKind !== 'fen') return { valid: true, error: null as string | null };
    const trimmed = customFen.trim();
    if (!trimmed) return { valid: true, error: null as string | null };
    try {
      const probe = new Chess(trimmed);
      if (probe.isGameOver()) {
        return {
          valid: false,
          error: en ? 'The game is already over in this FEN.' : 'Bu FEN konumunda oyun zaten sona ermiş.',
        };
      }
      return { valid: true, error: null as string | null };
    } catch {
      return {
        valid: false,
        error: en ? 'Invalid FEN position.' : 'Geçersiz FEN konumu.',
      };
    }
  }, [customFen, startKind, en]);

  const activeClockPreset = BOT_CLOCK_PRESETS.find((c) => c.id === clockPresetId) ?? BOT_CLOCK_PRESETS[0];

  const ctaLabel =
    engineKind === 'stockfish'
      ? en
        ? `Play against Stockfish Lv.${stockfishLevel}`
        : `Stockfish Sv.${stockfishLevel} ile oyna`
      : engineKind === 'maia_custom'
        ? en
          ? `Play against Maia (${customElo})`
          : `Maia (${customElo}) ile oyna`
        : en
          ? `Play against ${selectedBot.name}`
          : `${selectedBot.name} ile oyna`;

  return (
    <section className="bot-choice kart p-3 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-base font-extrabold text-metin sm:text-xl">
          {en ? 'Choose your opponent' : 'Rakibini seç'}
        </h1>
        <div className="inline-flex rounded-xl border border-cizgi bg-zemin p-0.5 text-[11px] font-semibold">
          {(
            [
              ['maia_preset', en ? 'Maia Bots' : 'Maia Botlar'],
              ['maia_custom', en ? 'Custom Elo' : 'Özel Elo'],
              ['stockfish', 'Stockfish'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={engineKind === k}
              onClick={() => setEngineKind(k)}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                engineKind === k
                  ? 'bg-ana text-ana-ustu'
                  : 'text-metin-soluk hover:text-metin'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {engineKind === 'maia_preset' && (
        <>
          <div className="bot-profile flex items-center gap-3 sm:gap-6 rounded-2xl border border-cizgi bg-zemin overflow-hidden">
            <img
              src={selectedBot.portraitImg}
              alt={selectedBot.name}
              width={384}
              height={384}
              className="w-[38%] max-w-52 aspect-square object-contain object-center shrink-0 rounded-xl"
              fetchPriority="high"
            />
            <div aria-live="polite" aria-atomic="true" className="min-w-0 py-3 pr-2 space-y-1 sm:space-y-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <TitleBadge title={selectedBot.title} size="xs" />
                <h2 className="text-xl font-extrabold text-metin sm:text-3xl">{selectedBot.name}</h2>
                <span className="font-mono text-[11px] sm:text-sm font-bold text-safran">{selectedBot.elo} ELO</span>
              </div>
              <p className="font-bold text-ana text-xs sm:text-base">{en ? selectedBot.styleEn : selectedBot.styleLabel}</p>
              <p className="text-[11px] sm:text-sm text-metin-soluk leading-snug">{en ? selectedBot.bioEn : selectedBot.shortBio}</p>
            </div>
          </div>
          <div className="opponent-picker">
            <div role="group" aria-label={t('lobby.tabBot')} className="grid grid-cols-4 md:grid-cols-8 gap-1.5 sm:gap-2">
              {MAIA_BOTS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={botId === b.id}
                  onClick={() => setBotId(b.id)}
                  className={`relative p-1.5 rounded-xl border text-center transition-colors flex flex-col items-center gap-1 touch-manipulation ${
                    botId === b.id
                      ? 'bg-ana/10 border-ana ring-1 ring-ana text-metin'
                      : 'bg-zemin border-cizgi text-metin hover:border-ana/60'
                  }`}
                >
                  <img
                    src={b.avatarImg}
                    alt=""
                    width={72}
                    height={72}
                    className="w-full max-w-[72px] aspect-square object-contain object-center rounded-lg"
                  />
                  <span className="text-xs font-bold">{b.name}</span>
                  <span className="font-mono text-[10px] text-metin-soluk">{b.elo}</span>
                  {botId === b.id && <CheckCircle2 className="absolute right-0.5 top-0.5 w-4 h-4 text-ana bg-zemin rounded-full" />}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {engineKind === 'maia_custom' && (
        <div className="rounded-2xl border border-cizgi bg-zemin p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-metin">
                {en ? 'Maia-3 Custom Strength' : 'Maia-3 Özel Seviye'}
              </h2>
              <p className="text-xs text-metin-soluk">
                {en
                  ? 'Calibrate Maia neural network continuously between 600 and 2600 Elo.'
                  : 'Maia sinir ağını 600 ile 2600 Elo arasında kesintisiz ayarla.'}
              </p>
            </div>
            <span className="font-mono text-xl font-extrabold text-ana">{customElo}</span>
          </div>
          <input
            type="range"
            min={600}
            max={2600}
            step={50}
            value={customElo}
            onChange={(e) => setCustomElo(Number(e.target.value))}
            aria-label={en ? 'Maia target Elo' : 'Maia hedef Elo'}
            className="w-full accent-[var(--ana)]"
          />
          <div className="flex justify-between text-[10px] font-mono text-metin-soluk">
            <span>600</span>
            <span>1100</span>
            <span>1600</span>
            <span>2100</span>
            <span>2600</span>
          </div>
        </div>
      )}

      {engineKind === 'stockfish' && (
        <div className="rounded-2xl border border-cizgi bg-zemin p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-metin">
                {en ? 'Stockfish Engine (Levels 1–8)' : 'Stockfish Motoru (Seviye 1–8)'}
              </h2>
              <p className="text-xs text-metin-soluk">
                {en
                  ? 'Classic tactical precision from beginner (~800) to grandmaster (~2800).'
                  : 'Başlangıçtan (~800) büyükusta (~2800) düzeyine klasik taktik kesinlik.'}
              </p>
            </div>
            <span className="font-mono text-lg font-extrabold text-safran">
              {en ? `Lv.${stockfishLevel}` : `Sv.${stockfishLevel}`}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={8}
            step={1}
            value={stockfishLevel}
            onChange={(e) => setStockfishLevel(Number(e.target.value))}
            aria-label={en ? 'Stockfish level' : 'Stockfish seviyesi'}
            className="w-full accent-[var(--safran)]"
          />
          <div className="flex justify-between text-[10px] font-mono text-metin-soluk">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((lvl) => (
              <span key={lvl}>{lvl}</span>
            ))}
          </div>
        </div>
      )}

      {/* Mod seçimi: Normal Maç vs Koçlu Antrenman */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-pressed={playMode === 'match'}
          onClick={() => setPlayMode('match')}
          className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
            playMode === 'match'
              ? 'bg-safran/15 border-safran text-safran'
              : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
          }`}
        >
          <Swords className="w-4 h-4 shrink-0" />
          <span>{en ? 'Normal match' : 'Normal maç'}</span>
        </button>
        <button
          type="button"
          aria-pressed={playMode === 'coach'}
          onClick={() => setPlayMode('coach')}
          className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
            playMode === 'coach'
              ? 'bg-ana/15 border-ana text-ana'
              : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
          }`}
        >
          <GraduationCap className="w-4 h-4 shrink-0" />
          <span>{en ? 'Coached training' : 'Koçlu antrenman'}</span>
        </button>
      </div>

      <div className="bot-setup space-y-3">
        <details className="rounded-xl border border-cizgi bg-zemin">
          <summary className="cursor-pointer p-3 text-xs font-semibold text-metin">
            {en
              ? 'Clock, starting position, handicap & blindfold'
              : 'Saat, başlangıç konumu, handikap ve körleme'}
            {clockPresetId !== 'unlimited' && <span className="text-ana"> · {activeClockPreset.labelEn}</span>}
            {startKind !== 'standard' && (
              <span className="text-safran">
                {' '}·{' '}
                {startKind === 'opening'
                  ? en ? 'Opening' : 'Açılış'
                  : startKind === 'repertoire'
                    ? en ? 'Repertoire' : 'Repertuvar'
                    : startKind === 'endgame'
                      ? en ? 'Endgame' : 'Oyunsonu'
                      : 'FEN'}
              </span>
            )}
            {botOddsPreset !== 'none' && startKind === 'standard' && (
              <span className="text-safran"> · {getOddsPresetLabel(botOddsPreset, lang)}</span>
            )}
            {botBlindfold !== 'off' && <span className="text-safran"> · {t('blindfold.label')}</span>}
          </summary>

          <div className="space-y-3 p-3 border-t border-cizgi text-xs">
            {/* İsteğe bağlı saat */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-metin inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-ana" />
                {en ? 'Time control' : 'Süre kontrolü'}
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5" role="group" aria-label={en ? 'Bot clock' : 'Bot saati'}>
                {BOT_CLOCK_PRESETS.map((cp) => (
                  <button
                    key={cp.id}
                    type="button"
                    aria-pressed={clockPresetId === cp.id}
                    onClick={() => setClockPresetId(cp.id)}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold font-mono transition-colors ${
                      clockPresetId === cp.id
                        ? 'bg-ana/15 border-ana text-ana'
                        : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                    }`}
                  >
                    {en ? cp.labelEn : cp.labelTr}
                  </button>
                ))}
              </div>
            </div>

            {/* Başlangıç pozisyonu seçicisi */}
            <div className="space-y-2 pt-2 border-t border-cizgi">
              <span className="text-[11px] font-semibold text-metin block">
                {en ? 'Starting position' : 'Başlangıç konumu'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['standard', en ? 'Standard' : 'Standart'],
                    ['opening', en ? 'Choose opening' : 'Açılış seç'],
                    ['repertoire', en ? 'From my repertoire' : 'Repertuvarımdan'],
                    ['endgame', en ? 'Endgame practice' : 'Oyunsonu'],
                    ['fen', en ? 'Custom FEN' : 'Özel FEN'],
                  ] as const
                ).map(([kind, label]) => (
                  <button
                    key={kind}
                    type="button"
                    aria-pressed={startKind === kind}
                    onClick={() => {
                      setStartKind(kind);
                      if (kind !== 'standard') setBotOddsPreset('none');
                      if (kind === 'repertoire') setRepertoireGuided(true);
                    }}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                      startKind === kind
                        ? 'bg-ana/15 border-ana text-ana font-semibold'
                        : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {startKind === 'opening' && (
                <select
                  value={openingPresetId}
                  onChange={(e) => setOpeningPresetId(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-yuzey border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
                >
                  {CURATED_OPENINGS.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.eco} — {en ? op.nameEn : op.nameTr} ({op.moves.join(' ')})
                    </option>
                  ))}
                </select>
              )}

              {startKind === 'repertoire' && (
                repertoireEntries.length > 0 ? (
                  <select
                    value={repertoireId}
                    onChange={(e) => setRepertoireId(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-yuzey border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
                  >
                    {repertoireEntries.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        [{entry.color === 'w' ? (en ? 'W' : 'B') : (en ? 'B' : 'S')}] {entry.openingName || entry.folder || entry.san} — {entry.san}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-[11px] text-metin-soluk">
                    {en
                      ? 'No repertoire positions saved yet. Add lines in Openings Studio first.'
                      : 'Henüz kayıtlı repertuvar konumu yok. Önce Açılışlar Stüdyosundan hat ekle.'}
                  </p>
                )
              )}

              {startKind === 'endgame' && (
                endgameLessons.length > 0 ? (
                  <select
                    value={endgameLessonId}
                    onChange={(e) => setEndgameLessonId(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-yuzey border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
                  >
                    {endgameLessons.map((l) => (
                      <option key={l.id} value={l.id}>
                        {en ? l.titleEn : l.titleTr} ({l.goal === 'win' ? (en ? 'Win' : 'Kazanç') : (en ? 'Draw' : 'Berabere')})
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-[11px] text-metin-soluk">
                    {en ? 'Loading endgame lessons…' : 'Oyunsonu dersleri yükleniyor…'}
                  </p>
                )
              )}

              {startKind === 'fen' && (
                <div className="space-y-1">
                  <input
                    value={customFen}
                    onChange={(e) => setCustomFen(e.target.value)}
                    placeholder={t('lobby.customFenPlaceholder')}
                    className={`w-full px-2.5 py-1.5 rounded-lg bg-yuzey border font-mono text-xs text-metin focus:outline-none ${
                      !fenValidation.valid ? 'border-tehlike' : 'border-cizgi focus:border-ana'
                    }`}
                  />
                  {fenValidation.error && (
                    <p role="alert" className="text-[11px] text-tehlike font-medium">
                      {fenValidation.error}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Ek antrenman seçenekleri */}
            <div className="flex flex-wrap gap-3 pt-2 border-t border-cizgi text-[11px]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-metin">
                <input
                  type="checkbox"
                  checked={humanPacing}
                  onChange={(e) => setHumanPacing(e.target.checked)}
                />
                {en ? 'Realistic human think pacing' : 'Gerçekçi insan düşünme temposu'}
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-metin">
                <input
                  type="checkbox"
                  checked={repertoireGuided}
                  onChange={(e) => setRepertoireGuided(e.target.checked)}
                />
                {en ? 'Test my saved repertoire lines' : 'Kayıtlı repertuvarımı sına'}
              </label>
            </div>

            {/* Bot Avantaj / Handikap & Körleme Seçenekleri */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-cizgi">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-metin">{t('odds.material')}</span>
                  {botOddsPreset !== 'none' && (
                    <div className="flex items-center gap-1">
                      {(['bot', 'player'] as const).map((side) => (
                        <button
                          key={side}
                          type="button"
                          onClick={() => setBotOddsSide(side)}
                          className={`px-2 py-0.5 rounded border text-[10px] font-medium ${
                            botOddsSide === side
                              ? 'bg-yuzey-2 border-ana text-metin font-semibold'
                              : 'border-cizgi text-metin-soluk'
                          }`}
                        >
                          {side === 'bot' ? t('odds.botGives') : t('odds.playerGives')}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {ODDS_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setBotOddsPreset(p.id);
                        if (p.id !== 'none') setStartKind('standard');
                      }}
                      title={en ? p.descEn : p.descTr}
                      className={`px-2 py-1 rounded-lg border text-[11px] font-medium ${
                        botOddsPreset === p.id
                          ? 'bg-safran/20 border-safran/60 text-safran font-semibold'
                          : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                      }`}
                    >
                      {en ? p.labelEn : p.labelTr}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-metin block">
                  {t('blindfold.label')}
                </span>
                <div className="grid grid-cols-2 gap-1">
                  {BLINDFOLD_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setBotBlindfold(m.id)}
                      title={en ? m.descEn : m.descTr}
                      className={`px-2 py-1 rounded-lg border text-[11px] font-medium ${
                        botBlindfold === m.id
                          ? 'bg-ana/15 border-ana/60 text-ana font-semibold'
                          : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                      }`}
                    >
                      {en ? m.labelEn : m.labelTr}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </details>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="bot-colors flex flex-wrap items-center gap-1.5" role="group" aria-label={t('lobby.yourColor')}>
            <span className="text-xs text-metin-soluk mr-1">{t('lobby.yourColor')}</span>
            {(
              [
                { id: 'w', label: t('lobby.white') },
                { id: 'random', label: t('lobby.random') },
                { id: 'b', label: t('lobby.black') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={botColorPref === opt.id}
                onClick={() => setBotColorPref(opt.id)}
                className={`min-h-11 px-3 py-1.5 rounded-lg border text-xs font-medium touch-manipulation ${
                  botColorPref === opt.id
                    ? 'bg-yuzey-2 border-ana text-metin font-semibold'
                    : 'bg-zemin border-cizgi text-metin-soluk'
                }`}
              >
                <span aria-hidden="true" className={`side-chip side-${opt.id}`} />
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!fenValidation.valid}
            onClick={() => {
              if (!fenValidation.valid) return;
              let chosen: Color =
                botColorPref === 'random'
                  ? Math.random() < 0.5
                    ? 'w'
                    : 'b'
                  : botColorPref;
              let initialFen: string | undefined;
              let oddsLabel: string | undefined;

              if (startKind === 'opening') {
                const preset = CURATED_OPENINGS.find((o) => o.id === openingPresetId);
                if (preset) {
                  initialFen = movesToFen(preset.moves);
                  oddsLabel = `${preset.eco} ${en ? preset.nameEn : preset.nameTr}`;
                }
              } else if (startKind === 'repertoire') {
                const entry = repertoireEntries.find((e) => e.id === repertoireId);
                if (entry) {
                  initialFen = entry.fenBefore;
                  chosen = entry.color;
                  oddsLabel = entry.openingName || (en ? 'Repertoire' : 'Repertuvar');
                }
              } else if (startKind === 'endgame') {
                const lesson = endgameLessons.find((l) => l.id === endgameLessonId);
                if (lesson) {
                  initialFen = lesson.fen;
                  chosen = lesson.playerColor;
                  oddsLabel = en ? lesson.titleEn : lesson.titleTr;
                }
              } else if (startKind === 'fen') {
                const trimmed = customFen.trim();
                if (trimmed) {
                  initialFen = trimmed;
                  oddsLabel = 'FEN';
                }
              } else if (botOddsPreset !== 'none') {
                const botColor: Color = chosen === 'w' ? 'b' : 'w';
                const disadvantagedColor: Color = botOddsSide === 'bot' ? botColor : chosen;
                initialFen = buildOddsFen(botOddsPreset, disadvantagedColor);
                oddsLabel = `${getOddsPresetLabel(botOddsPreset, lang)} (${
                  botOddsSide === 'bot' ? t('odds.botGives') : t('odds.playerGives')
                })`;
              }

              onStartBot({
                botId,
                playerColor: chosen,
                mode: playMode,
                engineType: engineKind === 'stockfish' ? 'stockfish' : 'maia',
                ...(engineKind === 'maia_custom' ? { customElo } : {}),
                ...(engineKind === 'stockfish' ? { stockfishLevel } : {}),
                ...(playMode === 'coach' ? { coachEvalVisible: true, coachBlunderRetry: true } : {}),
                ...(humanPacing ? { humanPacing: true } : {}),
                ...(repertoireGuided ? { repertoireGuided: true } : {}),
                ...(initialFen ? { initialFen } : {}),
                ...(botBlindfold !== 'off' ? { blindfold: botBlindfold } : {}),
                ...(oddsLabel ? { oddsLabel } : {}),
                ...(activeClockPreset.tc ? { timeControl: activeClockPreset.tc } : {}),
              });
            }}
            className="btn-tok btn-tok-ana w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm disabled:opacity-45 touch-manipulation"
          >
            <StudioMenuIcon name="bot" active className="w-4 h-4 shrink-0" /> {ctaLabel}
          </button>
        </div>
      </div>

      <div className="bot-info border-t border-cizgi pt-3 text-xs text-metin-soluk">
        <StudyArt scene="bot" />
        {import.meta.env.MODE === 'android'
          ? en
            ? 'Maia downloads a 22 MB model when needed. Offline games use Stockfish.'
            : 'Maia gerektiğinde 22 MB model indirir. Çevrimdışı maçlarda Stockfish kullanılır.'
          : en
            ? 'Maia runs in your browser. Review your game with Stockfish afterwards.'
            : 'Maia tarayıcında çalışır. Maç bitince Stockfish ile analiz yapabilirsin.'}
        <div>
          {!saveData && (
            <button
              type="button"
              className="mt-2 text-xs font-semibold text-ana hover:underline disabled:text-metin-soluk"
              disabled={maiaPreload === 'loading' || maiaPreload === 'ready'}
              onClick={async () => {
                setMaiaPreload('loading');
                setPreloadPct(0);
                const ok = await ensureMaiaLoaded((pct) => setPreloadPct(pct));
                setPreloadPct(null);
                setMaiaPreload(ok ? 'ready' : 'failed');
              }}
            >
              {maiaPreload === 'ready'
                ? en ? 'Maia ready' : 'Maia hazır'
                : maiaPreload === 'loading'
                  ? en
                    ? `Loading Maia${preloadPct !== null ? ` (${percent(preloadPct)})` : ''}…`
                    : `Maia yükleniyor${preloadPct !== null ? ` (${percent(preloadPct)})` : ''}…`
                  : maiaPreload === 'failed'
                    ? en ? 'Retry loading Maia' : 'Maia yüklenemedi, tekrar dene'
                    : import.meta.env.MODE === 'android'
                      ? en ? 'Load Maia' : 'Maia’yı yükle'
                      : en ? 'Preload Maia (~37 MB)' : 'Maia’yı önceden yükle (~37 MB)'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
