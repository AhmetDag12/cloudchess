import { PageHeader } from '../ui/PageHeader';
import { CategoryIntro } from '../CategoryIntro';
import { ArrowLeft, ExternalLink, KeyRound, Settings, ShieldCheck, Swords, X } from 'lucide-react';
import { useI18n } from '../../i18n';
import { LICHESS_PERSONAL_TOKEN_URL, startLichessOAuth } from '../../lichess/auth';
import { StudioMenuIcon } from '../MenuIcons';

interface LichessConnectScreenProps {
  errorMsg: string | null;
  onDismissError: () => void;
  onSetError: (msg: string) => void;
  patInput: string;
  onPatInputChange: (v: string) => void;
  patLoading: boolean;
  onPatSubmit: (e: React.FormEvent) => void;
  onBack: () => void;
  onOpenSettings: () => void;
}

export function LichessConnectScreen({
  errorMsg,
  onDismissError,
  onSetError,
  patInput,
  onPatInputChange,
  patLoading,
  onPatSubmit,
  onBack,
  onOpenSettings,
}: LichessConnectScreenProps) {
  const { t, lang } = useI18n();

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      <header className="flex items-center justify-between px-3 sm:px-5 py-2.5 border-b border-cizgi bg-yuzey">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={t('bot.backToLobby')}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <StudioMenuIcon name="lichess" className="w-4 h-4 text-safran shrink-0" />
            <PageHeader className="truncate" title={t('lichess.title')} />
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
          aria-label={t('nav.settings')}
        >
          <Settings className="w-4 h-4" />
        </button>
      </header>

      <main className="connect-page max-w-4xl w-full mx-auto px-3 sm:px-5 py-6 space-y-4">
        {errorMsg && (
          <div
            role="alert"
            className="px-3.5 py-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike flex items-center justify-between gap-2"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={onDismissError}
              className="p-0.5 hover:opacity-75"
              aria-label={lang === 'en' ? 'Close' : 'Kapat'}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <section className="kart connect-card">
          <CategoryIntro scene="knight" label={t('lichess.connectEyebrow')} heading={t('lichess.connectIntroTitle')}/>
          {import.meta.env.MODE === 'android' ?
            <p>{lang === 'en' ? 'Use a personal Lichess token to connect on Android.' : 'Android’de bağlanmak için kişisel Lichess anahtarını kullan.'}</p>
            : <><p>{t('lichess.connectIntroDesc')}</p>
          <button
            type="button"
            onClick={() =>
              startLichessOAuth().catch(() =>
                onSetError(
                  lang === 'en'
                    ? 'Enable tab storage and try again.'
                    : 'Sekme depolamasına izin verip tekrar dene.'
                )
              )
            }
            className="btn-tok btn-tok-ana w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm"
          >
            <StudioMenuIcon name="lichess" active className="w-4 h-4 shrink-0" />
            {t('lichess.connectOAuth')}
          </button></>}

          <ul className="space-y-2 text-xs text-metin-soluk">
            <li className="flex items-start gap-2">
              <Swords className="w-4 h-4 text-ana shrink-0 mt-0.5" />
              <span>{t('lichess.featPool')}</span>
            </li>
            <li className="flex items-start gap-2">
              <KeyRound className="w-4 h-4 text-ana shrink-0 mt-0.5" />
              <span>{t('lichess.featDirect')}</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-safran shrink-0 mt-0.5" />
              <span>{t('lichess.featFairPlay')}</span>
            </li>
          </ul>

          <details open={import.meta.env.MODE === 'android' || undefined} className="pt-2 border-t border-cizgi">
            <summary className="text-xs font-semibold text-metin-soluk hover:text-metin cursor-pointer select-none inline-flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              {t('lichess.tokenSummary')}
            </summary>
            <form onSubmit={onPatSubmit} className="mt-3 space-y-2.5">
              <p className="text-[11px] text-metin-soluk leading-snug">
                {t('lichess.tokenHint')}{' '}
                <a
                  href={LICHESS_PERSONAL_TOKEN_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="text-ana hover:underline inline-flex items-center gap-1 font-medium"
                >
                  {t('lichess.tokenCreateLink')}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="password"
                  value={patInput}
                  onChange={(e) => onPatInputChange(e.target.value)}
                  aria-label={t('lichess.tokenSummary')}
                  placeholder={t('lichess.tokenPlaceholder')}
                  autoComplete="off"
                  className="flex-1 h-9 px-3 rounded-lg bg-zemin border border-cizgi text-xs font-mono text-metin placeholder:text-metin-soluk focus:outline-none focus:border-ana"
                />
                <button
                  type="submit"
                  disabled={patLoading || !patInput.trim()}
                  className="btn-tok btn-ikincil h-9 px-4 text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  {t('lichess.tokenConnect')}
                </button>
              </div>
            </form>
          </details>
        </section>
      </main>
    </div>
  );
}
