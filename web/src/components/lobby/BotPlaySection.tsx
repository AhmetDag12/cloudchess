import { StudyArt } from '../StudyArt';
import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { CheckCircle2, Clock } from 'lucide-react';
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
import { useI18n } from '../../i18n';
import { percent } from '../../i18n/language.ts';
import { BLINDFOLD_MODES, type BlindfoldMode } from '../../storage/settings';
import { StudioMenuIcon } from '../MenuIcons';
import { TitleBadge } from '../TitleBadge';

export interface BotStartOptions {
  botId: BotPersonalityId;
  playerColor: Color;
  initialFen?: string;
  blindfold?: BlindfoldMode;
  oddsLabel?: string;
  timeControl?: TimeControl;
}

interface BotPlaySectionProps {
  onStartBot: (opts: BotStartOptions) => void;
}

const BOT_PREFS_KEY = 'cloudchess_bot_prefs_v1';

type BotClockPresetId = 'unlimited' | '3+2' | '5+3' | '10+5';

const BOT_CLOCK_PRESETS: Array<{
  id: BotClockPresetId;
  labelTr: string;
  labelEn: string;
  tc?: TimeControl;
}> = [
  { id: 'unlimited', labelTr: 'Süresiz', labelEn: 'Unlimited' },
  { id: '3+2', labelTr: '3 + 2', labelEn: '3 + 2', tc: { initialMs: 180_000, incrementMs: 2_000 } },
  { id: '5+3', labelTr: '5 + 3', labelEn: '5 + 3', tc: { initialMs: 300_000, incrementMs: 3_000 } },
  { id: '10+5', labelTr: '10 + 5', labelEn: '10 + 5', tc: { initialMs: 600_000, incrementMs: 5_000 } },
];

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
  const [maiaPreload, setMaiaPreload] = useState<'idle' | 'loading' | 'ready' | 'failed'>(
    () => (isMaiaLoaded() ? 'ready' : 'idle')
  );
  const [preloadPct, setPreloadPct] = useState<number | null>(null);
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const savedPrefs = useMemo(loadSavedBotPrefs, []);
  const [botId, setBotId] = useState<BotPersonalityId>(savedPrefs.botId);
  const selectedBot = getBotProfile(botId);
  const [botColorPref, setBotColorPref] = useState<ColorPreference>(savedPrefs.colorPref);
  const [botOddsPreset, setBotOddsPreset] = useState<OddsPresetId>('none');
  const [botOddsSide, setBotOddsSide] = useState<'bot' | 'player'>('bot');
  const [botBlindfold, setBotBlindfold] = useState<BlindfoldMode>('off');
  const [clockPresetId, setClockPresetId] = useState<BotClockPresetId>('unlimited');
  const [customFen, setCustomFen] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(BOT_PREFS_KEY, JSON.stringify({ botId, colorPref: botColorPref }));
    } catch {
      // ignore storage errors
    }
  }, [botId, botColorPref]);

  const fenValidation = useMemo(() => {
    const trimmed = customFen.trim();
    if (!trimmed) return { valid: true, error: null as string | null };
    try {
      new Chess(trimmed);
      return { valid: true, error: null as string | null };
    } catch {
      return {
        valid: false,
        error: lang === 'en' ? 'Invalid FEN position.' : 'Geçersiz FEN konumu.',
      };
    }
  }, [customFen, lang]);

  const activeClockPreset = BOT_CLOCK_PRESETS.find((c) => c.id === clockPresetId) ?? BOT_CLOCK_PRESETS[0];

  return (
<section className="bot-choice kart p-3 sm:p-5 space-y-4">
  <div className="flex items-center justify-between gap-2">
    <h1 className="text-base font-extrabold text-metin sm:text-xl">
      {lang === 'en' ? 'Choose your opponent' : 'Rakibini seç'}
    </h1>
    <span className="text-xs font-medium text-metin-soluk">Maia-3</span>
  </div>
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
      <p className="font-bold text-ana text-xs sm:text-base">{lang === 'en' ? selectedBot.styleEn : selectedBot.styleLabel}</p>
      <p className="text-[11px] sm:text-sm text-metin-soluk leading-snug">{lang === 'en' ? selectedBot.bioEn : selectedBot.shortBio}</p>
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
        <img src={b.avatarImg} alt="" width={72} height={72}
          className="w-full max-w-[72px] aspect-square object-contain object-center rounded-lg" />
        <span className="text-xs font-bold">{b.name}</span>
        <span className="font-mono text-[10px] text-metin-soluk">{b.elo}</span>
        {botId === b.id && <CheckCircle2 className="absolute right-0.5 top-0.5 w-4 h-4 text-ana bg-zemin rounded-full" />}
      </button>
    ))}
  </div>

  </div>
  <div className="bot-setup space-y-3">
  <details className="rounded-xl border border-cizgi bg-zemin">
    <summary className="cursor-pointer p-3 text-xs font-semibold text-metin">
      {lang === 'en' ? 'Clock, handicap, FEN & blindfold' : 'Saat, handikap, FEN ve körleme'}
      {clockPresetId !== 'unlimited' && <span className="text-ana"> · {activeClockPreset.labelEn}</span>}
      {botOddsPreset !== 'none' && !customFen.trim() && <span className="text-safran"> · {getOddsPresetLabel(botOddsPreset, lang)}</span>}
      {customFen.trim() && <span className="text-safran"> · FEN</span>}
      {botBlindfold !== 'off' && <span className="text-safran"> · {t('blindfold.label')}</span>}
    </summary>
    <div className="space-y-3 p-3 border-t border-cizgi text-xs">
      {/* İsteğe bağlı saat */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-semibold text-metin inline-flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-ana" />
          {lang === 'en' ? 'Time control' : 'Süre kontrolü'}
        </span>
        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label={lang === 'en' ? 'Bot clock' : 'Bot saati'}>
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
              {lang === 'en' ? cp.labelEn : cp.labelTr}
            </button>
          ))}
        </div>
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
                  if (p.id !== 'none') setCustomFen('');
                }}
                title={lang === 'en' ? p.descEn : p.descTr}
                className={`px-2 py-1 rounded-lg border text-[11px] font-medium ${
                  botOddsPreset === p.id
                    ? 'bg-safran/20 border-safran/60 text-safran font-semibold'
                    : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                }`}
              >
                {lang === 'en' ? p.labelEn : p.labelTr}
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
                title={lang === 'en' ? m.descEn : m.descTr}
                className={`px-2 py-1 rounded-lg border text-[11px] font-medium ${
                  botBlindfold === m.id
                    ? 'bg-ana/15 border-ana/60 text-ana font-semibold'
                    : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                }`}
              >
                {lang === 'en' ? m.labelEn : m.labelTr}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Özel FEN konumu */}
      <div className="space-y-1 pt-2 border-t border-cizgi">
        <label className="text-[11px] font-semibold text-metin block">
          {lang === 'en' ? 'Custom starting position (FEN)' : 'Özel başlangıç konumu (FEN)'}
        </label>
        <input
          value={customFen}
          onChange={(e) => {
            setCustomFen(e.target.value);
            if (e.target.value.trim()) setBotOddsPreset('none');
          }}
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
          <span aria-hidden="true" className={`side-chip side-${opt.id}`}/>{opt.label}
        </button>
      ))}
    </div>

    <button
      type="button"
      disabled={!fenValidation.valid}
      onClick={() => {
        if (!fenValidation.valid) return;
        const chosen: Color =
          botColorPref === 'random'
            ? Math.random() < 0.5
              ? 'w'
              : 'b'
            : botColorPref;
        const botColor: Color = chosen === 'w' ? 'b' : 'w';
        const disadvantagedColor: Color = botOddsSide === 'bot' ? botColor : chosen;
        const trimmedFen = customFen.trim();
        const initialFen = trimmedFen || buildOddsFen(botOddsPreset, disadvantagedColor);
        const oddsLabel =
          !trimmedFen && botOddsPreset !== 'none'
            ? `${getOddsPresetLabel(botOddsPreset, lang)} (${
                botOddsSide === 'bot' ? t('odds.botGives') : t('odds.playerGives')
              })`
            : trimmedFen
              ? 'FEN'
              : undefined;
        onStartBot({
          botId,
          playerColor: chosen,
          ...(initialFen ? { initialFen } : {}),
          ...(botBlindfold !== 'off' ? { blindfold: botBlindfold } : {}),
          ...(oddsLabel ? { oddsLabel } : {}),
          ...(activeClockPreset.tc ? { timeControl: activeClockPreset.tc } : {}),
        });
      }}
      className="btn-tok btn-tok-ana w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm disabled:opacity-45 touch-manipulation"
    >
      <StudioMenuIcon name="bot" active className="w-4 h-4 shrink-0" /> {lang === 'en' ? `Play against ${selectedBot.name}` : `${selectedBot.name} ile oyna`}
    </button>
  </div>
  </div>
  <div className="bot-info border-t border-cizgi pt-3 text-xs text-metin-soluk">
    <StudyArt scene="bot"/>
    {import.meta.env.MODE === 'android' ? (lang === 'en'
      ? 'Maia downloads a 22 MB model when needed. Offline games use Stockfish.'
      : 'Maia gerektiğinde 22 MB model indirir. Çevrimdışı maçlarda Stockfish kullanılır.')
      : lang === 'en' ? 'Maia runs in your browser. Review your game with Stockfish afterwards.'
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
          {maiaPreload === 'ready' ? (lang === 'en' ? 'Maia ready' : 'Maia hazır')
            : maiaPreload === 'loading'
              ? (lang === 'en'
                  ? `Loading Maia${preloadPct !== null ? ` (${percent(preloadPct)})` : ''}…`
                  : `Maia yükleniyor${preloadPct !== null ? ` (${percent(preloadPct)})` : ''}…`)
            : maiaPreload === 'failed' ? (lang === 'en' ? 'Retry loading Maia' : 'Maia yüklenemedi, tekrar dene')
            : import.meta.env.MODE === 'android' ? (lang === 'en' ? 'Load Maia' : 'Maia’yı yükle')
            : lang === 'en' ? 'Preload Maia (~37 MB)' : 'Maia’yı önceden yükle (~37 MB)'}
        </button>
      )}
    </div>
  </div>
</section>
  );
}

