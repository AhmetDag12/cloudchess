import { PageHeader } from '../ui/PageHeader';
import type { Dispatch, SetStateAction } from 'react';
import { ArrowLeft, Settings, X } from 'lucide-react';
import type { UserProfile } from '../../../../shared/protocol';
import { useI18n } from '../../i18n';
import type { LichessSession } from '../../lichess/auth';
import type {
  LichessChallengeInfo,
  LichessNowPlaying,
  LichessRecentGame,
} from '../../lichess/boardApi';
import { StudioMenuIcon } from '../MenuIcons';
import { LichessAccountCard } from './LichessAccountCard';
import { LichessChallengesSection } from './LichessChallengesSection';
import { LichessLobbyPanels } from './LichessLobbyPanels';
import { LichessRecentGamesCard } from './LichessRecentGamesCard';

export interface LichessConnectedLobbyViewProps {
  session: LichessSession;
  lichessHost: string;
  streamConnected: boolean;
  errorMsg: string | null;
  onClearError: () => void;
  infoMsg: string | null;
  onClearInfo: () => void;
  cloudProfile?: UserProfile | null;
  linkStatus: 'idle' | 'linking' | 'linked' | 'mismatch' | 'error';
  linkError: string | null;
  hasOnLink: boolean;
  hasOnUnlink: boolean;
  onLink: () => void;
  onUnlink: () => void;
  onDisconnect: () => void;
  nowPlaying: LichessNowPlaying[];
  incomingChallenges: LichessChallengeInfo[];
  outgoingChallenges: LichessChallengeInfo[];
  onResumeGame: (id: string) => void;
  onAcceptChallenge: (id: string) => void;
  onDeclineChallenge: (id: string) => void;
  onCancelChallenge: (id: string) => void;
  seeking: boolean;
  seekPresetKey: string;
  seekRated: boolean;
  seekColor: 'random' | 'white' | 'black';
  setSeekPresetKey: (val: string) => void;
  setSeekRated: Dispatch<SetStateAction<boolean>>;
  setSeekColor: (val: 'random' | 'white' | 'black') => void;
  onToggleSeek: () => void;
  sideTab: 'challenge' | 'ai';
  setSideTab: (tab: 'challenge' | 'ai') => void;
  targetUser: string;
  challengePresetKey: string;
  challengeRated: boolean;
  challengeColor: 'random' | 'white' | 'black';
  sendingChallenge: boolean;
  setTargetUser: (val: string) => void;
  setChallengePresetKey: (val: string) => void;
  setChallengeRated: Dispatch<SetStateAction<boolean>>;
  setChallengeColor: (val: 'random' | 'white' | 'black') => void;
  onSendChallenge: (e: React.FormEvent) => void;
  aiLevel: number;
  aiPresetKey: string;
  aiColor: 'random' | 'white' | 'black';
  startingAi: boolean;
  setAiLevel: (lvl: number) => void;
  setAiPresetKey: (val: string) => void;
  setAiColor: (val: 'random' | 'white' | 'black') => void;
  onStartAi: () => void;
  recentGames: LichessRecentGame[];
  loadingRecent: boolean;
  onRefreshRecent: () => void;
  onOpenRecentAnalysis: (g: LichessRecentGame) => void;
  onBack: () => void;
  onOpenSettings: () => void;
}

export function LichessConnectedLobbyView(p: LichessConnectedLobbyViewProps) {
  const { t } = useI18n();
  const acct = p.session.account;

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      <header className="flex items-center justify-between px-3 sm:px-5 py-2.5 border-b border-cizgi bg-yuzey">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={p.onBack}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={t('bot.backToLobby')}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <StudioMenuIcon name="lichess" className="w-4 h-4 text-safran shrink-0" />
            <PageHeader className="truncate" title={t('lichess.title')} />
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
              p.streamConnected
                ? 'bg-ana/10 border-ana/30 text-ana'
                : 'bg-yuzey-2 border-cizgi text-metin-soluk'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                p.streamConnected ? 'bg-ana animate-pulse' : 'bg-metin-soluk'
              }`}
            />
            {p.streamConnected ? t('lichess.streamLive') : t('lichess.streamConnecting')}
          </span>
        </div>

        <button
          type="button"
          onClick={p.onOpenSettings}
          className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
          aria-label={t('nav.settings')}
        >
          <Settings className="w-4 h-4" />
        </button>
      </header>

      <main className="connected-lobby max-w-6xl w-full mx-auto px-3 sm:px-5 py-5 space-y-4">
        {p.errorMsg && (
          <div
            role="alert"
            className="px-3.5 py-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike flex items-center justify-between gap-2"
          >
            <span>{p.errorMsg}</span>
            <button type="button" onClick={p.onClearError}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {p.infoMsg && (
          <div className="px-3.5 py-2.5 rounded-xl bg-ana/15 border border-ana/40 text-xs text-ana flex items-center justify-between gap-2">
            <span>{p.infoMsg}</span>
            <button type="button" onClick={p.onClearInfo}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <LichessChallengesSection
          nowPlaying={p.nowPlaying}
          incomingChallenges={p.incomingChallenges}
          outgoingChallenges={p.outgoingChallenges}
          onResumeGame={p.onResumeGame}
          onAcceptChallenge={p.onAcceptChallenge}
          onDeclineChallenge={p.onDeclineChallenge}
          onCancelChallenge={p.onCancelChallenge}
        />

        <LichessAccountCard
          session={p.session}
          lichessHost={p.lichessHost}
          cloudProfile={p.cloudProfile}
          linkStatus={p.linkStatus}
          linkError={p.linkError}
          hasOnLink={p.hasOnLink}
          hasOnUnlink={p.hasOnUnlink}
          onLink={p.onLink}
          onUnlink={p.onUnlink}
          onDisconnect={p.onDisconnect}
        />

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <LichessLobbyPanels
            seeking={p.seeking}
            streamConnected={p.streamConnected}
            seekPresetKey={p.seekPresetKey}
            seekRated={p.seekRated}
            seekColor={p.seekColor}
            setSeekPresetKey={p.setSeekPresetKey}
            setSeekRated={p.setSeekRated}
            setSeekColor={p.setSeekColor}
            onToggleSeek={p.onToggleSeek}
            sideTab={p.sideTab}
            setSideTab={p.setSideTab}
            targetUser={p.targetUser}
            challengePresetKey={p.challengePresetKey}
            challengeRated={p.challengeRated}
            challengeColor={p.challengeColor}
            sendingChallenge={p.sendingChallenge}
            setTargetUser={p.setTargetUser}
            setChallengePresetKey={p.setChallengePresetKey}
            setChallengeRated={p.setChallengeRated}
            setChallengeColor={p.setChallengeColor}
            onSendChallenge={p.onSendChallenge}
            aiLevel={p.aiLevel}
            aiPresetKey={p.aiPresetKey}
            aiColor={p.aiColor}
            startingAi={p.startingAi}
            setAiLevel={p.setAiLevel}
            setAiPresetKey={p.setAiPresetKey}
            setAiColor={p.setAiColor}
            onStartAi={p.onStartAi}
          />
          <LichessRecentGamesCard
            recentGames={p.recentGames}
            accountId={acct.id}
            loadingRecent={p.loadingRecent}
            onRefresh={p.onRefreshRecent}
            onOpenAnalysis={p.onOpenRecentAnalysis}
          />
        </section>
      </main>
    </div>
  );
}
