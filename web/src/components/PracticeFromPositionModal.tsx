import { useMemo, useState } from 'react';
import { X, Swords, GraduationCap } from 'lucide-react';
import type { Color } from '../../../shared/protocol';
import { MAIA_BOTS, type BotPersonalityId } from '../engine/maia';
import { useI18n } from '../i18n';
import type { BotConfig } from './BotGameView';
import { ModalShell } from './ModalShell';

interface PracticeFromPositionModalProps {
  open: boolean;
  fen: string;
  initialColor?: Color;
  initialTitle?: string;
  onClose: () => void;
  onStart: (config: BotConfig) => void;
}

function getFenTurn(fen: string): Color {
  const parts = fen.trim().split(/\s+/);
  return parts[1] === 'b' ? 'b' : 'w';
}

export function PracticeFromPositionModal({
  open,
  fen,
  initialColor,
  initialTitle,
  onClose,
  onStart,
}: PracticeFromPositionModalProps) {
  const { lang } = useI18n();
  const en = lang === 'en';
  const sideToMove = useMemo(() => getFenTurn(fen), [fen]);

  const [colorChoice, setColorChoice] = useState<'turn' | 'w' | 'b'>(
    initialColor ? initialColor : 'turn'
  );
  const [engineKind, setEngineKind] = useState<'maia_preset' | 'maia_custom' | 'stockfish'>('maia_preset');
  const [botId, setBotId] = useState<BotPersonalityId>('mert');
  const [customElo, setCustomElo] = useState<number>(1500);
  const [stockfishLevel, setStockfishLevel] = useState<number>(4);
  const [mode, setMode] = useState<'match' | 'coach'>('coach');

  const resolvedColor: Color = colorChoice === 'turn' ? sideToMove : colorChoice;

  const handleConfirm = () => {
    const config: BotConfig = {
      botId,
      playerColor: resolvedColor,
      initialFen: fen,
      mode,
      engineType: engineKind === 'stockfish' ? 'stockfish' : 'maia',
      ...(engineKind === 'maia_custom' ? { customElo } : {}),
      ...(engineKind === 'stockfish' ? { stockfishLevel } : {}),
      ...(mode === 'coach' ? { coachEvalVisible: true, coachBlunderRetry: true } : {}),
    };
    onStart(config);
    onClose();
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      label={initialTitle || (en ? 'Practice from position' : 'Bu Konumdan Pratik Yap')}
      panelClassName="w-full max-w-md bg-yuzey border border-cizgi rounded-2xl overflow-hidden shadow-2xl"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi bg-yuzey-2">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-metin truncate">
            {initialTitle || (en ? 'Practice from position' : 'Bu Konumdan Pratik Yap')}
          </h2>
          <p className="text-[11px] text-metin-soluk truncate">
            {sideToMove === 'w'
              ? en
                ? 'White to move in position'
                : 'Konumda sıra Beyazda'
              : en
                ? 'Black to move in position'
                : 'Konumda sıra Siyahta'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-metin-soluk hover:text-metin hover:bg-zemin transition-colors"
          aria-label={en ? 'Close' : 'Kapat'}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Side selection */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold uppercase tracking-wide text-metin-soluk">
            {en ? 'Play as' : 'Oynayacağın taraf'}
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['turn', en ? `Side to move (${sideToMove === 'w' ? 'W' : 'B'})` : `Sırası gelen (${sideToMove === 'w' ? 'B' : 'S'})`],
                ['w', en ? 'White' : 'Beyaz'],
                ['b', en ? 'Black' : 'Siyah'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setColorChoice(val)}
                className={`px-2 py-2 rounded-xl text-xs font-medium border transition-colors ${
                  colorChoice === val
                    ? 'bg-ana/15 border-ana text-ana'
                    : 'bg-zemin border-cizgi text-metin hover:border-ana/40'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Mode selection */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold uppercase tracking-wide text-metin-soluk">
            {en ? 'Mode' : 'Mod'}
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setMode('coach')}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                mode === 'coach'
                  ? 'bg-ana/15 border-ana text-ana'
                  : 'bg-zemin border-cizgi text-metin hover:border-ana/40'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5 shrink-0" />
              <span>{en ? 'Coached training' : 'Koçlu antrenman'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('match')}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                mode === 'match'
                  ? 'bg-safran/15 border-safran text-safran'
                  : 'bg-zemin border-cizgi text-metin hover:border-safran/40'
              }`}
            >
              <Swords className="w-3.5 h-3.5 shrink-0" />
              <span>{en ? 'Normal game' : 'Normal maç'}</span>
            </button>
          </div>
          <p className="text-[11px] text-metin-soluk">
            {mode === 'coach'
              ? en
                ? 'Includes hints, optional eval bar, and blunder retry prompts.'
                : 'İpucu, isteğe bağlı değerlendirme çubuğu ve hata tekrarı içerir.'
              : en
                ? 'Play the position without engine assistance.'
                : 'Konumu motor yardımı olmadan oynarsınız.'}
          </p>
        </div>

        {/* Opponent selection */}
        <div className="space-y-2">
          <label className="text-[11px] font-semibold uppercase tracking-wide text-metin-soluk">
            {en ? 'Opponent' : 'Rakip'}
          </label>
          <div className="grid grid-cols-3 gap-1.5">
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
                onClick={() => setEngineKind(k)}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                  engineKind === k
                    ? 'bg-ana/15 border-ana text-ana'
                    : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {engineKind === 'maia_preset' && (
            <select
              value={botId}
              onChange={(e) => setBotId(e.target.value as BotPersonalityId)}
              className="w-full px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
            >
              {MAIA_BOTS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.elo}) — {en ? b.styleEn : b.styleLabel}
                </option>
              ))}
            </select>
          )}

          {engineKind === 'maia_custom' && (
            <div className="p-2.5 rounded-xl bg-zemin border border-cizgi space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-metin-soluk">{en ? 'Maia target Elo' : 'Maia hedef Elo'}</span>
                <span className="font-mono font-bold text-ana">{customElo}</span>
              </div>
              <input
                type="range"
                min={600}
                max={2600}
                step={50}
                value={customElo}
                onChange={(e) => setCustomElo(Number(e.target.value))}
                className="w-full accent-[var(--ana)]"
              />
            </div>
          )}

          {engineKind === 'stockfish' && (
            <div className="p-2.5 rounded-xl bg-zemin border border-cizgi space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-metin-soluk">{en ? 'Stockfish level' : 'Stockfish seviyesi'}</span>
                <span className="font-mono font-bold text-safran">
                  {en ? `Level ${stockfishLevel}` : `Seviye ${stockfishLevel}`}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={8}
                step={1}
                value={stockfishLevel}
                onChange={(e) => setStockfishLevel(Number(e.target.value))}
                className="w-full accent-[var(--safran)]"
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-xl border border-cizgi text-xs font-medium text-metin-soluk hover:text-metin hover:bg-yuzey-2 transition-colors"
          >
            {en ? 'Cancel' : 'İptal'}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-4 py-2 rounded-xl bg-ana text-ana-ustu text-xs font-bold hover:opacity-95 transition-opacity"
          >
            {en ? 'Start practice' : 'Pratiği başlat'}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
