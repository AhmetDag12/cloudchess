import { Chess } from 'chess.js';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useI18n } from '../i18n';
import { getCoachRepliesSync, loadCoachReplies } from '../utils/coachRepliesLoader';
import { moveNote } from '../utils/moveNote';
import type { BoardTheme } from '../storage/settings';
import { CoachContinuation } from './CoachContinuation';

interface Props {
  before: string;
  san: string;
  after: string;
  children?: ReactNode;
  orientation?: 'white' | 'black';
  theme?: BoardTheme;
  onApplyLine?: (ucis: string[]) => void;
  onSaveLine?: (sans: string[]) => void | Promise<void>;
}

export function MoveNote({
  before,
  san,
  after,
  children,
  orientation,
  theme,
  onApplyLine,
  onSaveLine,
}: Props) {
  const en = useI18n().lang === 'en';
  const [replyData, setReplyData] = useState(getCoachRepliesSync);

  useEffect(() => {
    if (!orientation || replyData) return;
    let active = true;
    loadCoachReplies()
      .then((loaded) => {
        if (active) setReplyData(loaded);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [orientation, replyData]);

  const note = useMemo(() => moveNote(before, san, after, en), [before, san, after, en]);
  const showReplies = useMemo(() => {
    if (!orientation || !before || !san || !replyData?.replies[after.split(' ', 4).join(' ')]) {
      return false;
    }
    if (note) return true;
    try {
      const game = new Chess(before);
      const m = game.move(san, { strict: true });
      return m.san === san && m.after === after && !game.isGameOver();
    } catch {
      return false;
    }
  }, [orientation, before, san, after, note, replyData]);

  if (!note && !showReplies) return children ?? null;
  return (
    <aside
      data-move-note=""
      className="bg-ana/10 rounded-xl px-3 py-2 text-sm leading-relaxed text-metin space-y-2"
    >
      {note && (
        <p>
          <strong className="text-ana mr-2">{san}</strong> {note}
        </p>
      )}
      {orientation && (note || showReplies) && (
        <CoachContinuation
          key={after}
          fen={after}
          en={en}
          black={orientation === 'black'}
          theme={theme}
          onApplyLine={onApplyLine}
          onSaveLine={onSaveLine}
        />
      )}
    </aside>
  );
}
