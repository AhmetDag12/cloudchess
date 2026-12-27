import { autosaveChapter, editStudy, loadStudies } from '../../storage/idb';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookMarked,
  Check,
  Copy,
  Download,
  FileUp,
  FlipVertical2,
  FolderPlus,
  GraduationCap,
  Pencil,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import {
  exportStudyToPgn,
  generateStudyId,
  splitPgnIntoChapters,
  type StudyChapter,
  type StudyRecord,
} from '../../storage/studies';

function countChapterPlies(pgn: string): number {
  const clean = pgn
    .replace(/^\[[^\]]*\]\s*$/gm, ' ')
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\([^()]*\)/g, ' ');
  return clean
    .split(/\s+/)
    .filter((tok) => tok && !/^\d+\.+$/.test(tok) && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(tok) && !/^\$\d+$/.test(tok))
    .length;
}

interface StudyNotebookDrawerProps {
  open: boolean;
  currentInitialFen: string;
  currentAnnotatedPgn: string;
  currentOrientation?: 'white' | 'black';
  onClose: () => void;
  onLoadChapter: (chapter: StudyChapter) => void;
  onTrack: (studyId: string, chapter: StudyChapter, allChapters?: StudyChapter[]) => void;
  onChapterMetaChange?: (studyId: string, chapter: StudyChapter, allChapters?: StudyChapter[]) => void;
  onRemove: (studyId: string, chapterId?: string) => void;
}

export function StudyNotebookDrawer({
  open,
  currentInitialFen,
  currentAnnotatedPgn,
  currentOrientation = 'white',
  onClose,
  onLoadChapter,
  onTrack,
  onChapterMetaChange,
  onRemove,
}: StudyNotebookDrawerProps) {
  const { lang } = useI18n();
  const en = lang === 'en';
  const [studies, setStudies] = useState<StudyRecord[]>([]);
  const [activeStudyId, setActiveStudyId] = useState<string | null>(null);
  const [studyQuery, setStudyQuery] = useState('');
  const [newStudyTitle, setNewStudyTitle] = useState('');
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [renamingStudy, setRenamingStudy] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState('');
  const [renamingChapterId, setRenamingChapterId] = useState<string | null>(null);
  const [chapterRenameDraft, setChapterRenameDraft] = useState('');
  const [confirmOverwriteId, setConfirmOverwriteId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(true);
  const [undo, setUndo] = useState<{ study: StudyRecord; chapter?: StudyChapter } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    loadStudies().then(rows => {
      if (!alive) return;
      setStudies(rows);
      setActiveStudyId(rows[0]?.id ?? null);
    }).catch(() => { if (alive) setError(true); })
      .finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const activeStudy = studies.find(s => s.id === activeStudyId);
  const commit = async (write: () => Promise<void>, select: string | null, message: string, done: () => void) => {
    if (busy) return;
    setBusy(true);
    setError(false);
    setStatusMsg('');
    try {
      await write();
      done();
      const rows = await loadStudies();
      setStudies(rows);
      setActiveStudyId(select ?? rows[0]?.id ?? null);
      setStatusMsg(message);
    } catch {
      setError(true);
    } finally { setBusy(false); }
  };

  const handleCreateStudy = () => {
    const title = newStudyTitle.trim();
    if (!title) return;
    const id = generateStudyId('study');
    const now = Date.now();
    void commit(() => editStudy(id, () => ({ id, title, chapters: [], createdAt: now, updatedAt: now })),
      id, en ? 'Study created.' : 'Defter oluşturuldu.', () => setNewStudyTitle(''));
  };

  const handleRenameStudy = () => {
    const title = renameDraft.trim();
    if (!activeStudy || !title) {
      setRenamingStudy(false);
      return;
    }
    void commit(() => editStudy(activeStudy.id, (s) => (s ? { ...s, title, updatedAt: Date.now() } : null)),
      activeStudy.id, en ? 'Study renamed.' : 'Defter adı güncellendi.', () => setRenamingStudy(false));
  };

  const handleSaveDescription = () => {
    if (!activeStudy) {
      setEditingDesc(false);
      return;
    }
    const description = descDraft.trim().slice(0, 400);
    void commit(
      () => editStudy(activeStudy.id, (s) => (s ? { ...s, description: description || undefined, updatedAt: Date.now() } : null)),
      activeStudy.id,
      en ? 'Description saved.' : 'Açıklama kaydedildi.',
      () => setEditingDesc(false)
    );
  };

  const handleDeleteStudy = (id: string) => {
    if (!activeStudy) return;
    void commit(() => editStudy(id, () => null), null, en ? 'Study deleted.' : 'Defter silindi.', () => {
      setUndo({ study: activeStudy });
      onRemove(id);
    });
  };

  const handleAddChapterFromCurrent = () => {
    if (!activeStudy) return;
    const ch: StudyChapter = {
      id: generateStudyId('ch'),
      title: newChapterTitle.trim() || (en ? 'Chapter ' : 'Bölüm ') + (activeStudy.chapters.length + 1),
      initialFen: currentInitialFen,
      orientation: currentOrientation,
      pgn: currentAnnotatedPgn,
      updatedAt: Date.now(),
    };
    const nextChapters = [...activeStudy.chapters, ch];
    void commit(() => editStudy(activeStudy.id, study => {
      if (!study) throw new Error('Missing study');
      return { ...study, chapters: [...study.chapters, ch] };
    }), activeStudy.id, en ? 'Saved. Changes will sync to this chapter locally.' : 'Kaydedildi. Değişiklikler bu bölüme otomatik kaydedilecek.', () => {
      setNewChapterTitle('');
      onTrack(activeStudy.id, ch, nextChapters);
    });
  };

  const handleRenameChapter = (chId: string) => {
    if (!activeStudy) return;
    const title = chapterRenameDraft.trim();
    if (!title) {
      setRenamingChapterId(null);
      return;
    }
    void commit(() => editStudy(activeStudy.id, (study) => {
      if (!study) throw new Error('Missing study');
      return {
        ...study,
        chapters: study.chapters.map((c) => (c.id === chId ? { ...c, title: title.slice(0, 120), updatedAt: Date.now() } : c)),
      };
    }), activeStudy.id, en ? 'Chapter renamed.' : 'Bölüm adı güncellendi.', () => setRenamingChapterId(null));
  };

  const handleCloneChapter = (ch: StudyChapter) => {
    if (!activeStudy) return;
    const copy: StudyChapter = {
      ...ch,
      id: generateStudyId('ch'),
      title: `${ch.title} (${en ? 'Copy' : 'Kopya'})`.slice(0, 120),
      updatedAt: Date.now(),
    };
    void commit(() => editStudy(activeStudy.id, (study) => {
      if (!study) throw new Error('Missing study');
      const idx = study.chapters.findIndex((c) => c.id === ch.id);
      const next = [...study.chapters];
      next.splice(idx >= 0 ? idx + 1 : next.length, 0, copy);
      return { ...study, chapters: next };
    }), activeStudy.id, en ? 'Chapter duplicated.' : 'Bölüm kopyalandı.', () => {});
  };

  const handleToggleChapterOrientation = (ch: StudyChapter) => {
    if (!activeStudy) return;
    const nextOri: 'white' | 'black' = ch.orientation === 'black' ? 'white' : 'black';
    const updatedCh: StudyChapter = { ...ch, orientation: nextOri, updatedAt: Date.now() };
    const nextChapters = activeStudy.chapters.map((c) => (c.id === ch.id ? updatedCh : c));
    void commit(() => editStudy(activeStudy.id, (study) => {
      if (!study) throw new Error('Missing study');
      return {
        ...study,
        chapters: study.chapters.map((c) => (c.id === ch.id ? updatedCh : c)),
      };
    }), activeStudy.id, en ? `Orientation: ${nextOri}` : `Tahta yönü: ${nextOri === 'black' ? 'Siyah' : 'Beyaz'}`, () => {
      onChapterMetaChange?.(activeStudy.id, updatedCh, nextChapters);
    });
  };

  const handleToggleChapterMode = (ch: StudyChapter) => {
    if (!activeStudy) return;
    const nextMode = ch.mode === 'interactive' ? 'normal' : 'interactive';
    const updatedCh: StudyChapter = { ...ch, mode: nextMode, updatedAt: Date.now() };
    const nextChapters = activeStudy.chapters.map((c) => (c.id === ch.id ? updatedCh : c));
    void commit(() => editStudy(activeStudy.id, (study) => {
      if (!study) throw new Error('Missing study');
      return {
        ...study,
        chapters: study.chapters.map((c) => (c.id === ch.id ? updatedCh : c)),
      };
    }), activeStudy.id,
      nextMode === 'interactive'
        ? (en ? 'Interactive lesson mode enabled.' : 'Etkileşimli ders modu açıldı.')
        : (en ? 'Normal study mode enabled.' : 'Normal çalışma moduna geçildi.'),
      () => {
        onChapterMetaChange?.(activeStudy.id, updatedCh, nextChapters);
      });
  };

  const handleImportPgnFile = async (file: File) => {
    if (!activeStudy) return;
    try {
      const text = await file.text();
      const imported = splitPgnIntoChapters(text, en ? 'Chapter' : 'Bölüm');
      if (imported.length === 0) {
        setStatusMsg(en ? 'No valid games found in PGN.' : 'PGN içinde geçerli oyun bulunamadı.');
        return;
      }
      void commit(
        () => editStudy(activeStudy.id, (study) => {
          if (!study) throw new Error('Missing study');
          return { ...study, chapters: [...study.chapters, ...imported] };
        }),
        activeStudy.id,
        en ? `Imported ${imported.length} chapter(s).` : `${imported.length} bölüm içe aktarıldı.`,
        () => {}
      );
    } catch {
      setError(true);
    }
  };

  const handleOverwriteChapter = (ch: StudyChapter) => {
    if (!activeStudy) return;
    if (confirmOverwriteId !== ch.id) {
      setConfirmOverwriteId(ch.id);
      return;
    }
    setConfirmOverwriteId(null);
    void commit(() => autosaveChapter(activeStudy.id, ch.id, currentAnnotatedPgn, currentInitialFen),
      activeStudy.id, en ? 'Chapter updated.' : 'Bölüm güncellendi.', () => onTrack(activeStudy.id, ch, activeStudy.chapters));
  };

  const handleMoveChapter = (idx: number, delta: -1 | 1) => {
    if (!activeStudy) return;
    const target = idx + delta;
    if (target < 0 || target >= activeStudy.chapters.length) return;
    void commit(() => editStudy(activeStudy.id, (study) => {
      if (!study) throw new Error('Missing study');
      const next = [...study.chapters];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...study, chapters: next, updatedAt: Date.now() };
    }), activeStudy.id, en ? 'Chapter order updated.' : 'Bölüm sırası güncellendi.', () => {});
  };

  const handleDeleteChapter = (chapter: StudyChapter) => {
    if (!activeStudy) return;
    void commit(() => editStudy(activeStudy.id, study => {
      if (!study) throw new Error('Missing study');
      return { ...study, chapters: study.chapters.filter(ch => ch.id !== chapter.id) };
    }), activeStudy.id, en ? 'Chapter deleted.' : 'Bölüm silindi.', () => {
      setUndo({ study: activeStudy, chapter });
      onRemove(activeStudy.id, chapter.id);
    });
  };

  const restoreDeleted = () => {
    if (!undo) return;
    const { study, chapter } = undo;
    void commit(() => editStudy(study.id, current => {
      if (!chapter) return current ?? study;
      if (!current) throw new Error('Missing study');
      const chapters = [...current.chapters];
      chapters.splice(study.chapters.findIndex(ch => ch.id === chapter.id), 0, chapter);
      return { ...current, chapters };
    }), study.id, en ? 'Restored.' : 'Geri alındı.', () => setUndo(null));
  };

  const handleExportStudy = (study: StudyRecord) => {
    const pgn = exportStudyToPgn(study);
    if (!pgn) return;
    const blob = new Blob([pgn], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${study.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-') || 'study'}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={en ? 'Study Notebook' : 'Çalışma Defteri'}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full bg-yuzey border-l border-cizgi flex flex-col shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi shrink-0">
          <div className="flex items-center gap-2 text-sm font-bold text-metin">
            <BookMarked className="w-4 h-4 text-ana" />
            {en ? 'Local Study Notebook' : 'Yerel Çalışma Defteri'}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={en ? 'Close' : 'Kapat'}
            className="p-1.5 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 px-4 text-xs" aria-live="polite">
          {error ? <span role="alert" className="py-2 text-tehlike">{en ? 'Storage error. Check free space and reopen the notebook.' : 'Depolama hatası. Boş alanı kontrol edip defteri tekrar açın.'}</span>
            : <span className="text-ana">{busy ? (en ? 'Working…' : 'İşleniyor…') : statusMsg}</span>}
          {undo && <button type="button" disabled={busy} onClick={restoreDeleted} className="shrink-0 text-safran font-bold py-3">
            {en ? 'Undo delete' : 'Silmeyi geri al'}
          </button>}
        </div>
        <div aria-busy={busy} className="p-4 flex-1 overflow-y-auto space-y-4 text-xs">
          {/* Yeni çalışma defteri */}
          <div className="flex gap-1.5">
            <input
              type="text"
              value={newStudyTitle}
              onChange={(e) => setNewStudyTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateStudy()}
              placeholder={en ? 'New study title (e.g. Sicilian Prep)...' : 'Yeni çalışma adı (ör. Sicilya Hazırlığı)...'}
              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-zemin border border-cizgi text-metin focus:outline-none focus:border-ana"
            />
            <button
              type="button"
              onClick={handleCreateStudy}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-ana text-ana-ustu font-semibold shrink-0"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              {en ? 'Create' : 'Ekle'}
            </button>
          </div>

          {studies.length === 0 ? (
            <p className="text-center text-metin-soluk py-10">
              {en
                ? 'No studies yet. Create a notebook to save annotated branches and chapters locally.'
                : 'Henüz çalışma defteri yok. Dallanmalı analiz ve notlarını bu cihazda saklamak için bir defter oluştur.'}
            </p>
          ) : (
            <>
              {studies.length >= 3 && (
                <input
                  type="search"
                  value={studyQuery}
                  onChange={(e) => setStudyQuery(e.target.value)}
                  placeholder={en ? 'Filter studies or chapters...' : 'Defter veya bölüm ara...'}
                  aria-label={en ? 'Filter studies' : 'Defterlerde ara'}
                  className="w-full px-3 py-1.5 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
                />
              )}
              <div className="flex flex-wrap gap-1.5">
                {studies
                  .filter((s) => {
                    const q = studyQuery.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      s.title.toLowerCase().includes(q) ||
                      s.chapters.some((c) => c.title.toLowerCase().includes(q))
                    );
                  })
                  .map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveStudyId(s.id)}
                      className={`px-2.5 py-1.5 rounded-lg border font-semibold transition-colors ${
                        s.id === activeStudyId
                          ? 'bg-safran/20 border-safran/60 text-safran'
                          : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                      }`}
                    >
                      {s.title} <span className="font-mono text-[10px] opacity-75">({s.chapters.length})</span>
                    </button>
                  ))}
              </div>

              {activeStudy && (
                <div className="rounded-xl border border-cizgi bg-zemin/50 p-3 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    {renamingStudy ? (
                      <div className="flex-1 flex items-center gap-1 min-w-0">
                        <input
                          type="text"
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRenameStudy();
                            if (e.key === 'Escape') setRenamingStudy(false);
                          }}
                          aria-label={en ? 'Study title' : 'Defter adı'}
                          className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-yuzey border border-ana text-xs text-metin"
                        />
                        <button
                          type="button"
                          onClick={handleRenameStudy}
                          aria-label={en ? 'Save title' : 'Adı kaydet'}
                          className="p-1.5 rounded-lg bg-ana text-ana-ustu"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <h3 className="font-bold text-sm text-metin truncate">{activeStudy.title}</h3>
                        <button
                          type="button"
                          onClick={() => {
                            setRenameDraft(activeStudy.title);
                            setRenamingStudy(true);
                          }}
                          aria-label={en ? 'Rename study' : 'Defter adını düzenle'}
                          className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2 shrink-0"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                    <div className="flex items-center gap-1 shrink-0">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pgn,text/plain"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) void handleImportPgnFile(f);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        title={en ? 'Import multi-game PGN as chapters' : 'Çok oyunlu PGN dosyasını bölüm olarak içe aktar'}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-[11px] font-medium text-metin hover:border-ana/50"
                      >
                        <FileUp className="w-3 h-3 text-ana" /> PGN+
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportStudy(activeStudy)}
                        disabled={activeStudy.chapters.length === 0}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-[11px] font-medium text-metin disabled:opacity-40"
                      >
                        <Download className="w-3 h-3" /> PGN
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteStudy(activeStudy.id)}
                        aria-label={en ? 'Delete study' : 'Çalışmayı sil'}
                        className="p-1.5 rounded-lg border border-cizgi text-metin-soluk hover:text-tehlike hover:border-tehlike/50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Study description */}
                  {editingDesc ? (
                    <div className="flex items-end gap-1.5">
                      <textarea
                        rows={2}
                        value={descDraft}
                        onChange={(e) => setDescDraft(e.target.value)}
                        placeholder={en ? 'Short study description...' : 'Kısa defter açıklaması...'}
                        className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-yuzey border border-ana text-[11px] text-metin"
                      />
                      <button
                        type="button"
                        onClick={handleSaveDescription}
                        className="px-2 py-1.5 rounded-lg bg-ana text-ana-ustu text-[11px] font-semibold"
                      >
                        {en ? 'Save' : 'Kaydet'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setDescDraft(activeStudy.description || '');
                        setEditingDesc(true);
                      }}
                      className="text-[11px] text-metin-soluk hover:text-metin text-left block w-full"
                    >
                      {activeStudy.description || (en ? '+ Add study description' : '+ Defter açıklaması ekle')}
                    </button>
                  )}

                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newChapterTitle}
                      onChange={(e) => setNewChapterTitle(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddChapterFromCurrent()}
                      placeholder={en ? 'Chapter title...' : 'Bölüm başlığı...'}
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin focus:outline-none focus:border-ana"
                    />
                    <button
                      type="button"
                      onClick={handleAddChapterFromCurrent}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ana/15 border border-ana/50 text-ana font-semibold shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {en ? 'Save current' : 'Kaydet'}
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {activeStudy.chapters.length === 0 ? (
                      <p className="text-[11px] text-metin-soluk text-center py-4">
                        {en ? 'No chapters saved yet.' : 'Bu defterde henüz bölüm yok.'}
                      </p>
                    ) : (
                      activeStudy.chapters.map((ch, idx) => {
                        const plies = countChapterPlies(ch.pgn);
                        const confirmingOverwrite = confirmOverwriteId === ch.id;
                        const isRenamingCh = renamingChapterId === ch.id;
                        return (
                          <div
                            key={ch.id}
                            className="p-2.5 rounded-xl bg-yuzey border border-cizgi space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                {isRenamingCh ? (
                                  <div className="flex items-center gap-1">
                                    <input
                                      type="text"
                                      value={chapterRenameDraft}
                                      onChange={(e) => setChapterRenameDraft(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleRenameChapter(ch.id);
                                        if (e.key === 'Escape') setRenamingChapterId(null);
                                      }}
                                      className="flex-1 min-w-0 px-2 py-0.5 rounded bg-zemin border border-ana text-xs text-metin"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleRenameChapter(ch.id)}
                                      className="p-1 rounded bg-ana text-ana-ustu"
                                    >
                                      <Check className="w-3 h-3" />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="font-semibold text-metin truncate flex items-center gap-1.5">
                                    <span className="truncate">{ch.title}</span>
                                    {ch.mode === 'interactive' && (
                                      <span className="px-1.5 py-0.5 rounded bg-safran/15 border border-safran/40 text-safran text-[9px] font-bold shrink-0">
                                        {en ? 'QUIZ' : 'DERS'}
                                      </span>
                                    )}
                                  </div>
                                )}
                                <div className="text-[10px] text-metin-soluk flex flex-wrap items-center gap-1.5">
                                  <span>{new Date(ch.updatedAt).toLocaleDateString(en ? 'en-US' : 'tr-TR')}</span>
                                  {plies > 0 && (
                                    <span className="font-mono">
                                      · {Math.ceil(plies / 2)} {en ? 'moves' : 'hamle'}
                                    </span>
                                  )}
                                  <span className="font-mono">
                                    · {ch.orientation === 'black' ? (en ? 'Black' : 'Siyah') : (en ? 'White' : 'Beyaz')}
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  onLoadChapter(ch);
                                  onTrack(activeStudy.id, ch, activeStudy.chapters);
                                  onClose();
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ana text-ana-ustu text-[11px] font-semibold shrink-0"
                              >
                                <Upload className="w-3 h-3" />
                                {en ? 'Load' : 'Aç'}
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-cizgi/50">
                              <button
                                type="button"
                                onClick={() => {
                                  setChapterRenameDraft(ch.title);
                                  setRenamingChapterId(ch.id);
                                }}
                                title={en ? 'Rename chapter' : 'Bölümü yeniden adlandır'}
                                className="p-1 rounded-lg border border-cizgi text-metin-soluk hover:text-metin"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCloneChapter(ch)}
                                title={en ? 'Duplicate chapter' : 'Bölümü kopyala'}
                                className="p-1 rounded-lg border border-cizgi text-metin-soluk hover:text-metin"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleChapterOrientation(ch)}
                                title={en ? 'Toggle board orientation' : 'Tahta yönünü değiştir'}
                                className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-lg border border-cizgi text-[10px] text-metin-soluk hover:text-metin"
                              >
                                <FlipVertical2 className="w-3 h-3" />
                                {ch.orientation === 'black' ? (en ? 'B' : 'S') : (en ? 'W' : 'B')}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleChapterMode(ch)}
                                title={en ? 'Toggle Interactive Lesson mode' : 'Etkileşimli Ders modunu aç/kapat'}
                                className={`inline-flex items-center gap-0.5 px-1.5 py-1 rounded-lg border text-[10px] transition-colors ${
                                  ch.mode === 'interactive'
                                    ? 'bg-safran/15 border-safran/50 text-safran font-semibold'
                                    : 'border-cizgi text-metin-soluk hover:text-metin'
                                }`}
                              >
                                <GraduationCap className="w-3 h-3" />
                                {en ? 'Quiz' : 'Ders'}
                              </button>
                              {activeStudy.chapters.length > 1 && (
                                <>
                                  <button
                                    type="button"
                                    disabled={idx === 0 || busy}
                                    onClick={() => handleMoveChapter(idx, -1)}
                                    aria-label={en ? 'Move chapter up' : 'Bölümü yukarı taşı'}
                                    className="p-1 rounded-lg border border-cizgi text-metin-soluk hover:text-metin disabled:opacity-30"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === activeStudy.chapters.length - 1 || busy}
                                    onClick={() => handleMoveChapter(idx, 1)}
                                    aria-label={en ? 'Move chapter down' : 'Bölümü aşağı taşı'}
                                    className="p-1 rounded-lg border border-cizgi text-metin-soluk hover:text-metin disabled:opacity-30"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => handleOverwriteChapter(ch)}
                                title={en ? 'Overwrite with current analysis' : 'Mevcut analizle güncelle'}
                                className={`inline-flex items-center gap-0.5 px-1.5 py-1 rounded-lg border text-[10px] ml-auto ${
                                  confirmingOverwrite
                                    ? 'border-safran bg-safran/15 text-safran font-semibold'
                                    : 'border-cizgi text-metin-soluk hover:text-metin'
                                }`}
                              >
                                <Save className="w-3 h-3" />
                                {confirmingOverwrite ? (en ? 'Confirm?' : 'Emin misin?') : ''}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteChapter(ch)}
                                aria-label={en ? 'Delete chapter' : 'Bölümü sil'}
                                className="p-1 rounded-lg border border-cizgi text-metin-soluk hover:text-tehlike hover:border-tehlike/50"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
