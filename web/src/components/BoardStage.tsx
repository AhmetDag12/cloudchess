import type { ReactNode } from 'react';

interface BoardStageProps {
  statusBar?: ReactNode;
  topBar?: ReactNode;
  evalBar?: ReactNode;
  board: ReactNode;
  overlay?: ReactNode;
  bottomBar?: ReactNode;
  footer?: ReactNode;
  /** Status şeridi veya alt buton yoksa daha geniş dikey tahta alanı kullan */
  compact?: boolean;
  /** Tahta altında hamle gezinme çubuğu varken aynı anda sığacak yükseklik bütçesi kullan */
  controls?: boolean;
  className?: string;
}

/**
 * Tahta, EvalBar, oyuncu çubukları ve terfi katmanını milimetrik hizalar.
 * PromotionModal yalnızca col-2 tahta karesinin içinde açılır; EvalBar'ı örtmez.
 */
export function BoardStage({
  statusBar,
  topBar,
  evalBar,
  board,
  overlay,
  bottomBar,
  footer,
  compact = false,
  controls = false,
  className = '',
}: BoardStageProps) {
  const hasEval = Boolean(evalBar);

  return (
    <div
      className={`board-stage ${hasEval ? 'board-stage-eval' : ''} ${
        compact ? 'board-stage-compact' : ''
      } ${controls ? 'board-stage-controls' : ''} mx-auto w-fit grid gap-y-1.5 items-stretch ${
        hasEval ? 'grid-cols-[24px_var(--stage-board)] sm:grid-cols-[28px_var(--stage-board)] gap-x-2' : 'grid-cols-[var(--stage-board)]'
      } ${className}`}
    >
      {statusBar && <div className={hasEval ? 'col-start-2 min-w-0' : 'min-w-0'}>{statusBar}</div>}
      {topBar && <div className={hasEval ? 'col-start-2 min-w-0' : 'min-w-0'}>{topBar}</div>}

      {hasEval && <div className="col-start-1 flex">{evalBar}</div>}

      <div className={`${hasEval ? 'col-start-2' : ''} relative aspect-square w-full`}>
        {board}
        {overlay}
      </div>

      {bottomBar && <div className={hasEval ? 'col-start-2 min-w-0' : 'min-w-0'}>{bottomBar}</div>}
      {footer && <div className={hasEval ? 'col-start-2 min-w-0' : 'min-w-0'}>{footer}</div>}
    </div>
  );
}
