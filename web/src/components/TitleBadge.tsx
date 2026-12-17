import { uiText } from '../i18n/language.ts';
import { Crown, Award } from 'lucide-react';
import type { PlayerTitle } from '../../../shared/protocol';

const titles: Record<PlayerTitle, string> = {
  get GM() { return uiText("Büyükusta", "Grandmaster"); }, get IM() { return uiText("Uluslararası Usta", "International Master"); }, get FM() { return uiText("FIDE Ustası", "FIDE Master"); }, get NM() { return uiText("Ulusal Usta", "National Master"); }, get CM() { return uiText("Usta Adayı", "Candidate Master"); },
  get WGM() { return uiText("Kadın Büyükusta", "Woman Grandmaster"); }, get WIM() { return uiText("Kadın Uluslararası Usta", "Woman International Master"); }, get WFM() { return uiText("Kadın FIDE Ustası", "Woman FIDE Master"); }, get WCM() { return uiText("Kadın Usta Adayı", "Woman Candidate Master"); },
};

export function TitleBadge({ title, size = 'sm', expanded = false }: {
  title?: PlayerTitle;
  size?: 'xs' | 'sm';
  expanded?: boolean;
}) {
  if (!title || !titles[title]) return null;
  const rank = title.replace(/^W/, '');
  const tone = rank === 'GM' ? 'from-amber-200 to-amber-400 text-amber-950'
    : rank === 'IM' ? 'from-violet-200 to-violet-400 text-violet-950'
    : rank === 'FM' ? 'from-sky-200 to-sky-400 text-sky-950'
    : rank === 'NM' ? 'from-emerald-200 to-emerald-400 text-emerald-950'
    : 'from-orange-200 to-orange-400 text-orange-950';
  const Icon = rank === 'GM' ? Crown : Award;
  const badge = (
    <span title={titles[title]} aria-label={title + ' · ' + titles[title]}
      className={'inline-flex items-center gap-0.5 font-extrabold tracking-wide bg-gradient-to-br shadow-sm shrink-0 leading-none ' +
        tone + (size === 'xs' ? ' text-[10px] px-1 py-0.5 rounded' : ' text-xs px-1.5 py-1 rounded-md')}>
      {(rank === 'GM' || expanded) && <Icon aria-hidden size={size === 'xs' ? 10 : 13} strokeWidth={2.5}/>}
      {title}
    </span>
  );
  return expanded ? (
    <div className="flex items-center gap-2 text-sm font-semibold text-metin">{badge}{titles[title]}</div>
  ) : badge;
}
