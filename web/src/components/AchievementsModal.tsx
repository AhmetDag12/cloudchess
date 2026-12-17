import { uiText } from '../i18n/language.ts';
import { Award, CheckCircle2, Lock, X } from 'lucide-react';
import { useI18n } from '../i18n';
import type { AchievementStatus } from '../storage/achievements';

const ACHIEVEMENT_ART: Record<string, string> = {
  first_game: '/art/bots/bot_ece.webp',
  first_win: '/art/modes/mode_tournaments.webp',
  first_mate: '/art/symbols/symbol_checkmate.webp',
  games_10: '/art/modes/mode_clubs.webp',
  rating_1600: '/art/modes/mode_leaderboard.webp',
  puzzle_10: '/art/modes/mode_puzzles.webp',
  puzzle_streak_5: '/art/symbols/symbol_bullet.webp',
  daily_streak_3: '/art/symbols/symbol_blitz.webp',
  storm_15: '/art/modes/mode_storm.webp',
  accuracy_90: '/art/badges/badge_brilliant.webp',
};

interface AchievementsModalProps {
  open: boolean;
  items: AchievementStatus[];
  onClose: () => void;
}

export function AchievementsModal({ open, items, onClose }: AchievementsModalProps) {
  const { lang, t } = useI18n();
  if (!open) return null;

  const unlockedCount = items.filter((i) => i.unlocked).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('achievements.title')}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[88vh] flex flex-col bg-yuzey border border-cizgi rounded-2xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi shrink-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-metin">
            <Award className="w-4 h-4 text-safran" />
            <span>{t('achievements.title')}</span>
            <span className="px-2 py-0.5 rounded-full bg-ana/15 text-ana font-mono text-xs font-bold">
              {unlockedCount}/{items.length}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2"
            aria-label={uiText("Kapat", "Close")}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 space-y-2.5 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {items.map(({ def, unlocked, progress, unlockedAt }) => {
              const pct = Math.min(100, Math.round((progress / def.target) * 100));
              const title = lang === 'en' ? def.titleEn : def.titleTr;
              const desc = lang === 'en' ? def.descEn : def.descTr;
              const artSrc = ACHIEVEMENT_ART[def.id];
              return (
                <div
                  key={def.id}
                  className={`p-3 rounded-xl border transition-colors flex flex-col gap-2 ${
                    unlocked
                      ? 'bg-zemin border-ana/45'
                      : 'bg-zemin/50 border-cizgi opacity-80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {artSrc ? (
                        <img
                          src={artSrc}
                          alt=""
                          aria-hidden="true"
                          width={40}
                          height={40}
                          className={`w-10 h-10 rounded-xl object-cover object-center border shrink-0 transition-all ${
                            unlocked
                              ? 'border-ana/50 shadow-xs'
                              : 'border-cizgi grayscale opacity-60'
                          }`}
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <span className="text-xl leading-none shrink-0" aria-hidden="true">
                          {def.icon}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-metin truncate">{title}</div>
                        <div className="text-[11px] text-metin-soluk leading-snug">{desc}</div>
                      </div>
                    </div>
                    {unlocked ? (
                      <CheckCircle2 className="w-4 h-4 text-ana shrink-0" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-metin-soluk shrink-0" />
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="h-1.5 w-full rounded-full bg-yuzey-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${unlocked ? 'bg-ana' : 'bg-safran'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-metin-soluk">
                      <span>
                        {progress}/{def.target}
                      </span>
                      <span>
                        {unlocked
                          ? unlockedAt
                            ? new Date(unlockedAt).toLocaleDateString(lang === 'en' ? 'en-US' : 'tr-TR')
                            : t('achievements.unlocked')
                          : `${pct}%`}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
