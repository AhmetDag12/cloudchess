import { Clock, Search, Swords } from 'lucide-react';
import { useI18n } from '../../i18n';
import { StudioMenuIcon } from '../MenuIcons';
import { AI_PRESETS, CHALLENGE_PRESETS, POOL_PRESETS } from './presets';

interface LichessLobbyPanelsProps {
  seeking: boolean;
  streamConnected: boolean;
  seekPresetKey: string;
  seekRated: boolean;
  seekColor: 'random' | 'white' | 'black';
  setSeekPresetKey: (key: string) => void;
  setSeekRated: React.Dispatch<React.SetStateAction<boolean>>;
  setSeekColor: (color: 'random' | 'white' | 'black') => void;
  onToggleSeek: () => void;

  sideTab: 'challenge' | 'ai';
  setSideTab: (tab: 'challenge' | 'ai') => void;

  targetUser: string;
  challengePresetKey: string;
  challengeRated: boolean;
  challengeColor: 'random' | 'white' | 'black';
  sendingChallenge: boolean;
  setTargetUser: (val: string) => void;
  setChallengePresetKey: (key: string) => void;
  setChallengeRated: React.Dispatch<React.SetStateAction<boolean>>;
  setChallengeColor: (color: 'random' | 'white' | 'black') => void;
  onSendChallenge: (e: React.FormEvent) => void;

  aiLevel: number;
  aiPresetKey: string;
  aiColor: 'random' | 'white' | 'black';
  startingAi: boolean;
  setAiLevel: (level: number) => void;
  setAiPresetKey: (key: string) => void;
  setAiColor: (color: 'random' | 'white' | 'black') => void;
  onStartAi: () => void;
}

export function LichessLobbyPanels({
  seeking,
  streamConnected,
  seekPresetKey,
  seekRated,
  seekColor,
  setSeekPresetKey,
  setSeekRated,
  setSeekColor,
  onToggleSeek,
  sideTab,
  setSideTab,
  targetUser,
  challengePresetKey,
  challengeRated,
  challengeColor,
  sendingChallenge,
  setTargetUser,
  setChallengePresetKey,
  setChallengeRated,
  setChallengeColor,
  onSendChallenge,
  aiLevel,
  aiPresetKey,
  aiColor,
  startingAi,
  setAiLevel,
  setAiPresetKey,
  setAiColor,
  onStartAi,
}: LichessLobbyPanelsProps) {
  const { t, lang } = useI18n();

  return (
    <div className="lg:col-span-7 space-y-4">
      <div className="kart p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-metin inline-flex items-center gap-1.5">
            <Search className="w-4 h-4 text-ana" />
            {t('lichess.seekTitle')}
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-yuzey-2 text-metin-soluk">
            Rapid • Classical • Daily
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {POOL_PRESETS.map((p) => {
            const selected = seekPresetKey === p.key;
            return (
              <button
                key={p.key}
                type="button"
                disabled={seeking}
                onClick={() => setSeekPresetKey(p.key)}
                className={`py-2 px-1 rounded-xl border text-center transition-colors disabled:opacity-60 ${
                  selected
                    ? 'bg-ana/15 border-ana text-metin font-bold'
                    : 'bg-zemin border-cizgi hover:border-ana/40 text-metin-soluk'
                }`}
              >
                <div className="text-xs font-mono">{lang === 'en' ? p.labelEn : p.label}</div>
                <div className="text-[10px] opacity-80">
                  {lang === 'en' ? p.speedEn : p.speed}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            disabled={seeking}
            onClick={() => setSeekRated((r) => !r)}
            className={`h-8 px-2.5 rounded-lg border font-semibold transition-colors ${
              seekRated
                ? 'bg-ana/15 border-ana text-ana'
                : 'bg-zemin border-cizgi text-metin-soluk'
            }`}
          >
            {seekRated ? t('lichess.rated') : t('lichess.casual')}
          </button>

          <select
            value={seekColor}
            disabled={seeking}
            onChange={(e) => setSeekColor(e.target.value as 'random' | 'white' | 'black')}
            className="h-8 px-2.5 rounded-lg bg-zemin border border-cizgi text-metin font-medium"
          >
            <option value="random">{t('lobby.random')}</option>
            <option value="white">{t('lobby.white')}</option>
            <option value="black">{t('lobby.black')}</option>
          </select>
        </div>

        <p className="text-[11px] text-metin-soluk leading-snug">{t('lichess.seekRuleNote')}</p>

        <button
          type="button"
          disabled={!seeking && !streamConnected}
          onClick={onToggleSeek}
          className={`btn-tok w-full inline-flex items-center justify-center gap-2 text-sm ${
            seeking ? 'btn-tehlike' : 'btn-tok-ana'
          }`}
        >
          <Clock className="w-4 h-4" />
          {seeking ? t('lichess.seekSearching') : t('lichess.seekStart')}
        </button>
      </div>

      <div className="kart overflow-hidden">
        <div className="grid grid-cols-2 border-b border-cizgi bg-yuzey-2/60">
          <button
            type="button"
            onClick={() => setSideTab('challenge')}
            className={`py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
              sideTab === 'challenge'
                ? 'bg-yuzey text-ana border-b-2 border-ana'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            {t('lichess.directTab')}
          </button>
          <button
            type="button"
            onClick={() => setSideTab('ai')}
            className={`py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
              sideTab === 'ai'
                ? 'bg-yuzey text-ana border-b-2 border-ana'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <StudioMenuIcon name="bot" className="w-3.5 h-3.5 shrink-0" />
            {t('lichess.aiTab')}
          </button>
        </div>

        {sideTab === 'challenge' ? (
          <form onSubmit={onSendChallenge} className="p-4 space-y-3">
            <div>
              <label
                htmlFor="lichess-target-user"
                className="block text-[11px] font-semibold text-metin-soluk mb-1"
              >
                {t('lichess.challengeUsername')}
              </label>
              <input
                id="lichess-target-user"
                type="text"
                value={targetUser}
                onChange={(e) => setTargetUser(e.target.value)}
                placeholder={t('lichess.challengeUsernamePlaceholder')}
                className="w-full h-9 px-3 rounded-lg bg-zemin border border-cizgi text-xs text-metin placeholder:text-metin-soluk focus:outline-none focus:border-ana"
              />
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {CHALLENGE_PRESETS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setChallengePresetKey(p.key)}
                  className={`py-1.5 rounded-lg border text-xs font-mono transition-colors ${
                    challengePresetKey === p.key
                      ? 'bg-ana/15 border-ana text-metin font-bold'
                      : 'bg-zemin border-cizgi text-metin-soluk'
                  }`}
                >
                  {lang === 'en' ? p.labelEn : p.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setChallengeRated((r) => !r)}
                className={`h-8 px-2 rounded-lg border font-semibold ${
                  challengeRated
                    ? 'bg-ana/15 border-ana text-ana'
                    : 'bg-zemin border-cizgi text-metin-soluk'
                }`}
              >
                {challengeRated ? t('lichess.rated') : t('lichess.casual')}
              </button>
              <select
                value={challengeColor}
                onChange={(e) =>
                  setChallengeColor(e.target.value as 'random' | 'white' | 'black')
                }
                className="h-8 px-2 rounded-lg bg-zemin border border-cizgi text-metin"
              >
                <option value="random">{t('lobby.random')}</option>
                <option value="white">{t('lobby.white')}</option>
                <option value="black">{t('lobby.black')}</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={sendingChallenge || !targetUser.trim()}
              className="btn-tok btn-ikincil w-full text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Swords className="w-3.5 h-3.5" />
              {t('lichess.sendChallenge')}
            </button>
          </form>
        ) : (
          <div className="p-4 space-y-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-metin-soluk">
                {t('lichess.aiLevel')}: <span className="text-metin font-bold">{aiLevel}</span>
              </div>
              <div className="grid grid-cols-8 gap-1">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setAiLevel(lvl)}
                    className={`py-1.5 rounded-lg border text-xs font-mono font-bold transition-colors ${
                      aiLevel === lvl
                        ? 'bg-ana text-ana-ustu border-ana'
                        : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {AI_PRESETS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setAiPresetKey(p.key)}
                  className={`py-1.5 rounded-lg border text-xs font-mono transition-colors ${
                    aiPresetKey === p.key
                      ? 'bg-ana/15 border-ana text-metin font-bold'
                      : 'bg-zemin border-cizgi text-metin-soluk'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 text-xs">
              <select
                value={aiColor}
                onChange={(e) => setAiColor(e.target.value as 'random' | 'white' | 'black')}
                className="h-8 px-2 rounded-lg bg-zemin border border-cizgi text-metin"
              >
                <option value="random">{t('lobby.random')}</option>
                <option value="white">{t('lobby.white')}</option>
                <option value="black">{t('lobby.black')}</option>
              </select>
            </div>

            <button
              type="button"
              disabled={startingAi}
              onClick={onStartAi}
              className="btn-tok btn-tok-ana w-full text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <StudioMenuIcon name="bot" active className="w-4 h-4 shrink-0" />
              {t('lichess.startAi')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
