import { useEffect, useState } from 'react';
import { BookMarked, Download, FolderPlus, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { useI18n } from '../../i18n';
import {
  deleteStudy,
  exportStudyToPgn,
  generateStudyId,
  loadStudies,
  upsertStudy,
  type StudyChapter,
  type StudyRecord,
} from '../../storage/studies';

interface StudyNotebookDrawerProps {
  open: boolean;
  currentInitialFen: string;
  currentAnnotatedPgn: string;
  onClose: () => void;
  onLoadChapter: (chapter: StudyChapter) => void;
}

export function StudyNotebookDrawer({
  open,
  currentInitialFen,
  currentAnnotatedPgn,
  onClose,
  onLoadChapter,
}: StudyNotebookDrawerProps) {
  const { lang } = useI18n();
  const en = lang === 'en';
  const [studies, setStudies] = useState<StudyRecord[]>(() => loadStudies());
  const [activeStudyId, setActiveStudyId] = useState<string | null>(() => loadStudies()[0]?.id ?? null);
  const [newStudyTitle, setNewStudyTitle] = useState('');
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const loaded = loadStudies();
    setStudies(loaded);
    if (loaded.length > 0 && !loaded.some((s) => s.id === activeStudyId)) {
      setActiveStudyId(loaded[0].id);
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, activeStudyId]);

  if (!open) return null;

  const activeStudy = studies.find((s) => s.id === activeStudyId) ?? null;

  const handleCreateStudy = () => {
    const title = newStudyTitle.trim();
    if (!title) return;
    const now = Date.now();
    const created: StudyRecord = {
      id: generateStudyId('study'),
      title,
      chapters: [],
      createdAt: now,
      updatedAt: now,
    };
    const next = upsertStudy(created);
    setStudies(next);
    setActiveStudyId(created.id);
    setNewStudyTitle('');
    setStatusMsg(en ? 'Study created.' : 'Çalışma defteri oluşturuldu.');
  };

  const handleDeleteStudy = (id: string) => {
    const next = deleteStudy(id);
    setStudies(next);
    setActiveStudyId(next[0]?.id ?? null);
  };

  const handleAddChapterFromCurrent = () => {
    if (!activeStudy) return;
    const title =
      newChapterTitle.trim() ||
      (en ? `Chapter ${activeStudy.chapters.length + 1}` : `Bölüm ${activeStudy.chapters.length + 1}`);
    const ch: StudyChapter = {
      id: generateStudyId('ch'),
      title,
      initialFen: currentInitialFen,
      pgn: currentAnnotatedPgn,
      updatedAt: Date.now(),
    };
    const updated: StudyRecord = {
      ...activeStudy,
      chapters: [...activeStudy.chapters, ch],
      updatedAt: Date.now(),
    };
    setStudies(upsertStudy(updated));
    setNewChapterTitle('');
    setStatusMsg(en ? 'Current analysis saved as new chapter.' : 'Mevcut analiz yeni bölüm olarak kaydedildi.');
  };

  const handleOverwriteChapter = (chapterId: string) => {
    if (!activeStudy) return;
    const updated: StudyRecord = {
      ...activeStudy,
      chapters: activeStudy.chapters.map((c) =>
        c.id === chapterId
          ? { ...c, initialFen: currentInitialFen, pgn: currentAnnotatedPgn, updatedAt: Date.now() }
          : c
      ),
      updatedAt: Date.now(),
    };
    setStudies(upsertStudy(updated));
    setStatusMsg(en ? 'Chapter updated.' : 'Bölüm güncellendi.');
  };

  const handleDeleteChapter = (chapterId: string) => {
    if (!activeStudy) return;
    const updated: StudyRecord = {
      ...activeStudy,
      chapters: activeStudy.chapters.filter((c) => c.id !== chapterId),
      updatedAt: Date.now(),
    };
    setStudies(upsertStudy(updated));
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

        <div className="p-4 flex-1 overflow-y-auto space-y-4 text-xs">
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
              <div className="flex flex-wrap gap-1.5">
                {studies.map((s) => (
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
                    <h3 className="font-bold text-sm text-metin truncate">{activeStudy.title}</h3>
                    <div className="flex items-center gap-1 shrink-0">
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
                      activeStudy.chapters.map((ch) => (
                        <div
                          key={ch.id}
                          className="p-2.5 rounded-xl bg-yuzey border border-cizgi flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-metin truncate">{ch.title}</div>
                            <div className="text-[10px] text-metin-soluk">
                              {new Date(ch.updatedAt).toLocaleDateString(en ? 'en-US' : 'tr-TR')}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onLoadChapter(ch);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-ana text-ana-ustu text-[11px] font-semibold"
                            >
                              <Upload className="w-3 h-3" />
                              {en ? 'Load' : 'Aç'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOverwriteChapter(ch.id)}
                              title={en ? 'Overwrite with current analysis' : 'Mevcut analizle güncelle'}
                              aria-label={en ? 'Update chapter' : 'Bölümü güncelle'}
                              className="p-1.5 rounded-lg border border-cizgi text-metin-soluk hover:text-ana hover:border-ana/50"
                            >
                              <Save className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteChapter(ch.id)}
                              aria-label={en ? 'Delete chapter' : 'Bölümü sil'}
                              className="p-1.5 rounded-lg border border-cizgi text-metin-soluk hover:text-tehlike hover:border-tehlike/50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {statusMsg && (
            <div role="status" className="text-[11px] text-ana bg-ana/10 border border-ana/40 rounded-lg px-2.5 py-2">
              {statusMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
