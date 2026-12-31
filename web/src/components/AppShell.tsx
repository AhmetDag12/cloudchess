import { uiText } from '../i18n/language.ts';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../i18n';
import type { Tema } from '../storage/tema';
import { NavGlyph } from './NavGlyph';
import { type StudioIconName } from './MenuIcons';

export type AppNavSection =
  | 'play'
  | 'open'
  | 'lichess'
  | 'bot'
  | 'puzzles'
  | 'tournaments'
  | 'clubs'
  | 'leaderboard'
  | 'analysis'
  | 'coordinates'
  | 'insights'
  | 'openings'
  | 'lessons'
  | 'tv'
  | 'room';

interface AppShellProps {
  activeNav: AppNavSection;
  onNavigate: (section: Exclude<AppNavSection, 'room'>) => void;
  siteName?: string;
  openRoomsCount: number;
  onlineFriendsCount: number;
  pendingRequestsCount: number;
  activeTournamentsCount?: number;
  isAdmin: boolean;
  tema: Tema;
  zenMode?: boolean;
  hideMobileNav?: boolean;
  isStandalone?: boolean;
  showInstallBtn?: boolean;
  onOpenInstall?: () => void;
  onOpenFriends: () => void;
  onOpenHistory: () => void;
  onOpenAdmin?: () => void;
  onCycleTema: () => void;
  onOpenSettings: () => void;
  bannerSlot?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  activeNav,
  onNavigate,
  siteName = 'CloudChess',
  openRoomsCount,
  onlineFriendsCount,
  pendingRequestsCount,
  activeTournamentsCount = 0,
  isAdmin,
  tema,
  zenMode = false,
  hideMobileNav = false,
  isStandalone = false,
  showInstallBtn = false,
  onOpenInstall,
  onOpenFriends,
  onOpenHistory,
  onOpenAdmin,
  onCycleTema,
  onOpenSettings,
  bannerSlot,
  children,
}: AppShellProps) {
  const { t } = useI18n();
  const drawer = useRef<HTMLDivElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [activeNav, hideMobileNav]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const panel = drawer.current;
    if (!panel) return;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.querySelector('button')?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
      if (e.key !== 'Tab') return;
      const buttons = panel.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    const desktop = window.matchMedia('(min-width: 768px)');
    const close = () => setMobileMenuOpen(false);
    desktop.addEventListener?.('change', close);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
      desktop.removeEventListener?.('change', close);
      if (previous instanceof HTMLElement && document.activeElement === document.body) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [mobileMenuOpen]);

  if (zenMode) {
    return (
      <div className="min-h-dvh bg-zemin text-metin flex flex-col">
        {bannerSlot}
        {children}
      </div>
    );
  }

  const temaIconName: StudioIconName =
    tema === 'acik' ? 'sun' : tema === 'koyu' ? 'moon' : 'monitor';
  const temaLabel =
    tema === 'acik' ? t('tema.acik') : tema === 'koyu' ? t('tema.koyu') : t('tema.sistem');

  type NavItem = {
    id: Exclude<AppNavSection, 'room'>;
    label: string;
    icon: StudioIconName;
    badge?: number;
  };

  const isPlayActive =
    activeNav === 'play' || activeNav === 'open' || activeNav === 'bot' || activeNav === 'lichess';
  const isPuzzlesActive = activeNav === 'puzzles' || activeNav === 'coordinates';
  const isStudyActive = activeNav === 'openings' || activeNav === 'lessons';
  const isReviewActive = activeNav === 'analysis' || activeNav === 'insights';
  const isCommunityActive =
    activeNav === 'tournaments' ||
    activeNav === 'clubs' ||
    activeNav === 'leaderboard' ||
    activeNav === 'tv';

  const navGroups: Array<{ key: string; title: string; items: NavItem[] }> = [
    {
      key: 'play',
      title: t('nav.groupPlay'),
      items: [
        { id: 'play', label: t('nav.play'), icon: 'play', badge: openRoomsCount },
        { id: 'lichess', label: t('nav.lichess'), icon: 'lichess' },
      ],
    },
    {
      key: 'puzzles',
      title: t('nav.puzzles'),
      items: [{ id: 'puzzles', label: t('nav.puzzles'), icon: 'puzzles' }],
    },
    {
      key: 'study',
      title: t('nav.study'),
      items: [{ id: 'openings', label: t('nav.study'), icon: 'openings' }],
    },
    {
      key: 'review',
      title: t('nav.review'),
      items: [{ id: 'analysis', label: t('nav.review'), icon: 'analysis' }],
    },
    {
      key: 'community',
      title: t('nav.community'),
      items: [
        {
          id: 'tournaments',
          label: t('nav.community'),
          icon: 'tournaments',
          badge: activeTournamentsCount,
        },
      ],
    },
  ];

  const itemActive = (id: NavItem['id']) => {
    if (id === 'play') return activeNav === 'play' || activeNav === 'open' || activeNav === 'bot';
    if (id === 'lichess') return activeNav === 'lichess';
    if (id === 'puzzles') return isPuzzlesActive;
    if (id === 'openings') return isStudyActive;
    if (id === 'analysis') return isReviewActive;
    if (id === 'tournaments') return isCommunityActive;
    return activeNav === id;
  };

  const showMobileBar = !hideMobileNav;
  const isPlayGroupMobileActive = isPlayActive;
  const isDrawerNavActive = activeNav === 'lichess' || isCommunityActive;

  return (
    <div className="min-h-dvh bg-zemin text-metin flex flex-col md:flex-row">
      {/* Masaüstü Sol Navigasyon Çubuğu — tek gezinme merkezi */}
      <aside
        aria-label={t('nav.mainMenu')}
        className="app-rail hidden md:flex md:flex-col w-[68px] xl:w-[224px] bg-yuzey border-r border-cizgi sticky top-0 h-dvh shrink-0 z-20 select-none"
      >
        {/* Marka */}
        <button
          type="button"
          onClick={() => onNavigate('play')}
          className="flex items-center gap-2.5 px-3 xl:px-4 h-14 border-b border-cizgi hover:bg-yuzey-2/60 transition-colors text-left"
          aria-label={siteName}
          title={siteName}
        >
          <img
            src="/art/app-icon.webp"
            alt=""
            width={36}
            height={36}
            className="w-9 h-9 rounded-xl object-cover object-center shrink-0 mx-auto xl:mx-0 shadow-xs"
          />
          <span className="hidden xl:inline logo text-base font-extrabold tracking-tight text-metin truncate">
            {siteName}
          </span>
        </button>

        {/* Gruplanmış Ana Bağlantılar */}
        <nav className="rail-nav flex-1 overflow-y-auto px-2 py-2.5 space-y-2">
          {navGroups.map((group, gIdx) => (
            <div
              key={group.key}
              data-group={group.key}
              className={gIdx > 0 ? 'pt-2 border-t border-cizgi/70 space-y-1' : 'space-y-1'}
            >
              {group.items.length > 1 && (
                <div className="ust-etiket hidden xl:block px-3 pb-0.5">
                  {group.title}
                </div>
              )}
              {group.items.map((item) => {
                const active = itemActive(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    title={item.label}
                    aria-label={item.label}
                    aria-current={active ? 'page' : undefined}
                    className={`relative w-full flex items-center justify-center xl:justify-start gap-2.5 px-2.5 xl:px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
                      active
                        ? 'bg-ana text-ana-ustu shadow-[0_3px_0_var(--ana-kenar)]'
                        : 'text-metin-soluk hover:text-metin hover:bg-yuzey-2'
                    }`}
                  >
                    <NavGlyph
                      name={item.icon}
                      active={active}
                      className="w-[19px] h-[19px] shrink-0"
                    />
                    <span className="hidden xl:inline truncate">{item.label}</span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`hidden xl:inline-flex ml-auto px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold tabular ${
                          active ? 'bg-ana text-ana-ustu' : 'bg-ana/20 text-ana'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Alt Araçlar */}
        <div className="rail-tools border-t border-cizgi px-2 py-2.5 space-y-1">
          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              id="btn-rail-admin"
              onClick={onOpenAdmin}
              title={t('nav.admin')}
              aria-label={t('nav.admin')}
              className="w-full flex items-center justify-center xl:justify-start gap-2.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-bold bg-safran text-safran-ustu hover:opacity-95 transition-opacity"
            >
              <NavGlyph name="admin" active className="w-[17px] h-[17px] shrink-0" />
              <span className="hidden xl:inline truncate">{t('nav.admin')}</span>
            </button>
          )}

          {showInstallBtn && onOpenInstall && (
            <button
              type="button"
              onClick={onOpenInstall}
              title={t('nav.installApp')}
              aria-label={t('nav.installApp')}
              className="w-full flex items-center justify-center xl:justify-start gap-2.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-semibold bg-safran/15 border border-safran/40 text-metin hover:bg-safran/25 transition-colors"
            >
              <NavGlyph name="install" className="w-[17px] h-[17px] text-ana shrink-0" />
              <span className="hidden xl:inline truncate">{t('nav.installApp')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenFriends}
            title={t('nav.friends')}
            aria-label={t('nav.friends')}
            className="relative w-full flex items-center justify-center xl:justify-start gap-2.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-medium text-metin-soluk hover:text-metin hover:bg-yuzey-2 transition-colors"
          >
            <NavGlyph name="friends" className="w-[17px] h-[17px] text-metin shrink-0" />
            <span className="hidden xl:inline truncate">{t('nav.friends')}</span>
            {pendingRequestsCount > 0 ? (
              <span className="xl:ml-auto px-1.5 py-0.5 rounded-full bg-safran text-safran-ustu text-[10px] font-bold tabular">
                {pendingRequestsCount}
              </span>
            ) : (
              onlineFriendsCount > 0 && (
                <span className="hidden xl:inline ml-auto font-mono text-[10px] font-bold text-ana tabular">
                  {onlineFriendsCount}
                </span>
              )
            )}
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            title={t('nav.history')}
            aria-label={t('nav.history')}
            className="w-full flex items-center justify-center xl:justify-start gap-2.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-medium text-metin-soluk hover:text-metin hover:bg-yuzey-2 transition-colors"
          >
            <NavGlyph name="history" className="w-[17px] h-[17px] text-metin shrink-0" />
            <span className="hidden xl:inline truncate">{t('nav.history')}</span>
          </button>

          <button
            type="button"
            onClick={onCycleTema}
            title={temaLabel}
            aria-label={temaLabel}
            className="rail-theme w-full flex items-center justify-center xl:justify-start gap-2.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-medium text-metin-soluk hover:text-metin hover:bg-yuzey-2 transition-colors"
          >
            <NavGlyph name={temaIconName} className="w-[17px] h-[17px] text-metin shrink-0" />
            <span className="hidden xl:inline whitespace-nowrap">{temaLabel}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title={t('nav.settings')}
            aria-label={t('nav.settings')}
            className="w-full flex items-center justify-center xl:justify-start gap-2.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-medium text-metin-soluk hover:text-metin hover:bg-yuzey-2 transition-colors"
          >
            <NavGlyph name="settings" className="w-[17px] h-[17px] text-metin shrink-0" />
            <span className="hidden xl:inline truncate">{t('nav.settings')}</span>
          </button>
        </div>
      </aside>

      {/* İçerik Alanı */}
      <div
        data-page={activeNav}
        className={`shell-page flex-1 min-w-0 flex flex-col ${
          showMobileBar ? 'pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-0' : ''
        } ${isStandalone ? 'pt-[env(safe-area-inset-top)] md:pt-0' : ''}`}
      >
        {bannerSlot}
        {children}
      </div>

      {/* Mobil Menü Alt Çekmecesi (Bottom Sheet) */}
      {showMobileBar && mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-ortu backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div
            ref={drawer}
            role="dialog"
            aria-modal="true"
            aria-label={t('nav.menu')}
            className="app-drawer absolute inset-x-0 bottom-0 bg-yuzey border-t border-cizgi rounded-t-2xl shadow-2xl max-h-[90dvh] overflow-y-auto overscroll-contain px-3 pt-2.5 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-4"
          >
            <div className="mx-auto w-10 h-1 rounded-full bg-cizgi" />

            <div className="drawer-brand flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img
                  src="/art/app-icon.webp"
                  alt=""
                  width={28}
                  height={28}
                  className="w-7 h-7 rounded-lg object-cover object-center shrink-0 shadow-xs"
                />
                <span className="logo text-sm font-extrabold text-metin">{siteName}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-metin touch-manipulation"
                aria-label={t('nav.closeMenu')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {navGroups.map(group => (
              <section data-group={group.key} key={group.key} className="space-y-1.5">
                <h2 className="ust-etiket px-1">{group.title}</h2>
                <div className={group.items.length > 1 ? 'grid grid-cols-2 gap-1.5' : 'grid grid-cols-1 gap-1.5'}>
              {group.items.map((item) => {
                const active = itemActive(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate(item.id);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-w-0 min-h-11 items-center gap-1.5 p-2 rounded-xl border text-left text-xs font-semibold transition-colors touch-manipulation ${
                      active
                        ? 'bg-ana/15 border-ana text-metin'
                        : 'bg-zemin border-cizgi text-metin hover:border-ana/50'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                        active
                          ? 'bg-ana text-ana-ustu border-ana'
                          : 'bg-yuzey border-cizgi text-metin'
                      }`}
                    >
                      <NavGlyph
                        name={item.icon}
                        active={active}
                        className="w-[17px] h-[17px]"
                      />
                    </span>
                    <span className="flex-1 min-w-0 leading-tight [overflow-wrap:anywhere]">{item.label}</span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-ana/20 text-ana text-[10px] font-mono font-bold tabular">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
                </div>
              </section>
            ))}

            <div className="pt-2 border-t border-cizgi grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenFriends();
                }}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-zemin border border-cizgi font-medium text-metin touch-manipulation"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <NavGlyph name="friends" className="w-[17px] h-[17px] text-metin shrink-0" />
                  <span className="truncate">{t('nav.friends')}</span>
                </span>
                {pendingRequestsCount > 0 ? (
                  <span className="px-1.5 py-0.5 rounded-full bg-safran text-safran-ustu text-[10px] font-bold">
                    {pendingRequestsCount}
                  </span>
                ) : onlineFriendsCount > 0 ? (
                  <span className="font-mono text-[10px] font-bold text-ana">
                    {onlineFriendsCount}
                  </span>
                ) : null}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenHistory();
                }}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-zemin border border-cizgi font-medium text-metin touch-manipulation"
              >
                <NavGlyph name="history" className="w-[17px] h-[17px] text-metin shrink-0" />
                <span className="truncate">{t('nav.history')}</span>
              </button>

              <button
                type="button"
                onClick={onCycleTema}
                title={temaLabel}
                aria-label={temaLabel}
                className="rail-theme flex items-center gap-2 p-2.5 rounded-xl bg-zemin border border-cizgi font-medium text-metin touch-manipulation"
              >
                <NavGlyph name={temaIconName} className="w-[17px] h-[17px] text-metin shrink-0" />
                <span className="min-w-0 whitespace-nowrap">{temaLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenSettings();
                }}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-zemin border border-cizgi font-medium text-metin touch-manipulation"
              >
                <NavGlyph name="settings" className="w-[17px] h-[17px] text-metin shrink-0" />
                <span className="truncate">{t('nav.settings')}</span>
              </button>

              {showInstallBtn && onOpenInstall && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenInstall();
                  }}
                  className="col-span-2 flex items-center justify-center gap-2 p-2.5 rounded-xl bg-safran/15 border border-safran/45 font-semibold text-metin touch-manipulation"
                >
                  <NavGlyph name="install" className="w-[17px] h-[17px] text-ana shrink-0" />
                  <span>{t('nav.installApp')}</span>
                </button>
              )}

              {isAdmin && onOpenAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAdmin();
                  }}
                  className="col-span-2 flex items-center justify-center gap-2 p-2.5 rounded-xl bg-safran text-safran-ustu font-bold touch-manipulation"
                >
                  <NavGlyph name="admin" active className="w-[17px] h-[17px] shrink-0" />
                  <span>{t('nav.admin')}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobil Alt Gezinme Çubuğu (PWA & Mobil Web için optimize edilmiş 5 temel sekme) */}
      {showMobileBar && (
        <nav
          aria-label={uiText("Mobil Gezinme", "Mobile navigation")}
          className="app-dock md:hidden fixed bottom-0 inset-x-0 z-30 bg-yuzey backdrop-blur-md border-t border-cizgi pb-[env(safe-area-inset-bottom)] select-none"
        >
          <div className="grid grid-cols-5 mobile-bottom-bar px-1 pt-1">
            <button
              type="button"
              aria-current={isPlayGroupMobileActive ? 'page' : undefined}
              onClick={() => onNavigate('play')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors touch-manipulation ${
                isPlayGroupMobileActive ? 'text-ana' : 'text-metin-soluk hover:text-metin'
              }`}
            >
              <NavGlyph name="play" className="w-[19px] h-[19px]" />
              <span>{t('nav.play')}</span>
            </button>
            <button
              type="button"
              aria-current={isPuzzlesActive ? 'page' : undefined}
              onClick={() => onNavigate('puzzles')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors touch-manipulation ${
                isPuzzlesActive ? 'text-ana' : 'text-metin-soluk hover:text-metin'
              }`}
            >
              <NavGlyph name="puzzles" className="w-[19px] h-[19px]" />
              <span>{t('nav.puzzles')}</span>
            </button>
            <button
              type="button"
              aria-current={isStudyActive ? 'page' : undefined}
              onClick={() => onNavigate('openings')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors touch-manipulation ${
                isStudyActive ? 'text-ana' : 'text-metin-soluk hover:text-metin'
              }`}
            >
              <NavGlyph name="openings" className="w-[19px] h-[19px]" />
              <span>{t('nav.study')}</span>
            </button>
            <button
              type="button"
              aria-current={isReviewActive ? 'page' : undefined}
              onClick={() => onNavigate('analysis')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors touch-manipulation ${
                isReviewActive ? 'text-ana' : 'text-metin-soluk hover:text-metin'
              }`}
            >
              <NavGlyph name="analysis" className="w-[19px] h-[19px]" />
              <span>{t('nav.review')}</span>
            </button>
            <button
              type="button"
              id="btn-mobile-menu"
              aria-haspopup="dialog"
              aria-current={isDrawerNavActive ? 'page' : undefined}
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors touch-manipulation ${
                mobileMenuOpen || isDrawerNavActive
                  ? 'text-ana'
                  : 'text-metin-soluk hover:text-metin'
              }`}
            >
              <NavGlyph name="menu" className="w-[19px] h-[19px]" />
              <span>{t('nav.menu')}</span>
              {pendingRequestsCount > 0 && (
                <span className="mobile-badge absolute top-1.5 right-4 w-4 h-4 rounded-full bg-safran text-safran-ustu text-[9px] font-bold flex items-center justify-center">
                  {pendingRequestsCount}
                </span>
              )}
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
