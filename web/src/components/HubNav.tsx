import type { ReactNode } from 'react';

export function HubNav({
  ariaLabel,
  items,
  active,
  onSelect,
}: {
  ariaLabel: string;
  items: Array<{ id: string; label: string }>;
  active: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="hub-nav-wrap px-2 pt-2 sm:px-3 sm:pt-3">
      <div
        className={`choice-bar hub-nav hub-nav-${items.length} max-w-3xl mx-auto`}
        role="group"
        aria-label={ariaLabel}
      >
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={active === item.id}
            onClick={() => onSelect(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function HubScreen({
  nav,
  children,
}: {
  nav: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="hub-screen flex flex-col min-h-full">
      {nav}
      {children}
    </div>
  );
}
