import { uiText, percent } from '../i18n/language.ts';
import { PieceIcon } from './PieceIcon';
import { useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  Cloud,
  Download,
  EyeOff,
  FileJson,
  Focus,
  Globe,
  HardDrive,
  Keyboard,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Scale,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { soundEngine, SOUND_THEMES, type SoundTheme } from '../audio/sounds';
import { getWorkerApiUrl } from '../hooks/useChessRoom';
import { useI18n } from '../i18n';
import {
  BLINDFOLD_MODES,
  BOARD_THEMES,
  DEFAULT_SETTINGS,
  PIECE_SETS,
  type AnimationSpeed,
  type PieceSet,
  type UserSettings,
} from '../storage/settings';
import type { Tema } from '../storage/tema';
import { downloadLocalBackup, importLocalBackup } from '../utils/backup';
import { cloudAnalysisEnabled, setCloudAnalysisEnabled } from '../utils/cloudEval';
import {
  disableNotifications,
  enableNotifications,
  getNotificationPref,
  isNotificationSupported,
} from '../utils/notifications';
import {
  clearAllOfflineCaches,
  clearOfflineCacheGroup,
  formatBytes,
  inspectOfflineCaches,
  type OfflineCacheGroupId,
  type OfflineCacheSummary,
} from '../utils/offlineCache';
import { ModalShell } from './ModalShell';

interface SettingsModalProps {
  open: boolean;
  settings: UserSettings;
  tema: Tema;
  muted: boolean;
  authToken?: string;
  onClose: () => void;
  onChange: (next: UserSettings) => void;
  onChangeTema: (next: Tema) => void;
  onToggleMute: () => void;
  onOpenShortcuts?: () => void;
  onOpenLicenses?: () => void;
  backupOwner?: string;
  onBackupRestored?: () => void;
}

const TEMA_OPTIONS: Array<{ id: Tema; label: string; desc: string; icon: typeof Monitor }> = [
  { id: 'sistem', get label() { return uiText("Sistem", "System"); }, get desc() { return uiText("Cihaz ayarı", "Use device setting"); }, icon: Monitor },
  { id: 'acik', get label() { return uiText("Açık", "Light"); }, get desc() { return uiText("Sıcak keten", "Warm linen"); }, icon: Sun },
  { id: 'koyu', get label() { return uiText("Koyu", "Dark"); }, get desc() { return uiText("Sıcak kömür", "Warm charcoal"); }, icon: Moon },
];

const ANIM_OPTIONS: Array<{ id: AnimationSpeed; label: string }> = [
  { id: 'off', get label() { return uiText("Kapalı", "Off"); } },
  { id: 'fast', get label() { return uiText("Hızlı", "Fast"); } },
  { id: 'normal', label: 'Normal' },
  { id: 'slow', get label() { return uiText("Yavaş", "Slow"); } },
];

function PiecePreview({ set }: { set: PieceSet }) {
  if (set === 'cburnett') {
    return (
      <PieceIcon type="n" color="w" className="w-7 h-7 shrink-0" />
    );
  }
  return (
    <img
      src={`/pieces/${set}/wN.svg`}
      alt={set}
      className="w-7 h-7 object-contain shrink-0"
      decoding="async"
    />
  );
}

function Switch({
  checked,
  label,
  onClick,
  accent = 'gold',
}: {
  checked: boolean;
  label: string;
  onClick: () => void;
  accent?: 'gold' | 'green';
}) {
  const onColor = accent === 'green' ? 'bg-ana' : 'bg-safran';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onClick}
      className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 focus-visible:outline-2 focus-visible:outline-safran focus-visible:outline-offset-2 ${
        checked ? onColor : 'bg-cizgi'
      }`}
    >
      <div
        className={`w-5 h-5 rounded-full bg-zemin shadow-xs transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export function SettingsModal({
  open,
  settings,
  tema,
  muted,
  authToken,
  onClose,
  onChange,
  onChangeTema,
  onToggleMute,
  onOpenShortcuts,
  onOpenLicenses,
  backupOwner,
  onBackupRestored,
}: SettingsModalProps) {
  const { lang, setLang, t } = useI18n();
  const [soundTheme, setSoundTheme] = useState<SoundTheme>(() => soundEngine.getTheme());
  const [volume, setVolume] = useState<number>(() => Math.round(soundEngine.getVolume() * 100));
  const [cloudEnabled, setCloudEnabled] = useState<boolean>(() => cloudAnalysisEnabled());
  const [notifEnabled, setNotifEnabled] = useState<boolean>(() => getNotificationPref());
  const [notifStatusMsg, setNotifStatusMsg] = useState<string | null>(null);
  const [cacheOpen, setCacheOpen] = useState(false);
  const [cacheSummary, setCacheSummary] = useState<OfflineCacheSummary | null>(null);
  const [cacheBusy, setCacheBusy] = useState<string | null>(null);
  const [cacheMessage, setCacheMessage] = useState<string | null>(null);
  const [backupMode, setBackupMode] = useState<'merge' | 'replace'>('merge');
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [backupBusy, setBackupBusy] = useState<'export' | 'import' | null>(null);
  const [backupMessage, setBackupMessage] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportBackup = async () => {
    setBackupBusy('export');
    setBackupMessage(null);
    try {
      const res = await downloadLocalBackup(backupOwner);
      setBackupMessage({
        tone: 'ok',
        text:
          lang === 'en'
            ? `Backup downloaded (${res.gamesCount} games, ${res.repertoireCount} repertoire cards, ${res.studiesCount} studies).`
            : `Yedek indirildi (${res.gamesCount} maç, ${res.repertoireCount} repertuvar kartı, ${res.studiesCount} defter).`,
      });
    } catch {
      setBackupMessage({
        tone: 'err',
        text: lang === 'en' ? 'Failed to export backup.' : 'Yedek oluşturulamadı.',
      });
    } finally {
      setBackupBusy(null);
    }
  };

  const handleImportBackupFile = async (file: File | null) => {
    if (!file) return;
    setBackupBusy('import');
    setBackupMessage(null);
    try {
      const text = await file.text();
      const res = await importLocalBackup(text, backupMode, backupOwner);
      if (!res.ok) {
        setBackupMessage({ tone: 'err', text: res.error });
        return;
      }
      setCloudEnabled(cloudAnalysisEnabled());
      setSoundTheme(soundEngine.getTheme());
      setVolume(Math.round(soundEngine.getVolume() * 100));
      onBackupRestored?.();
      setBackupMessage({
        tone: 'ok',
        text:
          lang === 'en'
            ? `Backup restored (${res.gamesImported} games, ${res.repertoireImported} cards, ${res.studiesImported} studies, ${res.keysUpdated} settings/progress keys).`
            : `Yedek geri yüklendi (${res.gamesImported} maç, ${res.repertoireImported} kart, ${res.studiesImported} defter, ${res.keysUpdated} ayar/ilerleme anahtarı).`,
      });
    } catch {
      setBackupMessage({
        tone: 'err',
        text: lang === 'en' ? 'Could not read backup file.' : 'Yedek dosyası okunamadı.',
      });
    } finally {
      setBackupBusy(null);
      setConfirmReplace(false);
      if (backupInputRef.current) backupInputRef.current.value = '';
    }
  };

  const refreshCaches = async () => {
    setCacheBusy('refresh');
    setCacheMessage(null);
    try {
      const summary = await inspectOfflineCaches();
      setCacheSummary(summary);
    } finally {
      setCacheBusy(null);
    }
  };

  const handleClearCacheGroup = async (groupId: OfflineCacheGroupId) => {
    setCacheBusy(groupId);
    setCacheMessage(null);
    try {
      await clearOfflineCacheGroup(groupId);
      setCacheSummary(await inspectOfflineCaches());
      setCacheMessage(
        lang === 'en'
          ? 'Selected cached files cleared.'
          : 'Seçilen önbellek dosyaları temizlendi.'
      );
    } finally {
      setCacheBusy(null);
    }
  };

  const handleClearAllCaches = async () => {
    setCacheBusy('all');
    setCacheMessage(null);
    try {
      await clearAllOfflineCaches();
      setCacheSummary(await inspectOfflineCaches());
      setCacheMessage(
        lang === 'en'
          ? 'All downloaded offline caches cleared.'
          : 'İndirilen tüm çevrimdışı önbellekler temizlendi.'
      );
    } finally {
      setCacheBusy(null);
    }
  };

  const handleToggleNotif = async () => {
    setNotifStatusMsg(null);
    if (notifEnabled) {
      await disableNotifications(getWorkerApiUrl(), authToken);
      setNotifEnabled(false);
    } else {
      const res = await enableNotifications(getWorkerApiUrl(), authToken);
      setNotifEnabled(res.ok);
      if (!res.ok && res.error) setNotifStatusMsg(res.error);
      else if (res.ok && res.pushRegistered) {
        setNotifStatusMsg(lang === 'en' ? 'Web Push active' : 'Web Push aktif');
      }
    }
  };

  const handleSelectSoundTheme = (t: SoundTheme) => {
    setSoundTheme(t);
    if (muted) onToggleMute();
    soundEngine.preview(t);
  };

  const handleVolumeChange = (pct: number) => {
    setVolume(pct);
    soundEngine.setVolume(pct / 100);
  };

  const handleToggleCloudAnalysis = () => {
    const next = !cloudEnabled;
    setCloudAnalysisEnabled(next);
    setCloudEnabled(next);
  };

  const handleResetDefaults = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    onChange({ ...DEFAULT_SETTINGS });
    onChangeTema('sistem');
    setCloudAnalysisEnabled(true);
    setCloudEnabled(true);
  };

  return (
    <ModalShell
      open={open}
      label={t('settings.title')}
      onClose={onClose}
      panelClassName="w-full max-w-md max-h-[90vh] flex flex-col bg-yuzey border border-cizgi rounded-2xl overflow-hidden shadow-2xl"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi shrink-0">
        <div className="flex items-center gap-2 text-sm font-semibold text-metin">
          <Settings className="w-4 h-4 text-ana" />
          {t('settings.title')}
        </div>
        <div className="flex items-center gap-1">
          {onOpenShortcuts && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenShortcuts();
              }}
              aria-label={t('shortcuts.title')}
              className="p-1.5 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2"
              title={t('shortcuts.title')}
            >
              <Keyboard className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={uiText('Kapat', 'Close')}
            className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-5 text-sm overflow-y-auto">
          {/* Dil / Language */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-medium text-metin">
                <Globe className="w-4 h-4 text-ana" />
                {t('settings.language')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'tr', label: uiText('Türkçe', 'Turkish') },
                  { id: 'en', label: 'English' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLang(opt.id)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-colors ${
                    lang === opt.id
                      ? 'bg-yuzey-2 border-ana text-metin'
                      : 'bg-zemin border-cizgi text-metin-soluk hover:border-metin-soluk/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tema (Açık / Koyu / Sistem) */}
          <div className="space-y-2 pt-1 border-t border-cizgi">
            <div className="flex items-center justify-between">
              <span className="font-medium text-metin">{t('settings.theme')}</span>
              <span className="text-[11px] text-metin-soluk">{uiText("Porselen & Gece", "Porcelain and midnight")}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {TEMA_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = tema === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeTema(opt.id)}
                    className={`p-2 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-yuzey-2 border-ana text-metin'
                        : 'bg-zemin border-cizgi text-metin-soluk hover:border-metin-soluk/50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <Icon className={`w-3.5 h-3.5 ${active ? 'text-ana' : ''}`} />
                      {opt.label}
                    </div>
                    <div className="text-[10px] text-metin-soluk mt-0.5">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bildirimler (Web Push & Sekme) */}
          {isNotificationSupported() && (
            <div className="space-y-1.5 pt-1 border-t border-cizgi">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {notifEnabled ? (
                    <Bell className="w-4 h-4 text-ana" />
                  ) : (
                    <BellOff className="w-4 h-4 text-metin-soluk" />
                  )}
                  <div>
                    <div className="font-medium text-metin">{t('settings.notifications')}</div>
                    <div className="text-[11px] text-metin-soluk">
                      {t('settings.notificationsDesc')}
                    </div>
                  </div>
                </div>
                <Switch
                  checked={notifEnabled}
                  label={t('settings.notifications')}
                  onClick={() => void handleToggleNotif()}
                  accent="green"
                />
              </div>
              {notifStatusMsg && (
                <div className="text-[11px] text-ana pl-6">{notifStatusMsg}</div>
              )}
            </div>
          )}

          {/* Ses efektleri & Ses paketi */}
          <div className="space-y-2.5 pt-1 border-t border-cizgi">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {muted ? (
                  <VolumeX className="w-4 h-4 text-metin-soluk" />
                ) : (
                  <Volume2 className="w-4 h-4 text-ana" />
                )}
                <div>
                  <div className="font-medium text-metin">{uiText("Ses Efektleri", "Sound effects")}</div>
                  <div className="text-[11px] text-metin-soluk">
                    {uiText("Gerçekçi tahta, taş alma, şah ve galibiyet sesleri", "Board, capture, check and victory sounds")}
                  </div>
                </div>
              </div>
              <Switch
                checked={!muted}
                label={uiText("Ses Efektleri", "Sound effects")}
                onClick={onToggleMute}
                accent="green"
              />
            </div>

            {!muted && (
              <div className="space-y-2 pl-1">
                <div className="grid grid-cols-3 gap-1.5">
                  {SOUND_THEMES.map((st) => (
                    <button
                      key={st.id}
                      onClick={() => handleSelectSoundTheme(st.id)}
                      className={`p-2 rounded-xl border text-left transition-colors ${
                        soundTheme === st.id
                          ? 'bg-yuzey-2 border-ana text-metin'
                          : 'bg-zemin border-cizgi text-metin-soluk hover:border-metin-soluk/50'
                      }`}
                    >
                      <div className="text-[11px] font-semibold leading-tight">{st.label}</div>
                      <div className="text-[10px] text-metin-soluk mt-0.5 leading-tight">
                        {st.desc}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2.5 px-1">
                  <span className="text-[11px] text-metin-soluk shrink-0">{uiText("Ses Seviyesi", "Volume")}</span>
                  <input
                    type="range"
                    aria-label={uiText("Ses Seviyesi", "Volume")}
                    min={10}
                    max={100}
                    step={5}
                    value={volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    onMouseUp={() => soundEngine.play('capture')}
                    onTouchEnd={() => soundEngine.play('capture')}
                    className="w-full accent-ana cursor-pointer"
                  />
                  <span className="font-mono text-[11px] text-metin w-8 text-right">
                    {percent(volume)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Taş Seti (Lichess Açık Kaynak) */}
          <div className="space-y-2 pt-1 border-t border-cizgi">
            <div className="flex items-center justify-between">
              <span className="font-medium text-metin">{uiText("Taş Seti", "Piece set")}</span>
              <span className="text-[10px] text-metin-soluk">{uiText("Lichess Açık Kaynak", "Lichess open source")}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {PIECE_SETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => onChange({ ...settings, pieceSet: p.id })}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium transition-colors ${
                    settings.pieceSet === p.id
                      ? 'bg-yuzey-2 border-safran text-metin'
                      : 'bg-zemin border-cizgi text-metin-soluk hover:border-metin-soluk/50'
                  }`}
                >
                  <PiecePreview set={p.id} />
                  <span className="truncate">{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Tahta teması */}
          <div className="space-y-2 pt-1 border-t border-cizgi">
            <div className="font-medium text-metin">{uiText("Tahta Teması", "Board theme")}</div>
            <div className="grid grid-cols-3 gap-1.5">
              {BOARD_THEMES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onChange({ ...settings, boardTheme: t.id })}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-[11px] font-medium transition-colors ${
                    settings.boardTheme === t.id
                      ? 'bg-yuzey-2 border-safran text-metin'
                      : 'bg-zemin border-cizgi text-metin-soluk hover:border-metin-soluk/50'
                  }`}
                >
                  <div className="w-7 h-7 rounded overflow-hidden grid grid-cols-2 grid-rows-2 border border-cizgi">
                    <span style={{ background: t.swatch[0] }} />
                    <span style={{ background: t.swatch[1] }} />
                    <span style={{ background: t.swatch[1] }} />
                    <span style={{ background: t.swatch[0] }} />
                  </div>
                  <span className="truncate max-w-full">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Animasyon Hızı */}
          <div className="space-y-2 pt-1 border-t border-cizgi">
            <div className="font-medium text-metin">{uiText("Taş Animasyon Hızı", "Piece animation speed")}</div>
            <div className="grid grid-cols-4 gap-1.5">
              {ANIM_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => onChange({ ...settings, animation: opt.id })}
                  className={`py-1.5 rounded-lg text-xs font-medium border ${
                    settings.animation === opt.id
                      ? 'bg-yuzey-2 border-safran text-metin'
                      : 'bg-zemin border-cizgi text-metin-soluk'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Oyun & Tahta Tercihleri */}
          <div className="space-y-3 pt-1 border-t border-cizgi">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-medium text-metin">{uiText("Tahta Koordinatları", "Board coordinates")}</div>
                <div className="text-[11px] text-metin-soluk">{uiText("Kenarlarda a–h ve 1–8 işaretleri", "Show a–h and 1–8 along the edges")}</div>
              </div>
              <Switch
                checked={settings.showCoordinates}
                label={uiText("Tahta Koordinatları", "Board coordinates")}
                onClick={() =>
                  onChange({ ...settings, showCoordinates: !settings.showCoordinates })
                }
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-medium text-metin">{uiText("Yasal Hamle İpuçları", "Legal move hints")}</div>
                <div className="text-[11px] text-metin-soluk">
                  {uiText("Taş seçince gidilebilecek kareleri göster", "Highlight destinations when selecting a piece")}
                </div>
              </div>
              <Switch
                checked={settings.showLegalMoves}
                label={uiText("Yasal Hamle İpuçları", "Legal move hints")}
                onClick={() =>
                  onChange({ ...settings, showLegalMoves: !settings.showLegalMoves })
                }
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Focus className="w-4 h-4 text-ana shrink-0" />
                <div>
                  <div className="font-medium text-metin">{uiText("Zen Modu (Z)", "Zen mode (Z)")}</div>
                  <div className="text-[11px] text-metin-soluk">
                    {uiText("Maç sırasında sohbet ve yan panelleri gizle", "Hide chat and side panels during games")}
                  </div>
                </div>
              </div>
              <Switch
                checked={settings.zenMode}
                label={uiText("Zen Modu (Z)", "Zen mode (Z)")}
                onClick={() => onChange({ ...settings, zenMode: !settings.zenMode })}
              />
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <EyeOff className="w-4 h-4 text-ana shrink-0" />
                  <div>
                    <div className="font-medium text-metin">{t('blindfold.label')}</div>
                    <div className="text-[11px] text-metin-soluk">
                      {lang === 'en'
                        ? 'Train visualization during play (hold Alt to peek)'
                        : 'Maç sırasında taşları gizle (göz atmak için Alt tuşuna basılı tut)'}
                    </div>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {BLINDFOLD_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChange({ ...settings, blindfold: m.id })}
                    title={lang === 'en' ? m.descEn : m.descTr}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-colors ${
                      settings.blindfold === m.id
                        ? 'bg-yuzey-2 border-ana text-metin font-semibold'
                        : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                    }`}
                  >
                    {lang === 'en' ? m.labelEn : m.labelTr}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-medium text-metin">{uiText("Ön Hamle (Premove)", "Premoves")}</div>
                <div className="text-[11px] text-metin-soluk">
                  {uiText("Rakip düşünürken sonraki hamleni önceden sıraya al", "Queue your next move while your opponent thinks")}
                </div>
              </div>
              <Switch
                checked={settings.premoveEnabled}
                label={uiText("Ön Hamle (Premove)", "Premoves")}
                onClick={() =>
                  onChange({ ...settings, premoveEnabled: !settings.premoveEnabled })
                }
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-medium text-metin">{uiText("Premove Oto-Vezir", "Auto-queen on premoves")}</div>
                <div className="text-[11px] text-metin-soluk">
                  {uiText("Premove terfisinde sormadan Vezir çıkar", "Promote to a queen automatically on a premove")}
                </div>
              </div>
              <Switch
                checked={settings.autoQueenPremove}
                label={uiText("Premove Oto-Vezir", "Auto-queen on premoves")}
                onClick={() =>
                  onChange({ ...settings, autoQueenPremove: !settings.autoQueenPremove })
                }
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-medium text-metin">{uiText("Her Zaman Oto-Vezir", "Always auto-queen")}</div>
                <div className="text-[11px] text-metin-soluk">
                  {uiText("Piyon terfisinde pencere açmadan doğrudan Vezir çıkar", "Promote pawns directly to a queen without prompting")}
                </div>
              </div>
              <Switch
                checked={settings.alwaysAutoQueen}
                label={uiText("Her Zaman Oto-Vezir", "Always auto-queen")}
                onClick={() =>
                  onChange({ ...settings, alwaysAutoQueen: !settings.alwaysAutoQueen })
                }
              />
            </div>

            <div className="space-y-2 pt-1">
              <div>
                <div className="font-medium text-metin">{uiText("Hamle Onayı", "Move confirmation")}</div>
                <div className="text-[11px] text-metin-soluk">
                  {uiText("Göndermeden önce hamleyi tahtada önizle ve onayla", "Preview your move on the board and confirm before sending")}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['off', uiText('Kapalı', 'Off')],
                    ['correspondence', uiText('Yazışmalı', 'Daily')],
                    ['always', uiText('Her Zaman', 'Always')],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChange({ ...settings, confirmMove: mode })}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-colors ${
                      settings.confirmMove === mode
                        ? 'bg-yuzey-2 border-ana text-metin font-semibold'
                        : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-ana shrink-0" />
                <div>
                  <div className="font-medium text-metin">{uiText("Terk Etme Onayı", "Confirm resignation")}</div>
                  <div className="text-[11px] text-metin-soluk">
                    {uiText("Yanlışlıkla basmayı önlemek için çift onay", "Require a second tap to prevent accidental resignation")}
                  </div>
                </div>
              </div>
              <Switch
                checked={settings.confirmResign}
                label={uiText("Terk Etme Onayı", "Confirm resignation")}
                onClick={() => onChange({ ...settings, confirmResign: !settings.confirmResign })}
              />
            </div>
          </div>

          {/* Analiz derinliği */}
          <div className="space-y-2 pt-1 border-t border-cizgi">
            <div className="flex items-center justify-between">
              <span className="font-medium text-metin">{uiText("Stockfish Analiz Derinliği", "Stockfish analysis depth")}</span>
              <span className="text-xs text-ana font-mono">
                {uiText('Derinlik', 'Depth')} {settings.analysisDepth}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { depth: 10, label: uiText("Hızlı (10)", "Quick (10)") },
                { depth: 12, label: uiText("Dengeli (12)", "Balanced (12)") },
                { depth: 14, label: uiText("Derin (14)", "Deep (14)") },
              ].map((opt) => (
                <button
                  key={opt.depth}
                  type="button"
                  onClick={() => onChange({ ...settings, analysisDepth: opt.depth })}
                  className={`py-1.5 rounded-lg text-xs font-medium border ${
                    settings.analysisDepth === opt.depth
                      ? 'bg-ana/15 border-ana text-ana font-semibold'
                      : 'bg-zemin border-cizgi text-metin-soluk'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-ana shrink-0" />
                <div>
                  <div className="font-medium text-metin">
                    {uiText('Bulut Analiz & Syzygy Tablebase', 'Cloud analysis & Syzygy tablebase')}
                  </div>
                  <div className="text-[11px] text-metin-soluk">
                    {uiText(
                      'Açılış gezgini, bulut değerlendirme ve 7 taş oyunsonu sorguları',
                      'Lichess cloud eval, opening explorer, and 7-piece endgame tablebase'
                    )}
                  </div>
                </div>
              </div>
              <Switch
                checked={cloudEnabled}
                label={uiText('Bulut Analiz & Syzygy Tablebase', 'Cloud analysis & Syzygy tablebase')}
                onClick={handleToggleCloudAnalysis}
                accent="green"
              />
            </div>
          </div>

          {/* Veri Yedekleme & Aktarım */}
          <details className="pt-2 border-t border-cizgi group">
            <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2.5 rounded-xl bg-zemin border border-cizgi hover:border-ana text-xs font-medium text-metin transition-colors">
              <span className="inline-flex items-center gap-2">
                <FileJson className="w-4 h-4 text-ana" />
                {uiText('Veri Yedekleme & Aktarım', 'Data backup & transfer')}
              </span>
              <span className="font-mono text-[10px] text-metin-soluk">
                JSON
              </span>
            </summary>

            <div className="mt-2.5 space-y-2.5 text-xs px-1">
              <p className="text-[11px] text-metin-soluk leading-snug">
                {uiText(
                  'Kayıtlı maçlar, FSRS açılış kartları, ders ve hata antrenmanı ilerlemesi, açılış favorileri, defterler, ses ve ayarlar tek bir JSON dosyasına aktarılır. Oturum anahtarları ve şifreler asla dahil edilmez.',
                  'Exports saved games, FSRS opening cards, lesson and retry progress, opening favorites, notebooks, sound, and settings into one JSON file. Session tokens and credentials are never included.'
                )}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={Boolean(backupBusy)}
                  onClick={() => void handleExportBackup()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-ana text-ana-ustu font-semibold hover:brightness-105 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  {backupBusy === 'export'
                    ? uiText('Hazırlanıyor...', 'Preparing...')
                    : uiText('Yedeği İndir (.json)', 'Download backup (.json)')}
                </button>
              </div>

              <div className="pt-2 border-t border-cizgi space-y-2">
                <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={uiText('Geri yükleme modu', 'Restore mode')}>
                  {(['merge', 'replace'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={backupMode === m}
                      onClick={() => {
                        setBackupMode(m);
                        setConfirmReplace(false);
                      }}
                      className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                        backupMode === m
                          ? 'bg-safran/20 border-safran/60 text-safran'
                          : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                      }`}
                    >
                      {m === 'merge'
                        ? uiText('Birleştirerek yükle', 'Merge with existing')
                        : uiText('Üzerine yaz (değiştir)', 'Replace existing')}
                    </button>
                  ))}
                </div>

                {backupMode === 'replace' && (
                  <p className="text-[11px] text-tehlike leading-snug">
                    {uiText(
                      'Dikkat: Üzerine yazma modu mevcut yerel maçlarını, repertuvarını ve defterlerini seçilen yedekle tamamen değiştirir.',
                      'Warning: Replace mode overwrites your existing local games, repertoire, and studies with the selected backup.'
                    )}
                  </p>
                )}

                <input
                  ref={backupInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => void handleImportBackupFile(e.target.files?.[0] ?? null)}
                />
                <button
                  type="button"
                  disabled={Boolean(backupBusy)}
                  onClick={() => {
                    if (backupMode === 'replace' && !confirmReplace) {
                      setConfirmReplace(true);
                      return;
                    }
                    backupInputRef.current?.click();
                  }}
                  className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border font-semibold disabled:opacity-50 transition-colors ${
                    backupMode === 'replace' && confirmReplace
                      ? 'bg-tehlike border-tehlike text-tehlike-ustu'
                      : 'bg-yuzey-2 border-cizgi hover:border-ana/60 text-metin'
                  }`}
                >
                  <Upload className={`w-3.5 h-3.5 ${backupMode === 'replace' && confirmReplace ? '' : 'text-ana'}`} />
                  {backupBusy === 'import'
                    ? uiText('Yükleniyor...', 'Restoring...')
                    : backupMode === 'replace' && confirmReplace
                      ? uiText('Üzerine Yazmayı Onayla & Dosya Seç', 'Confirm Replace & Pick File')
                      : uiText('Yedekten Geri Yükle', 'Restore from backup')}
                </button>
              </div>

              {backupMessage && (
                <div
                  role="status"
                  className={`text-[11px] p-2 rounded-lg border ${
                    backupMessage.tone === 'ok'
                      ? 'bg-ana/10 border-ana/40 text-ana'
                      : 'bg-tehlike/10 border-tehlike/40 text-tehlike'
                  }`}
                >
                  {backupMessage.text}
                </div>
              )}
            </div>
          </details>

          {/* Çevrimdışı Önbellek & Depolama */}
          <details
            open={cacheOpen}
            onToggle={(e) => {
              const isOpen = e.currentTarget.open;
              setCacheOpen(isOpen);
              if (isOpen && !cacheSummary && !cacheBusy) {
                void refreshCaches();
              }
            }}
            className="pt-2 border-t border-cizgi group"
          >
            <summary className="cursor-pointer list-none flex items-center justify-between px-3 py-2.5 rounded-xl bg-zemin border border-cizgi hover:border-ana text-xs font-medium text-metin transition-colors">
              <span className="inline-flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-ana" />
                {uiText('Çevrimdışı Önbellek & Depolama', 'Offline cache & storage')}
              </span>
              <span className="font-mono text-[10px] text-metin-soluk tabular">
                {cacheSummary?.supported
                  ? formatBytes(cacheSummary.totalCachedBytes, lang)
                  : uiText('Yönet', 'Manage')}
              </span>
            </summary>

            <div className="mt-2.5 space-y-2.5 text-xs">
              {cacheSummary && !cacheSummary.supported ? (
                <p className="text-[11px] text-metin-soluk px-1">
                  {uiText(
                    'Bu tarayıcı bağlamında önbellek yönetimi kullanılamıyor.',
                    'Cache storage management is unavailable in this browser context.'
                  )}
                </p>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-metin-soluk">
                    <span>
                      {cacheSummary?.browserQuotaBytes
                        ? uiText(
                            `Tarayıcı kotası: ${formatBytes(cacheSummary.browserUsageBytes ?? 0, 'tr')} / ${formatBytes(cacheSummary.browserQuotaBytes, 'tr')}`,
                            `Browser quota: ${formatBytes(cacheSummary.browserUsageBytes ?? 0, 'en')} / ${formatBytes(cacheSummary.browserQuotaBytes, 'en')}`
                          )
                        : uiText(
                            'İndirilen çevrimdışı model ve veri paketleri:',
                            'Downloaded offline models and datasets:'
                          )}
                    </span>
                    <button
                      type="button"
                      disabled={Boolean(cacheBusy)}
                      onClick={() => void refreshCaches()}
                      aria-label={uiText('Önbelleği yenile', 'Refresh cache list')}
                      className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2 disabled:opacity-40"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${cacheBusy === 'refresh' ? 'animate-spin' : ''}`} />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {(cacheSummary?.groups ?? []).map((g) => (
                      <div
                        key={g.id}
                        className="p-2.5 rounded-xl bg-zemin border border-cizgi flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-metin">
                              {lang === 'en' ? g.labelEn : g.labelTr}
                            </span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                                g.cached
                                  ? 'bg-ana/15 text-ana'
                                  : 'bg-yuzey-2 text-metin-soluk'
                              }`}
                            >
                              {g.cached
                                ? uiText('Önbellekte', 'Cached')
                                : uiText('İndirilmedi', 'Not cached')}
                            </span>
                          </div>
                          <div className="text-[11px] text-metin-soluk mt-0.5">
                            {lang === 'en' ? g.descEn : g.descTr}
                          </div>
                          {g.cached && (
                            <div className="text-[10px] font-mono text-metin-soluk mt-0.5 tabular">
                              {uiText(
                                `${g.entryCount} dosya · ${formatBytes(g.estimatedBytes, 'tr')}`,
                                `${g.entryCount} files · ${formatBytes(g.estimatedBytes, 'en')}`
                              )}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={!g.cached || Boolean(cacheBusy)}
                          onClick={() => void handleClearCacheGroup(g.id)}
                          aria-label={uiText(
                            `${g.labelTr} önbelleğini temizle`,
                            `Clear ${g.labelEn} cache`
                          )}
                          className="p-2 rounded-lg border border-cizgi text-metin-soluk hover:text-tehlike hover:border-tehlike/50 disabled:opacity-35 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-metin-soluk leading-snug">
                      {uiText(
                        'Kayıtlı maçların, ilerlemen ve ayarların silinmez.',
                        'Your saved games, progress, and settings are kept.'
                      )}
                    </span>
                    <button
                      type="button"
                      disabled={
                        Boolean(cacheBusy) ||
                        !cacheSummary?.groups.some((g) => g.cached)
                      }
                      onClick={() => void handleClearAllCaches()}
                      className="px-2.5 py-1.5 rounded-lg border border-tehlike/40 bg-tehlike/10 text-tehlike text-[11px] font-semibold hover:bg-tehlike/20 disabled:opacity-40 shrink-0"
                    >
                      {uiText('Tüm önbelleği temizle', 'Clear all cached files')}
                    </button>
                  </div>
                </>
              )}

              {cacheMessage && (
                <div role="status" className="text-[11px] text-ana px-1">
                  {cacheMessage}
                </div>
              )}
            </div>
          </details>

          {/* Ayarları Varsayılana Sıfırla */}
          <div className="pt-2 border-t border-cizgi flex items-center justify-between gap-2">
            <span className="text-[11px] text-metin-soluk">
              {uiText('Yalnızca arayüz ve tahta tercihlerini sıfırlar.', 'Resets UI and board preferences only.')}
            </span>
            <button
              type="button"
              onClick={handleResetDefaults}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors shrink-0 ${
                confirmReset
                  ? 'bg-tehlike border-tehlike text-tehlike-ustu'
                  : 'bg-yuzey-2 border-cizgi text-metin-soluk hover:text-metin'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {confirmReset
                ? uiText('Sıfırlamayı Onayla', 'Confirm Reset')
                : uiText('Varsayılana Sıfırla', 'Reset defaults')}
            </button>
          </div>

          {onOpenLicenses && (
            <div className="pt-2 border-t border-cizgi">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLicenses();
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-zemin border border-cizgi hover:border-ana text-xs font-medium text-metin transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Scale className="w-4 h-4 text-ana" />
                  {uiText("Hakkında & Açık Kaynak Lisansları", "About and open source licenses")}
                </span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-safran text-safran-ustu font-bold">
                  GPL-3.0
                </span>
              </button>
            </div>
          )}
        </div>
    </ModalShell>
  );
}
