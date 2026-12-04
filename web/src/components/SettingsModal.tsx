import { useState } from 'react';
import {
  Focus,
  Keyboard,
  Settings,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { soundEngine, SOUND_THEMES, type SoundTheme } from '../audio/sounds';
import {
  BOARD_THEMES,
  PIECE_SETS,
  type AnimationSpeed,
  type PieceSet,
  type UserSettings,
} from '../storage/settings';

interface SettingsModalProps {
  open: boolean;
  settings: UserSettings;
  muted: boolean;
  onClose: () => void;
  onChange: (next: UserSettings) => void;
  onToggleMute: () => void;
  onOpenShortcuts?: () => void;
}

const ANIM_OPTIONS: Array<{ id: AnimationSpeed; label: string }> = [
  { id: 'off', label: 'Kapalı' },
  { id: 'fast', label: 'Hızlı' },
  { id: 'normal', label: 'Normal' },
  { id: 'slow', label: 'Yavaş' },
];

function PiecePreview({ set }: { set: PieceSet }) {
  if (set === 'cburnett') {
    // cburnett chessground CSS üzerinden gelir; ufak bir cg-wrap önizlemesi yerine
    // merida/cburnett ayrımını temiz bir ikonla gösteriyoruz
    return (
      <div className="w-7 h-7 flex items-center justify-center text-xl leading-none text-slate-100 select-none">
        ♞
      </div>
    );
  }
  return (
    <img
      src={`/pieces/${set}/wN.svg`}
      alt={set}
      className="w-7 h-7 object-contain"
      loading="lazy"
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
  const onColor = accent === 'green' ? 'bg-[#2ea06b]' : 'bg-[#e5a93c]';
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
        checked ? onColor : 'bg-slate-700'
      }`}
    >
      <div
        className={`w-5 h-5 rounded-full bg-white transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export function SettingsModal({
  open,
  settings,
  muted,
  onClose,
  onChange,
  onToggleMute,
  onOpenShortcuts,
}: SettingsModalProps) {
  const [soundTheme, setSoundTheme] = useState<SoundTheme>(() => soundEngine.getTheme());
  const [volume, setVolume] = useState<number>(() => Math.round(soundEngine.getVolume() * 100));

  if (!open) return null;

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
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] flex flex-col bg-[#12171e] border border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Settings className="w-4 h-4 text-[#e5a93c]" />
            Görünüm, Ses & Oyun Ayarları
          </div>
          <div className="flex items-center gap-1">
            {onOpenShortcuts && (
              <button
                onClick={() => {
                  onClose();
                  onOpenShortcuts();
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1b222c]"
                title="Klavye Kısayolları (?)"
              >
                <Keyboard className="w-4 h-4" />
              </button>
            )}
            <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-5 text-sm overflow-y-auto">
          {/* Ses efektleri & Ses paketi */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {muted ? (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#2ea06b]" />
                )}
                <div>
                  <div className="font-medium text-slate-100">Ses Efektleri</div>
                  <div className="text-[11px] text-slate-400">
                    Gerçekçi tahta, taş alma, şah ve galibiyet sesleri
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
                          ? 'bg-[#1b222c] border-[#2ea06b] text-white'
                          : 'bg-[#0b0e11] border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-[11px] font-semibold leading-tight">{st.label}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                        {st.desc}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2.5 px-1">
                  <span className="text-[11px] text-slate-400 shrink-0">Ses Seviyesi</span>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    value={volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    onMouseUp={() => soundEngine.play('capture')}
                    onTouchEnd={() => soundEngine.play('capture')}
                    className="w-full accent-[#2ea06b] cursor-pointer"
                  />
                  <span className="font-mono text-[11px] text-slate-300 w-8 text-right">
                    %{volume}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Taş Seti (Lichess Açık Kaynak) */}
          <div className="space-y-2 pt-1 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-100">Taş Seti</span>
              <span className="text-[10px] text-slate-500">Lichess Açık Kaynak</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {PIECE_SETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => onChange({ ...settings, pieceSet: p.id })}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium transition-colors ${
                    settings.pieceSet === p.id
                      ? 'bg-[#1b222c] border-[#e5a93c] text-white'
                      : 'bg-[#0b0e11] border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <PiecePreview set={p.id} />
                  <span className="truncate">{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Tahta teması */}
          <div className="space-y-2 pt-1 border-t border-slate-800/80">
            <div className="font-medium text-slate-100">Tahta Teması</div>
            <div className="grid grid-cols-4 gap-1.5">
              {BOARD_THEMES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onChange({ ...settings, boardTheme: t.id })}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-[11px] font-medium transition-colors ${
                    settings.boardTheme === t.id
                      ? 'bg-[#1b222c] border-[#e5a93c] text-white'
                      : 'bg-[#0b0e11] border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="w-7 h-7 rounded overflow-hidden grid grid-cols-2 grid-rows-2 border border-slate-700">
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
          <div className="space-y-2 pt-1 border-t border-slate-800/80">
            <div className="font-medium text-slate-100">Taş Animasyon Hızı</div>
            <div className="grid grid-cols-4 gap-1.5">
              {ANIM_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => onChange({ ...settings, animation: opt.id })}
                  className={`py-1.5 rounded-lg text-xs font-medium border ${
                    settings.animation === opt.id
                      ? 'bg-[#1b222c] border-[#e5a93c] text-white'
                      : 'bg-[#0b0e11] border-slate-800 text-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Oyun & Tahta Tercihleri */}
          <div className="space-y-3 pt-1 border-t border-slate-800/80">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-medium text-slate-100">Tahta Koordinatları</div>
                <div className="text-[11px] text-slate-400">Kenarlarda a–h ve 1–8 işaretleri</div>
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
                <div className="font-medium text-slate-100">Yasal Hamle İpuçları</div>
                <div className="text-[11px] text-slate-400">
                  Taş seçince gidilebilecek kareleri göster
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
                <Focus className="w-4 h-4 text-[#e5a93c] shrink-0" />
                <div>
                  <div className="font-medium text-slate-100">Zen Modu (Z)</div>
                  <div className="text-[11px] text-slate-400">
                    Maç sırasında sohbet ve yan panelleri gizle
                  </div>
                </div>
              </div>
              <Switch
                checked={settings.zenMode}
                onClick={() => onChange({ ...settings, zenMode: !settings.zenMode })}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-medium text-slate-100">Premove Oto-Vezir</div>
                <div className="text-[11px] text-slate-400">
                  Premove terfisinde sormadan Vezir çıkar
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
                <ShieldCheck className="w-4 h-4 text-[#e5a93c] shrink-0" />
                <div>
                  <div className="font-medium text-slate-100">Terk Etme Onayı</div>
                  <div className="text-[11px] text-slate-400">
                    Yanlışlıkla basmayı önlemek için çift onay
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
          <div className="space-y-2 pt-1 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-100">Stockfish Analiz Derinliği</span>
              <span className="text-xs text-[#e5a93c] font-mono">
                Depth {settings.analysisDepth}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { depth: 10, label: 'Hızlı (10)' },
                { depth: 12, label: 'Dengeli (12)' },
                { depth: 14, label: 'Derin (14)' },
              ].map((opt) => (
                <button
                  key={opt.depth}
                  onClick={() => onChange({ ...settings, analysisDepth: opt.depth })}
                  className={`py-1.5 rounded-lg text-xs font-medium border ${
                    settings.analysisDepth === opt.depth
                      ? 'bg-[#2ea06b]/20 border-[#2ea06b] text-emerald-300'
                      : 'bg-[#0b0e11] border-slate-800 text-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
