import { Trophy, X } from 'lucide-react';
import type { ClubSummary, TournamentFormat } from '../../../../shared/protocol';
import { uiText } from '../../i18n/language.ts';
import { TOURNAMENT_TIME_PRESETS } from './helpers';

interface TournamentCreateModalProps {
  clubId?: string;
  onClearClubId: () => void;
  clubs?: ClubSummary[];
  teamClubIds: string[];
  onToggleTeamClub: (clubId: string) => void;
  teamLeadersCount: number;
  onTeamLeadersCountChange: (v: number) => void;
  allowBerserk: boolean;
  onAllowBerserkChange: (v: boolean) => void;
  createError: string | null;
  busyAction: boolean;
  nameInput: string;
  onNameChange: (v: string) => void;
  descInput: string;
  onDescChange: (v: string) => void;
  format: TournamentFormat;
  onFormatChange: (v: TournamentFormat) => void;
  totalRounds: number;
  onTotalRoundsChange: (v: number) => void;
  durationMinutes: number;
  onDurationMinutesChange: (v: number) => void;
  timePresetKey: string;
  onTimePresetKeyChange: (v: string) => void;
  startDelayMinutes: number;
  onStartDelayMinutesChange: (v: number) => void;
  maxPlayers: number;
  onMaxPlayersChange: (v: number) => void;
  rated: boolean;
  onRatedChange: (v: boolean) => void;
  passwordInput: string;
  onPasswordChange: (v: string) => void;
  formatLabel: string;
  swissLabel: string;
  roundsLabel: string;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export function TournamentCreateModal({
  clubId,
  onClearClubId,
  clubs = [],
  teamClubIds,
  onToggleTeamClub,
  teamLeadersCount,
  onTeamLeadersCountChange,
  allowBerserk,
  onAllowBerserkChange,
  createError,
  busyAction,
  nameInput,
  onNameChange,
  descInput,
  onDescChange,
  format,
  onFormatChange,
  totalRounds,
  onTotalRoundsChange,
  durationMinutes,
  onDurationMinutesChange,
  timePresetKey,
  onTimePresetKeyChange,
  startDelayMinutes,
  onStartDelayMinutesChange,
  maxPlayers,
  onMaxPlayersChange,
  rated,
  onRatedChange,
  passwordInput,
  onPasswordChange,
  formatLabel,
  swissLabel,
  roundsLabel,
  onSubmit,
  onClose,
}: TournamentCreateModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={uiText('Yeni Turnuva Oluştur', 'New tournament')}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={onSubmit}
        className="w-full max-w-md bg-yuzey border border-cizgi rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-metin flex items-center gap-2">
            <Trophy className="w-4 h-4 text-ana" /> {uiText('Turnuva Oluştur', 'Create tournament')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={uiText('Kapat', 'Close')}
            className="p-1 rounded-lg text-metin-soluk hover:text-metin"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {clubId && (
          <div className="px-3 py-2 rounded-xl bg-ana/10 border border-ana/35 text-xs text-ana font-medium flex items-center justify-between">
            <span>
              {uiText(
                'Seçili kulüp için kulüp turnuvası açılıyor.',
                'Creating a tournament for the selected club.'
              )}
            </span>
            <button type="button" onClick={onClearClubId} className="underline text-[11px]">
              {uiText('Kaldır', 'Remove')}
            </button>
          </div>
        )}

        {createError && (
          <div className="p-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike">
            {createError}
          </div>
        )}

        <div className="space-y-1">
          <label className="text-xs font-semibold text-metin">
            {uiText('Turnuva Adı *', 'Tournament name *')}
          </label>
          <input
            type="text"
            required
            minLength={3}
            maxLength={60}
            value={nameInput}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder={uiText('Örn: Akşam 3+2 Arena', 'e.g. Evening 3+2 Arena')}
            className="w-full px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-metin">
            {uiText('Açıklama (İsteğe bağlı)', 'Description (optional)')}
          </label>
          <input
            type="text"
            maxLength={200}
            value={descInput}
            onChange={(e) => onDescChange(e.target.value)}
            placeholder={uiText('Kısa turnuva notu...', 'Short description…')}
            className="w-full px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1 col-span-2">
            <label className="text-xs font-semibold text-metin">{formatLabel}</label>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => onFormatChange('arena')}
                className={`py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  format === 'arena'
                    ? 'bg-ana text-ana-ustu border-ana'
                    : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                }`}
              >
                Arena
              </button>
              <button
                type="button"
                onClick={() => onFormatChange('swiss')}
                className={`py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  format === 'swiss'
                    ? 'bg-safran text-safran-ustu border-safran'
                    : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                }`}
              >
                {swissLabel}
              </button>
              <button
                type="button"
                onClick={() => onFormatChange('team_battle')}
                className={`py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  format === 'team_battle'
                    ? 'bg-ana text-ana-ustu border-ana'
                    : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                }`}
              >
                {uiText('Takım Savaşı', 'Team Battle')}
              </button>
            </div>
          </div>

          {format === 'team_battle' && (
            <div className="col-span-2 space-y-2 p-3 rounded-xl bg-zemin border border-cizgi">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-metin">
                  {uiText('Yarışan Kulüpler (en az 2)', 'Competing Clubs (min 2)')}
                </span>
                <select
                  value={teamLeadersCount}
                  onChange={(e) => onTeamLeadersCountChange(Number(e.target.value))}
                  aria-label={uiText('Sayılan lider sayısı', 'Counted leaders')}
                  className="px-2 py-1 rounded-lg bg-yuzey border border-cizgi text-[11px] text-metin"
                >
                  {[3, 4, 5, 8].map((n) => (
                    <option key={n} value={n}>
                      {uiText(`İlk ${n} lider`, `Top ${n}`)}
                    </option>
                  ))}
                </select>
              </div>
              {clubs.length === 0 ? (
                <p className="text-[11px] text-metin-soluk">
                  {uiText('Henüz kulüp bulunmuyor.', 'No clubs available yet.')}
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {clubs.map((c) => {
                    const checked = teamClubIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => onToggleTeamClub(c.id)}
                        className={`px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                          checked
                            ? 'bg-ana/15 border-ana text-ana'
                            : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                        }`}
                      >
                        [{c.tag}] {c.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {format === 'swiss' ? (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-metin">{roundsLabel}</label>
              <select
                value={totalRounds}
                onChange={(e) => onTotalRoundsChange(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
              >
                {[3, 4, 5, 7].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-metin">
                {uiText('Turnuva Süresi', 'Duration')}
              </label>
              <select
                value={durationMinutes}
                onChange={(e) => onDurationMinutesChange(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
              >
                {[15, 30, 45, 60, 90].map((d) => (
                  <option key={d} value={d}>
                    {d} {uiText('dakika', 'minutes')}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-metin">
              {uiText('Tempo', 'Time control')}
            </label>
            <select
              value={timePresetKey}
              onChange={(e) => onTimePresetKeyChange(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
            >
              {TOURNAMENT_TIME_PRESETS.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-metin">
              {uiText('Başlangıç', 'Start time')}
            </label>
            <select
              value={startDelayMinutes}
              onChange={(e) => onStartDelayMinutesChange(Number(e.target.value))}
              className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
            >
              <option value={0}>{uiText('Hemen Başlat (0 dk)', 'Start now')}</option>
              <option value={2}>{uiText('2 dakika sonra', 'In 2 minutes')}</option>
              <option value={5}>{uiText('5 dakika sonra', 'In 5 minutes')}</option>
              <option value={15}>{uiText('15 dakika sonra', 'In 15 minutes')}</option>
              <option value={30}>{uiText('30 dakika sonra', 'In 30 minutes')}</option>
              <option value={60}>{uiText('60 dakika sonra', 'In 60 minutes')}</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-metin">
              {uiText('Maks. Oyuncu', 'Player limit')}
            </label>
            <select
              value={maxPlayers}
              onChange={(e) => onMaxPlayersChange(Number(e.target.value))}
              className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
            >
              {[8, 16, 32, 64].map((n) => (
                <option key={n} value={n}>
                  {n} {uiText('oyuncu', 'players')}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          <div className="space-y-1.5">
            <label className="flex items-center gap-2 text-xs font-semibold text-metin cursor-pointer">
              <input
                type="checkbox"
                checked={rated}
                onChange={(e) => onRatedChange(e.target.checked)}
                className="accent-[var(--ana)] w-4 h-4"
              />
              {uiText('Puanlı Turnuva (ELO Etkili)', 'Rated tournament (affects rating)')}
            </label>
            {format !== 'swiss' && (
              <label className="flex items-center gap-2 text-xs font-semibold text-safran cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowBerserk}
                  onChange={(e) => onAllowBerserkChange(e.target.checked)}
                  className="accent-[var(--safran)] w-4 h-4"
                />
                {uiText('⚡ Berserk izni (+1 puan)', '⚡ Allow Berserk (+1 pt)')}
              </label>
            )}
          </div>

          <input
            type="password"
            value={passwordInput}
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder={uiText('Şifre (isteğe bağlı)', 'Password (optional)')}
            className="w-full px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-yuzey-2 border border-cizgi text-xs font-semibold text-metin"
          >
            {uiText('Vazgeç', 'Cancel')}
          </button>
          <button
            type="submit"
            disabled={busyAction}
            className="btn-tok btn-tok-ana text-xs py-2 px-4 disabled:opacity-50"
          >
            {busyAction
              ? uiText('Oluşturuluyor...', 'Creating…')
              : uiText('Oluştur ve Katıl', 'Create and join')}
          </button>
        </div>
      </form>
    </div>
  );
}
