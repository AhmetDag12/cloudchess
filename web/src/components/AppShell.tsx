import type { ReactNode } from 'react';
import {
  Award,
  BarChart3,
  Bot,
  Crosshair,
  Crown,
  Globe,
  History,
  Monitor,
  Moon,
  Puzzle,
  Settings,
  Shield,
  Sun,
  Swords,
  Trophy,
  Tv,
  User,
  Users,
} from 'lucide-react';
import { useI18n } from '../i18n';
import type { Tema } from '../storage/tema';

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
  | 'tv'
  | 'room';

interface AppShellProps {
  activeNav: AppNavSection;
  onNavigate: (section: Exclude<AppNavSection, 'room'>) => void;
  siteName?: string;
  openRoomsCount: number;
  onlineFriendsCount: number;
  pendingRequestsCount: number;
  isAdmin: boolean;
  tema: Tema;
  zenMode?: boolean;
  hideMobileNav?: boolean;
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
  isAdmin,
  tema,
  zenMode = false,
  hideMobileNav = false,
  onOpenFriends,
  onOpenHistory,
  onOpenAdmin,
  onCycleTema,
  onOpenSettings,
  bannerSlot,
  children,
}: AppShellProps) {
  const { t } = useI18n();

  if (zenMode) {
    return (
      <div className="min-h-dvh bg-zemin text-metin flex flex-col">
        {bannerSlot}
        {children}
      </div>
    );
  }

  const TemaIcon = tema === 'acik' ? Sun : tema === 'koyu' ? Moon : Monitor;
  const temaLabel =
    tema === 'acik' ? t('tema.acik') : tema === 'koyu' ? t('tema.koyu') : t('tema.sistem');

  const navItems: Array<{
    id: Exclude<AppNavSection, 'room'>;
    label: string;
    icon: typeof Swords;
    badge?: number;
  }> = [
    { id: 'play', label: t('nav.play'), icon: Swords },
    { id: 'open', label: t('nav.open'), icon: Globe, badge: openRoomsCount },
    { id: 'lichess', label: t('nav.lichess'), icon: Crown },
    { id: 'bot', label: t('nav.bot'), icon: Bot },
    { id: 'puzzles', label: t('nav.puzzles'), icon: Puzzle },
    { id: 'tournaments', label: t('nav.tournaments'), icon: Trophy },
    { id: 'clubs', label: t('nav.clubs'), icon: Users },
    { id: 'leaderboard', label: t('nav.leaderboard'), icon: Award },
    { id: 'analysis', label: t('nav.analysis'), icon: BarChart3 },
    { id: 'coordinates', label: t('nav.coordinates'), icon: Crosshair },
    { id: 'tv', label: t('nav.tv'), icon: Tv },
  ];

  const showMobileBar = !hideMobileNav;

  return (
    <div className="min-h-dvh bg-zemin text-metin flex flex-col md:flex-row">
      {/* Masaüstü Sol Navigasyon Çubuğu (Chess.com stili) */}
      <aside
        aria-label={t('nav.mainMenu')}
        className="hidden md:flex md:flex-col w-[68px] xl:w-[212px] bg-yuzey border-r border-cizgi sticky top-0 h-dvh shrink-0 z-20 select-none"
      >
        {/* Marka */}
        <button
          type="button"
          onClick={() => onNavigate('play')}
          className="flex items-center gap-2.5 px-3 xl:px-4 h-14 border-b border-cizgi hover:bg-yuzey-2/60 transition-colors text-left"
          title={siteName}
        >
          <img
            src="/icon.svg?v=2"
            alt={siteName}
            className="w-9 h-9 rounded-xl shrink-0 mx-auto xl:mx-0"
          />
          <span className="hidden xl:inline logo text-base font-extrabold tracking-tight text-metin truncate">
            {siteName}
          </span>
        </button>

        {/* Ana Bağlantılar */}
        <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                title={item.label}
                aria-current={active ? 'page' : undefined}
                className={`relative w-full flex items-center justify-center xl:justify-start gap-2.5 px-2.5 xl:px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-ana text-ana-ustu shadow-[0_3px_0_var(--ana-kenar)]'
                    : 'text-metin-soluk hover:text-metin hover:bg-yuzey-2'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="hidden xl:inline truncate">{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`hidden xl:inline-flex ml-auto px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold tabular ${
                      active ? 'bg-ana-ustu/20 text-ana-ustu' : 'bg-ana/20 text-ana'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Alt Araçlar */}
        <div className="border-t border-cizgi px-2 py-2.5 space-y-1">
          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              id="btn-rail-admin"
              onClick={onOpenAdmin}
              title={t('nav.admin')}
              className="w-full flex items-center justify-center xl:justify-start gap-2.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-bold bg-safran text-safran-ustu hover:opacity-95 transition-opacity"
            >
              <Shield className="w-4 h-4 shrink-0" />
              <span className="hidden xl:inline truncate">{t('nav.admin')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenFriends}
            title={t('nav.friends')}
            className="relative w-full flex items-center justify-center xl:justify-start gap-2.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-medium text-metin-soluk hover:text-metin hover:bg-yuzey-2 transition-colors"
          >
            <Users className="w-4 h-4 text-ana shrink-0" />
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
            className="w-full flex items-center justify-center xl:justify-start gap-2.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-medium text-metin-soluk hover:text-metin hover:bg-yuzey-2 transition-colors"
          >
            <History className="w-4 h-4 text-ana shrink-0" />
            <span className="hidden xl:inline truncate">{t('nav.history')}</span>
          </button>

          <button
            type="button"
            onClick={onCycleTema}
            title={temaLabel}
            className="w-full flex items-center justify-center xl:justify-start gap-2.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-medium text-metin-soluk hover:text-metin hover:bg-yuzey-2 transition-colors"
          >
            <TemaIcon className="w-4 h-4 shrink-0" />
            <span className="hidden xl:inline truncate">{temaLabel}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title={t('nav.settings')}
            className="w-full flex items-center justify-center xl:justify-start gap-2.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-medium text-metin-soluk hover:text-metin hover:bg-yuzey-2 transition-colors"
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span className="hidden xl:inline truncate">{t('nav.settings')}</span>
          </button>
        </div>
      </aside>

      {/* İçerik Alanı */}
      <div
        className={`flex-1 min-w-0 flex flex-col ${showMobileBar ? 'pb-16 md:pb-0' : ''}`}
      >
        {bannerSlot}
        {children}
      </div>

      {/* Mobil Alt Gezinme Çubuğu */}
      {showMobileBar && (
        <nav
          aria-label="Mobil Gezinme"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-yuzey/95 backdrop-blur border-t border-cizgi pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-5 h-14">
            {[
              { id: 'play' as const, label: t('nav.play'), icon: Swords },
              { id: 'puzzles' as const, label: t('nav.puzzles'), icon: Puzzle },
              { id: 'tournaments' as const, label: t('nav.tournaments'), icon: Trophy },
              { id: 'analysis' as const, label: t('nav.analysis'), icon: BarChart3 },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                    active ? 'text-ana' : 'text-metin-soluk hover:text-metin'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={onOpenFriends}
              className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-metin-soluk hover:text-metin transition-colors"
            >
              <User className="w-4 h-4" />
              <span>{t('nav.account')}</span>
              {pendingRequestsCount > 0 && (
                <span className="absolute top-1.5 right-4 w-4 h-4 rounded-full bg-safran text-safran-ustu text-[9px] font-bold flex items-center justify-center">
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
