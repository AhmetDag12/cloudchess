import { ExternalLink, LogOut } from 'lucide-react';
import type { UserProfile } from '../../../../shared/protocol';
import { useI18n } from '../../i18n';
import type { LichessSession } from '../../lichess/auth';
import { TitleBadge } from '../TitleBadge';
import { toKnownTitle } from './presets';

export interface LichessAccountCardProps {
  session: LichessSession;
  lichessHost: string;
  cloudProfile?: UserProfile | null;
  linkStatus: 'idle' | 'linking' | 'linked' | 'mismatch' | 'error';
  linkError: string | null;
  hasOnLink: boolean;
  hasOnUnlink: boolean;
  onLink: () => void;
  onUnlink: () => void;
  onDisconnect: () => void;
}

export function LichessAccountCard({
  session,
  lichessHost,
  cloudProfile,
  linkStatus,
  linkError,
  hasOnLink,
  hasOnUnlink,
  onLink,
  onUnlink,
  onDisconnect,
}: LichessAccountCardProps) {
  const { t, lang } = useI18n();
  const acct = session.account;
  const ratingChips = [
    { label: 'Rapid', r: acct.perfs?.rapid?.rating },
    { label: 'Blitz', r: acct.perfs?.blitz?.rating },
    { label: lang === 'en' ? 'Classical' : 'Klasik', r: acct.perfs?.classical?.rating },
    { label: 'Bullet', r: acct.perfs?.bullet?.rating },
  ].filter((x) => typeof x.r === 'number');

  return (
    <section className="kart p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <TitleBadge title={toKnownTitle(acct.title)} />
          <span className="text-base font-extrabold text-metin truncate">{acct.username}</span>
          <span className="px-2 py-0.5 rounded-full bg-yuzey-2 border border-cizgi text-[10px] font-mono text-metin-soluk">
            {session.authMethod === 'oauth'
              ? t('lichess.authMethodOAuth')
              : t('lichess.authMethodPat')}
          </span>
        </div>
        {ratingChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {ratingChips.map((chip) => (
              <span
                key={chip.label}
                className="px-2 py-0.5 rounded-md bg-zemin border border-cizgi text-[11px] font-mono tabular"
              >
                <span className="text-metin-soluk">{chip.label}: </span>
                <span className="font-bold text-metin">{chip.r}</span>
              </span>
            ))}
          </div>
        )}

        {/* CloudChess ELO sync indicator */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
          {!cloudProfile ? (
            <span className="px-2 py-0.5 rounded-md bg-zemin border border-cizgi text-metin-soluk">
              {t('lichess.eloSyncGuest')}
            </span>
          ) : linkStatus === 'linked' ? (
            <>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-ana/10 border border-ana/35 text-ana font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-ana" />
                <span>
                  {t('lichess.eloUpdated')}:{' '}
                  <strong className="font-mono tabular">{cloudProfile.rating.rating}</strong> •{' '}
                  {t('lichess.eloSyncActive')}
                </span>
              </span>
              {hasOnUnlink && (
                <button
                  type="button"
                  onClick={onUnlink}
                  className="text-metin-soluk hover:text-tehlike underline-offset-2 hover:underline transition-colors"
                >
                  {t('lichess.eloSyncUnlink')}
                </button>
              )}
            </>
          ) : linkStatus === 'linking' ? (
            <span className="px-2.5 py-0.5 rounded-full bg-yuzey-2 border border-cizgi text-metin-soluk animate-pulse">
              {t('lichess.eloSyncLinking')}
            </span>
          ) : linkStatus === 'mismatch' ? (
            <div className="inline-flex flex-wrap items-center gap-2 px-2.5 py-1 rounded-lg bg-safran/10 border border-safran/35 text-safran">
              <span>
                {t('lichess.eloSyncMismatch')}
                {cloudProfile.lichessUsername ? ` (${cloudProfile.lichessUsername})` : ''}
              </span>
              {hasOnLink && (
                <button
                  type="button"
                  onClick={onLink}
                  className="px-2 py-0.5 rounded bg-safran text-safran-ustu font-bold hover:opacity-95"
                >
                  {t('lichess.eloSyncSwitch')}
                </button>
              )}
            </div>
          ) : linkStatus === 'error' ? (
            <div className="inline-flex flex-wrap items-center gap-2 px-2.5 py-1 rounded-lg bg-tehlike/10 border border-tehlike/35 text-tehlike">
              <span>{linkError || t('lichess.eloSkipDefault')}</span>
              {hasOnLink && (
                <button
                  type="button"
                  onClick={onLink}
                  className="px-2 py-0.5 rounded bg-tehlike/20 hover:bg-tehlike/30 font-semibold"
                >
                  {t('lichess.eloSyncRetry')}
                </button>
              )}
            </div>
          ) : (
            hasOnLink && (
              <button
                type="button"
                onClick={onLink}
                className="px-2.5 py-0.5 rounded-full bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin font-medium transition-colors"
              >
                {t('lichess.eloSyncLink')}
              </button>
            )
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <a
          href={`${lichessHost}/@/${encodeURIComponent(acct.username)}`}
          target="_blank"
          rel="noreferrer"
          className="btn-tok btn-ikincil h-8 px-3 text-xs inline-flex items-center gap-1.5"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          {t('lichess.openProfile')}
        </a>
        <button
          type="button"
          onClick={onDisconnect}
          className="btn-tok btn-ikincil h-8 px-3 text-xs inline-flex items-center gap-1.5 text-tehlike"
        >
          <LogOut className="w-3.5 h-3.5" />
          {t('lichess.disconnect')}
        </button>
      </div>
    </section>
  );
}
