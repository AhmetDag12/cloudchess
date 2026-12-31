import { lazy, Suspense, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpenCheck, GraduationCap, ArrowRight } from 'lucide-react';
import { useI18n } from '../../i18n';
import type { AnalyzedMove } from '../../engine/analyzer';

const Desk = lazy(() => import('./LessonDesk'));
export type Launch = { initial?: string; group?: string; game?: AnalyzedMove[] };
export function LessonLauncher(props: Launch) {
  const [open, set] = useState(false);
  const en = useI18n().lang === 'en';
  return (
    <>
      {props.initial || props.group || props.game ? (
        <button type="button" className="btn btn-ikincil gap-2 text-sm" onClick={() => set(true)}>
          <BookOpenCheck size={17} />
          {props.group === 'position'
            ? en
              ? 'Compare plans'
              : 'Planları karşılaştır'
            : props.group
              ? en
                ? 'Study variations'
                : 'Varyantları çalış'
              : props.game
                ? en
                  ? 'Study these decisions'
                  : 'Bu kararları çalış'
                : en
                  ? 'Learn step by step'
                  : 'Adım adım öğren'}
        </button>
      ) : (
        <button
          type="button"
          className="lesson-launch-card kart flex items-center gap-3 w-full p-3 mb-3 text-left hover:border-ana"
          onClick={() => set(true)}
        >
          <span className="rounded-xl bg-yuzey-2 p-2">
            <GraduationCap size={25} />
          </span>
          <span className="lesson-launch-copy flex-1 min-w-0">
            <strong className="block">
              {en ? 'Guided lessons & FSRS review' : 'Adım adım dersler ve FSRS tekrarı'}
            </strong>
            <span className="text-sm text-metin-soluk">
              {en
                ? 'Watch a line, play it from memory, then revisit it when due.'
                : 'Örneği izle, ipucusuz oyna, zamanı gelince tekrar et.'}
            </span>
          </span>
          <ArrowRight size={18} />
        </button>
      )}
      {open &&
        createPortal(
          <Suspense
            fallback={
              <div role="status" className="fixed bottom-4 left-4 z-50 kart p-3">
                {en ? 'Loading lessons…' : 'Dersler yükleniyor…'}
              </div>
            }
          >
            <Desk {...props} close={() => set(false)} />
          </Suspense>,
          document.body,
        )}
    </>
  );
}
