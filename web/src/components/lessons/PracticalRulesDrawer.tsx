import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, BookMarked, Sparkles, X } from 'lucide-react';
import { useI18n } from '../../i18n';
import type { EndgameCategory } from '../../data/endgameLessons';
import { PRACTICAL_ENDGAME_RULES } from '../../data/endgameTakeaways';

interface PracticalRulesDrawerProps {
  open: boolean;
  onClose: () => void;
  onJumpToLesson: (lessonId: string) => void;
}

export function PracticalRulesDrawer({
  open,
  onClose,
  onJumpToLesson,
}: PracticalRulesDrawerProps) {
  const { lang } = useI18n();
  const en = lang === 'en';
  const [cat, setCat] = useState<'all' | EndgameCategory>('all');

  const items = useMemo(
    () => (cat === 'all' ? PRACTICAL_ENDGAME_RULES : PRACTICAL_ENDGAME_RULES.filter((r) => r.category === cat)),
    [cat]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={en ? 'Practical Endgame Rules Pocket Guide' : 'Pratik Oyunsonu Kuralları Cep Rehberi'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[88dvh] flex flex-col rounded-2xl bg-yuzey border border-cizgi shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-cizgi flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-extrabold text-metin inline-flex items-center gap-1.5">
              <BookMarked className="w-4 h-4 text-safran shrink-0" />
              <span>
                {en ? 'Practical Endgame Pocket Guide' : 'Pratik Oyunsonu Cep Rehberi'}
              </span>
            </h2>
            <p className="text-[11px] text-metin-soluk mt-0.5">
              {en
                ? '16 unforgettable rules & common mistakes — jump straight to any playable lesson.'
                : 'Akılda kalan 16 altın kural & sık yapılan hata — her karttan doğrudan oynanabilir derse geç.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={en ? 'Close' : 'Kapat'}
            className="p-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana text-metin shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2.5 border-b border-cizgi flex flex-wrap gap-1.5 text-xs">
          {(
            [
              ['all', en ? 'All (16)' : 'Tümü (16)'],
              ['rook_endgames', en ? 'Rook' : 'Kale'],
              ['pawn_endgames', en ? 'Pawn' : 'Piyon'],
              ['practical', en ? 'Practical' : 'Pratik'],
              ['basic_mates', en ? 'Mates' : 'Matlar'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              aria-pressed={cat === val}
              onClick={() => setCat(val)}
              className={`px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                cat === val
                  ? 'bg-ana text-ana-ustu border-ana'
                  : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {items.map((rule) => (
            <div
              key={rule.id}
              className="p-3 rounded-xl bg-zemin border border-cizgi space-y-1.5 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <strong className="text-sm text-metin block">
                    {en ? rule.titleEn : rule.titleTr}
                  </strong>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-ana mt-0.5">
                    <Sparkles className="w-3 h-3 text-safran shrink-0" />
                    {en ? rule.mottoEn : rule.mottoTr}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onJumpToLesson(rule.lessonId);
                    onClose();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-ana/15 border border-ana/40 text-ana font-bold text-[11px] inline-flex items-center gap-1 hover:bg-ana hover:text-ana-ustu transition-colors shrink-0"
                >
                  <span>{en ? 'Practice' : 'Pratik et'}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <p className="text-metin-soluk leading-relaxed">
                {en ? rule.ruleEn : rule.ruleTr}
              </p>
              <div className="px-2.5 py-1.5 rounded-lg bg-safran/10 border border-safran/35 text-[11px] flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-safran shrink-0 mt-0.5" />
                <span className="text-metin">
                  <strong className="text-safran">{en ? 'Avoid:' : 'Sık hata:'} </strong>
                  {en ? rule.mistakeEn : rule.mistakeTr}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
