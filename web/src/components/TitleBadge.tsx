import type { PlayerTitle } from '../../../shared/protocol';

export function TitleBadge({
  title,
  size = 'sm',
}: {
  title?: PlayerTitle;
  size?: 'xs' | 'sm';
}) {
  if (!title) return null;
  const cls =
    size === 'xs'
      ? 'text-[9px] px-1 py-0.5 rounded'
      : 'text-[10px] px-1.5 py-0.5 rounded-md';

  return (
    <span
      className={`inline-flex items-center font-mono font-bold tracking-wide bg-safran/20 text-ana border border-safran/40 leading-none shrink-0 ${cls}`}
      title={`Unvan: ${title}`}
    >
      {title}
    </span>
  );
}
