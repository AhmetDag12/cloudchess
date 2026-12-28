import { createPortal, flushSync } from 'react-dom';
import { useState, type ReactNode } from 'react';
import './printCard.css';
export function PrintCard({ label, children }: { label: string; children: ReactNode }) {
  const [visible, show] = useState(false);
  async function print() {
    flushSync(() => show(true));
    try {
      await Promise.all(
        Array.from(document.querySelectorAll<HTMLImageElement>('.study-print img'), (i) =>
          i.decode().catch(() => {}),
        ),
      );
      await document.fonts.ready;
      window.print();
    } finally {
      show(false);
    }
  }
  return (
    <>
      <button className="btn btn-ikincil" onClick={print}>
        {label} · PDF
      </button>
      {visible &&
        createPortal(
          <article className="study-print">
            <header>CloudChess · {label}</header>
            {children}
          </article>,
          document.body,
        )}
    </>
  );
}
