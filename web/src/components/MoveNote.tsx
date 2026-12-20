import { Chess } from 'chess.js';
import { replies } from '../data/coachReplies';
import { useMemo, type ReactNode } from 'react';
import { moveNote } from '../utils/moveNote';
import { useI18n } from '../i18n';
import { CoachContinuation } from './CoachContinuation';

interface Props {
  before:string; san:string; after:string; children?:ReactNode;
  orientation?:'white'|'black';
}
export function MoveNote({before,san,after,children,orientation}: Props) {
  const en=useI18n().lang==='en';
  const note=useMemo(()=>moveNote(before,san,after,en),[before,san,after,en]);
  const showReplies=useMemo(()=>{
    if(!orientation || !before || !san || !replies[after.split(' ',4).join(' ')]) return false;
    if(note) return true;
    try {
      const game=new Chess(before);
      const m=game.move(san,{strict:true});
      return m.san===san && m.after===after && !game.isGameOver();
    } catch {return false;}
  },[orientation,before,san,after,note]);
  if (!note && !showReplies) return children ?? null;
  return <aside data-move-note="" className="bg-ana/10 rounded-xl px-3 py-2 text-sm leading-relaxed text-metin space-y-2">
    {note && <p><strong className="text-ana mr-2">{san}</strong> {note}</p>}
    {orientation && (note || showReplies) && <CoachContinuation key={after} fen={after} en={en} black={orientation==='black'}/>}
  </aside>;
}
