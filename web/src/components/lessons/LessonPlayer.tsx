import { MistakeDialog } from './MistakeAnalysis';
import { LessonExplore } from './LessonExplore';
import { drillAnswers } from '../../utils/lessonSession';
import { techniqueLine } from '../../utils/guidedLessons';
import { matchBranch, decisionLesson } from '../../utils/studyLibrary';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Move } from 'chess.js';
import { ArrowLeft, ArrowRight, Lightbulb, RotateCcw } from 'lucide-react';
import { useI18n } from '../../i18n';
import { Board } from '../Board';
import { PromotionModal } from '../PromotionModal';
import { isLegalPromotion } from '../../utils/chessHelpers';
import type { MistakeCardRecord } from '../../storage/idb';
import { explain, replay, type Lesson } from '../../utils/guidedLessons';
import { gradeLesson } from '../../utils/lessonMemory';
import type { Grade } from '../../utils/mistakeFsrs';

interface Props {
  lesson: Lesson;
  entry?: Lesson['origin'];
  animateReply: boolean;
  practiceReplies: () => void;
  replyCount: number;
  test: boolean;
  ready: boolean;
  parent?: Lesson;
  openSource?: (branch?: number) => void;
  remaining: number;
  next: () => void;
  save: (lesson: Lesson, grade: Grade) => MistakeCardRecord | null;
}
export function LessonPlayer({
  lesson: l,
  test,
  ready,
  remaining,
  next,
  save,
  openSource,
  parent,
  entry,
  animateReply,
  practiceReplies,
  replyCount,
}: Props) {
  const en = useI18n().lang === 'en';
  const lines = useMemo(() => replay(l), [l]);
  const [mode, change] = useState<'learn' | 'play' | 'done'>(test ? 'play' : 'learn');
  const [branch, choose] = useState(entry?.branch ?? 0),
    [ply, seek] = useState(entry?.ply ?? 0);
  const opponent = l.origin?.last;
  const [replaying, playReply] = useState(animateReply && test && !!opponent);
  useEffect(() => {
    if (!replaying) return;
    const timer = setTimeout(() => playReply(false), 700);
    return () => clearTimeout(timer);
  }, [replaying]);
  const [hint, show] = useState(0),
    [error, warn] = useState(''),
    [reset, bump] = useState(0);
  const [help, assist] = useState(false),
    [miss, fail] = useState(false);
  const [exploring, explore] = useState<'setup' | 'free'>();
  const [comparing, compare] = useState(false);
  const [candidate, setCandidate] = useState<Move>();
  const recorded = useRef(new Set<string>());
  const [trap, setTrap] = useState<number>();
  const [focused, setFocused] = useState(false);
  const [promo, promote] = useState<string | null>(null);
  const [card, graded] = useState<MistakeCardRecord | null>(null);
  const [alternative, accept] = useState<Move>();
  const [variation, setVariation] = useState<(typeof lines)[number]>();
  const line = variation ?? lines[branch],
    step = line[ply],
    prev = line[ply - 1];
  const side = line[0].move.color,
    color = side === 'w' ? 'white' : 'black';
  const learn = mode === 'learn',
    done = mode === 'done';
  const reply = mode === 'play' && step?.move.color !== side;
  const canPlay = ready && mode === 'play' && !reply && !replaying;
  const fen =
    replaying && opponent ? opponent.before : (alternative?.after ?? step?.move.before ?? prev.move.after);
  const arrow =
    step && !replaying && (learn || hint >= 2)
      ? [{ orig: step.move.from, dest: learn || hint === 3 ? step.move.to : undefined, brush: 'green' }]
      : [];
  // Only automatic replies advance on a timer. Cancel when switching mode or lesson.
  useEffect(() => {
    if (!reply || !step) return;
    const id = setTimeout(() => seek((i) => i + 1), 600);
    return () => clearTimeout(id);
  }, [ply, reply, step]);
  function restart(to: 'learn' | 'play', which = branch) {
    change(to);
    playReply(false);
    choose(to === 'play' && l.lines[which].verdict === 'mistake' ? 0 : which);
    setCandidate(undefined);
    setTrap(undefined);
    setVariation(undefined);
    seek(0);
    show(0);
    warn('');
    accept(undefined);
    promote(null);
    bump((v) => v + 1);
    if (done) {
      recorded.current.clear();
      setFocused(false);
      fail(false);
      assist(false);
    }
    if (mode === 'play' && to === 'learn') assist(true);
  }
  function missedDecision() {
    fail(true);
    if (variation || (!ply && !l.id.startsWith('study:') && !l.sourceId)) return;
    const spot = l.sourceId ? l : decisionLesson(l, branch, ply, en);
    if (!spot || recorded.current.has(spot.id)) return;
    const result = save(spot, gradeLesson(true, false));
    if (result) {
      // The student may leave after a mistake. Save it now and avoid
      // scheduling the same attempt again when they find the move.
      if (spot === l) graded(result);
      recorded.current.add(spot.id);
      setFocused(true);
    }
  }
  function play(uci: string) {
    if (!canPlay) return;
    bump((v) => v + 1);
    const board = new Chess(fen);
    let move: Move;
    try {
      move = board.move(uci);
    } catch {
      return;
    }
    setCandidate(undefined);
    setTrap(undefined);
    const chosen = variation ? branch : matchBranch(l, lines, branch, ply, move.lan);
    let seq = variation ?? lines[chosen] ?? line;
    let expected = chosen >= 0 && seq[ply]?.move.lan === move.lan;
    if (!expected && l.id.startsWith('endgame:tech_')) {
      const id = l.id.slice(8);
      const history = line.slice(0, ply).map((s) => s.move.lan);
      const reply = drillAnswers(id, history)?.[move.lan];
      if (reply !== undefined) {
        history.push(move.lan);
        if (reply) history.push(reply);
        const moves = reply ? techniqueLine(id, history) : history;
        seq = replay({ ...l, lines: [{ moves, notes: [] }] })[0];
        setVariation(seq);
        expected = true;
      }
    }
    const other = (l.acceptsMate && board.isCheckmate()) || (!ply && l.alternatives?.includes(move.lan));
    if (!expected && !other) {
      setCandidate(move);
      missedDecision();
      const source = parent ?? l;
      const paths = parent ? replay(parent) : lines;
      const index = l.origin?.ply ?? ply;
      const refutation = matchBranch(source, paths, l.origin?.branch ?? branch, index, move.lan, true);
      if (refutation >= 0) {
        const cause = paths[refutation][index];
        warn(move.san + (source.lines[refutation].marks?.[index] ?? '') + ' · ' + cause.note);
        setTrap(refutation);
        return;
      }
      const replies = board.moves({ verbose: true });
      const threat =
        replies.find((m) => m.san.endsWith('#')) ?? replies.find((m) => m.to === move.to && m.captured);
      const why = board.isGameOver()
        ? explain(move, en)
        : threat
          ? en
            ? `Consider the reply ${threat.san}. How does the example avoid this position?`
            : `Rakibin ${threat.san} yanıtını hesapla. Örnekte bu konuma gelmekten nasıl kaçınıyoruz?`
          : (en ? 'This differs from the example. ' : 'Bu hamle örnekten farklı. ') + explain(move, en);
      warn(move.san + ' · ' + why);
      return;
    }
    if (!expected) accept(move);
    else if (chosen >= 0) choose(chosen);
    show(0);
    warn('');

    if (!expected || ply + 2 >= seq.length) {
      seek(expected ? seq.length : ply + 1);
      change('done');
      if (!recorded.current.has(l.id)) graded(save(l, gradeLesson(miss, help)));
    } else seek(ply + 1);
  }
  const label = learn
    ? en
      ? 'Learn'
      : 'Öğren'
    : done
      ? en
        ? 'Review'
        : 'Pekiştir'
      : en
        ? 'Play from memory'
        : 'Hatırla ve oyna';
  const last = replaying ? undefined : (alternative ?? prev?.move ?? opponent);
  const currentLine = l.lines[branch];
  const isMistake = currentLine.verdict === 'mistake';
  const notation = (i: number) => line[i].move.san + (currentLine.marks?.[i] ?? '');
  if (exploring)
    return (
      <LessonExplore
        fen={fen}
        color={color}
        setup={exploring === 'setup' ? l.setup : undefined}
        initial={candidate}
        close={() => explore(undefined)}
      />
    );
  const note = step?.note || (step && explain(step.move, en));
  return (
    <>
      <div className="mb-3 flex items-start justify-between flex-wrap gap-1">
        <h2 className="baslik-bolum">
          {!learn && !done && (l.sourceId || l.id.startsWith('study:'))
            ? en
              ? 'Find the continuation'
              : 'Devam yolunu bul'
            : l.title}
        </h2>
        <span className="ust-etiket">
          {side === 'w' ? (en ? 'White' : 'Beyaz') : en ? 'Black' : 'Siyah'} · {label}
        </span>
      </div>
      <div className="lesson-workspace">
        <div className="lesson-diagram">
          <Board
            className="max-w-full"
            fen={fen}
            orientation={color}
            blindfold="off"
            viewOnly={learn || done || replaying}
            movableColor={canPlay ? color : undefined}
            arrows={arrow}
            lastMove={last ? [last.from, last.to] : undefined}
            resetSignal={reset}
            onMove={(from, to) => {
              if (isLegalPromotion(fen, from, to)) promote(from + to);
              else play(from + to);
            }}
          />
          {promo && (
            <PromotionModal
              color={side}
              onSelect={(p) => {
                promote(null);
                play(promo + p);
              }}
              onCancel={() => {
                promote(null);
                bump((n) => n + 1);
              }}
            />
          )}
        </div>
        <section className="kart p-4 space-y-3 text-sm leading-relaxed">
          <div className="flex gap-1">
            {['learn', 'play', 'done'].map((v, i) => (
              <span
                key={v}
                className={
                  'flex-1 h-1 rounded-full ' + (i <= (learn ? 0 : done ? 2 : 1) ? 'bg-ana' : 'bg-yuzey-3')
                }
              />
            ))}
          </div>
          <div aria-live="polite" className="space-y-2">
            {learn ? (
              <>
                <p className="font-bold">{l.question}</p>
                {l.setup && (
                  <button
                    className="inline-flex items-center gap-2 font-bold text-[var(--ink-green)] underline underline-offset-4"
                    onClick={() => explore('setup')}
                  >
                    {en ? 'How we got here' : 'Bu konuma nasıl geldik?'}
                  </button>
                )}
                {lines.length > 1 && (
                  <div className="choice-bar lesson-branches">
                    {lines.map((a, i) => (
                      <button key={i} aria-pressed={i === branch} onClick={() => restart('learn', i)}>
                        {l.lines[i].label ? (
                          <>
                            <span
                              className={
                                'block text-xs font-bold ' +
                                (branch !== i && l.lines[i].verdict === 'mistake'
                                  ? 'text-[var(--ink-red)]'
                                  : '')
                              }
                            >
                              {l.lines[i].verdict === 'mistake'
                                ? en
                                  ? 'Pitfall'
                                  : 'Tuzak'
                                : l.lines[i].verdict === 'main'
                                  ? en
                                    ? 'Main line'
                                    : 'Ana yol'
                                  : en
                                    ? 'Alternative'
                                    : 'Diğer yol'}
                            </span>
                            {l.lines[i].label}
                          </>
                        ) : (
                          a[0].move.san
                        )}
                      </button>
                    ))}
                  </div>
                )}
                {step ? (
                  <div className="p-3 rounded-xl bg-yuzey-2">
                    <span className="ust-etiket">
                      {step.move.color === side
                        ? en
                          ? 'Your move'
                          : 'Senin hamlen'
                        : en
                          ? 'Example reply'
                          : 'Örnek yanıt'}{' '}
                      · {ply + 1}/{line.length}
                    </span>
                    <h3 className="baslik-alt">
                      {notation(ply)} · {step.move.from} → {step.move.to}
                    </h3>
                    <p>{note}</p>
                  </div>
                ) : (
                  <p>{l.rule}</p>
                )}
                {currentLine.label && (
                  <nav className="lesson-moves" aria-label={en ? 'Review the line' : 'Varyantı incele'}>
                    {line.map((s, i) => (
                      <button key={i} aria-current={ply === i ? 'step' : undefined} onClick={() => seek(i)}>
                        {(i === 0 || s.move.color === 'w') && (
                          <span>
                            {s.move.before.split(' ')[5]}
                            {s.move.color === 'w' ? '.' : '…'}
                          </span>
                        )}
                        {notation(i)}
                      </button>
                    ))}
                  </nav>
                )}
              </>
            ) : done ? (
              <>
                <h3 className="baslik-alt">
                  {miss
                    ? en
                      ? 'You worked through it'
                      : 'Yeniden deneyerek çözdün'
                    : help
                      ? en
                        ? 'Solved with a hint'
                        : 'İpucuyla çözdün'
                      : en
                        ? 'Line complete'
                        : 'Seri tamamlandı'}
                </h3>
                <p className="font-mono text-sm">
                  {alternative?.san ?? line.map((_, i) => notation(i)).join(' ')}
                </p>
                {opponent && l.origin?.note && (
                  <div className="rounded-xl bg-yuzey-2 p-3">
                    <strong>
                      {en ? 'Opponent' : 'Rakip'} · {opponent.san}
                    </strong>
                    <p>{l.origin.note}</p>
                  </div>
                )}
                {l.sourceId && !alternative && step === undefined && prev?.note && <p>{prev.note}</p>}
                <p>{alternative ? explain(alternative, en) : l.rule}</p>
                {focused && (
                  <p className="text-[var(--ink-green)]">
                    {en
                      ? 'The exact decision is saved under Missed decisions.'
                      : 'Zorlandığın konumu “Takıldığım hamleler” bölümüne kaydettik.'}
                  </p>
                )}
                {l.warning && (
                  <p className="rounded-xl bg-yuzey-2 p-3">
                    <strong>
                      {l.kind === 'game' ? (en ? 'Compare' : 'Karşılaştır') : en ? 'Watch out' : 'Dikkat'}
                    </strong>{' '}
                    · {l.warning}
                  </p>
                )}
                {card && !card.suspended ? (
                  <p className="text-sm text-metin-soluk">
                    {en ? 'Next FSRS review' : 'Sonraki FSRS tekrarı'} ·{' '}
                    {card.memory.due.toLocaleString(en ? 'en' : 'tr', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                ) : (
                  <p>
                    {card?.suspended
                      ? en
                        ? 'Review paused'
                        : 'Tekrar duraklatıldı'
                      : en
                        ? 'Progress could not be saved.'
                        : 'İlerleme kaydedilemedi.'}
                  </p>
                )}
              </>
            ) : (
              <>
                <h3 className="baslik-alt">
                  {reply || replaying
                    ? en
                      ? 'Opponent replies…'
                      : 'Rakip yanıtlıyor…'
                    : en
                      ? 'Find the move'
                      : 'Hamleyi bul'}{' '}
                  · {Math.floor(ply / 2) + 1}/{Math.ceil(line.length / 2)}
                </h3>
                {prev && (
                  <p>
                    {en ? 'Last move' : 'Son hamle'} · <b>{prev.move.san}</b>
                  </p>
                )}
                {opponent && !replaying && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <strong>
                      {en ? 'Opponent' : 'Rakip'} · {opponent.san} · {opponent.from} → {opponent.to}
                    </strong>
                    <button
                      className="font-bold text-[var(--ink-green)] underline underline-offset-4 py-2"
                      onClick={() => playReply(true)}
                    >
                      {en ? 'Replay the reply' : 'Yanıtı tekrar izle'}
                    </button>
                  </div>
                )}
                {!opponent && !reply && (
                  <p>{en ? 'Play on the board without the arrows.' : 'Oklar olmadan tahtada oyna.'}</p>
                )}
                {error && <p className="text-[var(--ink-red)]">{error}</p>}
                {candidate && step && (
                  <button className="btn btn-ana" onClick={() => compare(true)}>
                    {en ? 'Compare moves' : 'Hamleleri karşılaştır'} · {candidate.san}
                  </button>
                )}
                {candidate && step && comparing && (
                  <MistakeDialog
                    attempted={candidate}
                    expected={step.move}
                    example={trap === undefined ? undefined :
                      (parent ? replay(parent) : lines)[trap].slice(l.origin?.ply ?? ply)}
                    correction={parent && l.origin
                      ? replay(parent)[l.origin.branch].slice(l.origin.ply)
                      : line.slice(ply)}
                    close={() => compare(false)}
                  />
                )}
                {trap !== undefined && (
                  <button
                    className="btn btn-ikincil"
                    onClick={() => {
                      if (openSource) return openSource(trap);
                      restart('learn', trap);
                      seek(ply);
                    }}
                  >
                    {en ? 'Explore this line' : 'Bu varyantı incele'}
                  </button>
                )}
                {hint > 0 && (
                  <p className="p-3 bg-yuzey-2 rounded-xl">
                    {hint === 1
                      ? l.question
                      : hint === 2
                        ? en
                          ? 'Look at the highlighted piece.'
                          : 'İşaretli taşa bak.'
                        : step.move.san + ' · ' + note}
                  </p>
                )}
              </>
            )}
          </div>
          <div className="flex gap-2 flex-wrap">
            {learn ? (
              <>
                <button
                  className="btn btn-ikincil"
                  disabled={!ply}
                  aria-label={en ? 'Previous move' : 'Önceki hamle'}
                  onClick={() => seek(ply - 1)}
                >
                  <ArrowLeft size={16} />
                </button>
                {step && (
                  <button className="btn btn-ikincil" onClick={() => seek(ply + 1)}>
                    {en ? 'Show move' : 'Hamleyi izle'} <ArrowRight size={16} />
                  </button>
                )}
                <button className="btn btn-ana" onClick={() => restart('play')}>
                  {isMistake
                    ? en
                      ? 'Try the main line'
                      : 'Ana yolu dene'
                    : en
                      ? 'Try it myself'
                      : 'Kendim deneyeyim'}
                </button>
              </>
            ) : done ? (
              <>
                <button className="btn btn-ana" onClick={next}>
                  {remaining
                    ? en
                      ? 'Next lesson'
                      : 'Sonraki ders'
                    : en
                      ? 'Back to library'
                      : 'Kitaplığa dön'}
                </button>
                <button className="btn btn-ikincil" onClick={() => restart('play')}>
                  <RotateCcw size={16} />
                  {en ? 'Try again' : 'Tekrar oyna'}
                </button>
              </>
            ) : (
              <>
                <button
                  className="btn btn-ikincil"
                  disabled={!canPlay || hint === 3}
                  onClick={() => {
                    assist(true);
                    show(hint + 1);
                    if (hint === 2) missedDecision();
                  }}
                >
                  <Lightbulb size={16} />
                  {hint === 0
                    ? en
                      ? 'Idea'
                      : 'Fikir'
                    : hint === 1
                      ? en
                        ? 'Show piece'
                        : 'Taşı göster'
                      : en
                        ? 'Reveal move'
                        : 'Hamleyi açıkla'}
                </button>
              </>
            )}
            {!learn && (
              <button
                className="btn btn-ikincil"
                disabled={replaying}
                onClick={() => {
                  if (l.sourceId && !done) missedDecision();
                  restart('learn');
                }}
              >
                {l.sourceId ? (en ? 'See solution' : 'Çözümü incele') : en ? 'Watch again' : 'Yeniden izle'}
              </button>
            )}
          </div>
          {(learn || done) && replyCount > 0 && (
            <button className="btn btn-ikincil" onClick={practiceReplies}>
              {en ? 'Practise opponent replies' : 'Rakip yanıtlarını çalış'} · {replyCount}
            </button>
          )}
          {openSource && (
            <button className="btn btn-ikincil" onClick={() => openSource()}>
              {en ? 'Open full lesson' : 'Tam dersi aç'}
            </button>
          )}
          {!replaying && (learn || !!candidate) && (
            <button className="btn btn-ikincil" onClick={() => explore('free')}>
              {candidate
                ? (en ? 'Test my move' : 'Hamlemi incele') + ' · ' + candidate.san
                : en
                  ? 'Explore a variation'
                  : 'Varyant dene'}
            </button>
          )}
          {learn && currentLine.label && (
            <details>
              <summary className="font-bold cursor-pointer">
                {en ? 'How to read the moves' : 'Hamleler nasıl okunur?'}
              </summary>
              <p>
                {en
                  ? 'K king · Q queen · R rook · B bishop · N knight · no letter means pawn. x capture, + check, # mate, O-O castle short, O-O-O castle long.'
                  : 'K şah · Q vezir · R kale · B fil · N at · harf yoksa piyon. x alış, + şah, # mat, O-O kısa rok, O-O-O uzun rok.'}
              </p>
              <p>
                {en
                  ? '! strong · !! exceptional · !? interesting · ?! dubious · ? mistake · ?? blunder. These teaching marks highlight decisions to compare.'
                  : '! güçlü · !! olağanüstü · !? ilginç · ?! şüpheli · ? hata · ?? büyük hata. Bu işaretler karşılaştırmaya değer kararları gösterir.'}
              </p>
            </details>
          )}
          {learn && l.warning && (
            <details>
              <summary className="font-bold cursor-pointer">
                {l.kind === 'game'
                  ? en
                    ? 'Compare with the game'
                    : 'Maçla karşılaştır'
                  : en
                    ? 'Common mistake'
                    : 'Sık yapılan hata'}
              </summary>
              <p>{l.warning}</p>
            </details>
          )}
        </section>
      </div>
    </>
  );
}
