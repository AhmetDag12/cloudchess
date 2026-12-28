import { drillAnswers } from '../../utils/lessonSession';
import { techniqueLine } from '../../utils/guidedLessons';
import { useEffect, useMemo, useState } from 'react';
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
  test: boolean;
  ready: boolean;
  remaining: number;
  next: () => void;
  save: (lesson: Lesson, grade: Grade) => MistakeCardRecord | null;
}
export function LessonPlayer({ lesson: l, test, ready, remaining, next, save }: Props) {
  const en = useI18n().lang === 'en';
  const lines = useMemo(() => replay(l), [l]);
  const [mode, change] = useState<'learn' | 'play' | 'done'>(test ? 'play' : 'learn');
  const [branch, choose] = useState(0),
    [ply, seek] = useState(0);
  const [hint, show] = useState(0),
    [error, warn] = useState(''),
    [reset, bump] = useState(0);
  const [help, assist] = useState(false),
    [miss, fail] = useState(false);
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
  const canPlay = ready && mode === 'play' && !reply;
  const fen = alternative?.after ?? step?.move.before ?? prev.move.after;
  const arrow =
    step && (learn || hint >= 2)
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
    choose(which);
    setVariation(undefined);
    seek(0);
    show(0);
    warn('');
    accept(undefined);
    promote(null);
    bump((v) => v + 1);
    if (done) {
      fail(false);
      assist(false);
    }
    if (mode === 'play' && to === 'learn') assist(true);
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
    const chosen = ply === 0 ? lines.findIndex((seq) => seq[0].move.lan === move.lan) : branch;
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
      fail(true);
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
    else choose(chosen);
    show(0);
    warn('');

    if (!expected || ply + 2 >= seq.length) {
      seek(expected ? seq.length : ply + 1);
      change('done');
      graded(save(l, gradeLesson(miss, help)));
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
  const last = alternative ?? prev?.move;
  const note = step?.note || (step && explain(step.move, en));
  return (
    <>
      <div className="mb-3 flex items-start justify-between flex-wrap gap-1">
        <h2 className="baslik-bolum">{l.title}</h2>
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
            viewOnly={learn || done}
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
                  'flex-1 h-1 rounded-full ' +
                  (i <= (learn ? 0 : done ? 2 : 1) ? 'bg-ana' : 'bg-yuzey-3')
                }
              />
            ))}
          </div>
          <div aria-live="polite" className="space-y-2">
            {learn ? (
              <>
                <p className="font-bold">{l.question}</p>
                {lines.length > 1 && (
                  <div className="choice-bar">
                    {lines.map((a, i) => (
                      <button key={i} aria-pressed={i === branch} onClick={() => restart('learn', i)}>
                        {a[0].move.san}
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
                      {step.move.san} · {step.move.from} → {step.move.to}
                    </h3>
                    <p>{note}</p>
                  </div>
                ) : (
                  <p>{l.rule}</p>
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
                  {alternative?.san ?? line.map((s) => s.move.san).join(' ')}
                </p>
                <p>{alternative ? explain(alternative, en) : l.rule}</p>
                {l.warning && (
                  <p className="rounded-xl bg-yuzey-2 p-3">
                    <strong>
                      {l.kind === 'game'
                        ? en
                          ? 'Compare'
                          : 'Karşılaştır'
                        : en
                          ? 'Watch out'
                          : 'Dikkat'}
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
                  {reply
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
                {!reply && (
                  <p>{en ? 'Play on the board without the arrows.' : 'Oklar olmadan tahtada oyna.'}</p>
                )}
                {error && <p className="text-[var(--ink-red)]">{error}</p>}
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
                  {en ? 'Try it myself' : 'Kendim deneyeyim'}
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
                    if (hint === 2) fail(true);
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
              <button className="btn btn-ikincil" onClick={() => restart('learn')}>
                {en ? 'Watch again' : 'Yeniden izle'}
              </button>
            )}
          </div>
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
