import { useMemo, type ReactNode } from 'react';
import { moveNote } from '../utils/moveNote';
import { useI18n } from '../i18n';

export function MoveNote({before,san,after,children}:{before:string;san:string;after:string;children?:ReactNode}) {
  const en=useI18n().lang==='en';
  const note=useMemo(()=>moveNote(before,san,after,en),[before,san,after,en]);
  if (!note) return children ?? null;
  return <aside data-move-note="" className="bg-ana/10 rounded-xl px-3 py-2 text-sm leading-relaxed text-metin">
    <strong className="text-ana mr-2">{san}</strong>{note}
  </aside>;
}
