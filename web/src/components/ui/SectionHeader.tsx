import type { ReactNode } from 'react';

interface SectionHeaderProps {
  title: ReactNode;
  level?: 2 | 3;
  description?: ReactNode;
  actions?: ReactNode;
}

export function SectionHeader({ title, level = 2, description, actions }: SectionHeaderProps) {
  const Heading = level === 2 ? 'h2' : 'h3';
  const heading = <Heading className={level === 2 ? 'baslik-bolum' : 'baslik-alt'}>{title}</Heading>;
  const content = description ? (
    <div className="min-w-0">
      {heading}
      <p className="aciklama">{description}</p>
    </div>
  ) : heading;
  return actions ? (
    <div className="flex items-center justify-between gap-2">
      {content}
      {actions}
    </div>
  ) : content;
}
