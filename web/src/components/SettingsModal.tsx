import { uiText, percent } from '../i18n/language.ts';
import { PieceIcon } from './PieceIcon';
import { useState } from 'react';
import {
  Bell,
  BellOff,
  EyeOff,
  Focus,
  Globe,
  Keyboard,
  Monitor,
  Moon,
  Scale,
  Settings,
  ShieldCheck,
  Sun,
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
  PIECE_SETS,
  type AnimationSpeed,
  type PieceSet,
  type UserSettings,
} from '../storage/settings';
import type { Tema } from '../storage/tema';
import {
  disableNotifications,
  enableNotifications,
  getNotificationPref,
  isNotificationSupported,
} from '../utils/notifications';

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
  onClick,
  accent = 'gold',
}: {
  checked: boolean;
  onClick: () => void;
  accent?: 'gold' | 'green';
}) {
  const onColor = accent === 'green' ? 'bg-ana' : 'bg-safran';
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
        checked ? onColor : 'bg-cizgi'
      }`}
    >
      <div
        className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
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
}: SettingsModalProps) {
  const { lang, setLang, t } = useI18n();
  const [soundTheme, setSoundTheme] = useState<SoundTheme>(() => soundEngine.getTheme());
  const [volume, setVolume] = useState<number>(() => Math.round(soundEngine.getVolume() * 100));
  const [notifEnabled, setNotifEnabled] = useState<boolean>(() => getNotificationPref());
  const [notifStatusMsg, setNotifStatusMsg] = useState<string | null>(null);

  if (!open) return null;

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('settings.title')}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] flex flex-col bg-yuzey border border-cizgi rounded-2xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi shrink-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-metin">
            <Settings className="w-4 h-4 text-ana" />
            {t('settings.title')}
          </div>
          <div className="flex items-center gap-1">
            {onOpenShortcuts && (
              <button
                onClick={() => {
                  onClose();
                  onOpenShortcuts();
                }}
                className="p-1.5 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2"
                title={t('shortcuts.title')}
              >
                <Keyboard className="w-4 h-4" />
              </button>
            )}
            <button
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
                <Switch checked={notifEnabled} onClick={() => void handleToggleNotif()} accent="green" />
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
              <Switch checked={!muted} onClick={onToggleMute} accent="green" />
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
                <div className="font-medium text-metin">{uiText("Premove Oto-Vezir", "Auto-queen on premoves")}</div>
                <div className="text-[11px] text-metin-soluk">
                  {uiText("Premove terfisinde sormadan Vezir çıkar", "Promote to a queen automatically on a premove")}
                </div>
              </div>
              <Switch
                checked={settings.autoQueenPremove}
                onClick={() =>
                  onChange({ ...settings, autoQueenPremove: !settings.autoQueenPremove })
                }
              />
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
                onClick={() => onChange({ ...settings, confirmResign: !settings.confirmResign })}
              />
            </div>
          </div>

          {/* Analiz derinliği */}
          <div className="space-y-2 pt-1 border-t border-cizgi">
            <div className="flex items-center justify-between">
              <span className="font-medium text-metin">{uiText("Stockfish Analiz Derinliği", "Stockfish analysis depth")}</span>
              <span className="text-xs text-ana font-mono">
                Depth {settings.analysisDepth}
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
      </div>
    </div>
  );
}
