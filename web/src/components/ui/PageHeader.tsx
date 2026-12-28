import type { ReactNode } from 'react';

interface PageHeaderProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ eyebrow, title, description, icon, actions, className = '' }: PageHeaderProps) {
  const layout = icon ? 'flex items-center gap-1.5' : '';
  const heading = (
    <h1 className={`baslik-sayfa min-w-0 ${layout} ${className}`}>
      {icon}
      {title}
    </h1>
  );
  if (!eyebrow && !description && !actions) return heading;

  const content = (
    <div className="min-w-0">
      {eyebrow && <p className="ust-etiket">{eyebrow}</p>}
      {heading}
      {description && <p className="aciklama">{description}</p>}
    </div>
  );
  return actions ? (
    <div className="flex items-center justify-between gap-2">
      {content}
      {actions}
    </div>
  ) : content;
}
