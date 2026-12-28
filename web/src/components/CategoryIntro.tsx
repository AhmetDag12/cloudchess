import { PageHeader } from './ui/PageHeader';
import type { ReactNode } from 'react';

interface Props {
  scene: 'team' | 'arena' | 'review' | 'knight' | 'pair' | 'study' | 'ending';
  page?: boolean;
  label: string;
  heading: string;
  children?: ReactNode;
}

/** Use the lobby artwork as a visual cue on pages without an interactive board. */
export function CategoryIntro({ scene, page, label, heading, children }: Props) {
  return (
    <div className="category-intro">
      <img src={`/art/lobby/${scene}.svg`} width={400} height={160} alt="" />
      <div>
        <span className="ust-etiket">{label}</span>
        {page ? <PageHeader title={heading} /> : <h2 className="baslik-bolum">{heading}</h2>}
        {children}
      </div>
    </div>
  );
}
