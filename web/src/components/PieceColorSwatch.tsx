import { uiText } from '../i18n/language.ts';

interface PieceColorSwatchProps {
  side: 'w' | 'b' | 'random';
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

const SIZE_CLS: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'w-2.5 h-2.5',
  sm: 'w-3.5 h-3.5',
  md: 'w-4 h-4',
};

export function PieceColorSwatch({
  side,
  size = 'sm',
  className = '',
}: PieceColorSwatchProps) {
  const label =
    side === 'w'
      ? uiText('Beyaz', 'White')
      : side === 'b'
        ? uiText('Siyah', 'Black')
        : uiText('Rastgele', 'Random');

  if (side === 'random') {
    return (
      <span
        aria-hidden="true"
        title={label}
        className={`inline-block rounded-full border border-cizgi shrink-0 ${SIZE_CLS[size]} ${className}`}
        style={{
          background: 'linear-gradient(135deg, #f5f2eb 50%, #23272a 50%)',
        }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      title={label}
      className={`inline-block rounded-full border border-cizgi shrink-0 ${SIZE_CLS[size]} ${className}`}
      style={{
        backgroundColor: side === 'w' ? '#f5f2eb' : '#23272a',
      }}
    />
  );
}
