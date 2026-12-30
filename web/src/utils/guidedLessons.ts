import { walkthroughs } from '../data/endgameWalkthroughs.ts';
import { drillAnswers } from './lessonSession.ts';
import { Chess, type Move } from 'chess.js';
import { examples } from '../data/guidedExamples.ts';
import { ENDGAME_LESSONS } from '../data/endgameLessons.ts';
import { endgameRoots } from '../data/endgameRoots.ts';
import { getEndgameTakeaway } from '../data/endgameTakeaways.ts';
import { TACTICS_LESSONS } from '../data/tacticsLessons.ts';
import { POSITIONAL_STUDIES } from '../data/positionalStudies.ts';
import { OPENING_COURSES } from '../data/openingCourses/index.ts';
import atlas from '../data/atlas.json' with { type: 'json' };
import { classifyPawnStructure } from './chessbaseAnalysis.ts';
import { lessonGuide } from './positionGuide.ts';
import { mistakeCardKey } from './mistakeFsrs.ts';
import type { AnalyzedMove } from '../engine/analyzer.ts';
import type { PersistedMistakeRecord } from '../storage/idb.ts';
export type Kind = 'endgame' | 'tactics' | 'position' | 'atlas' | 'opening' | 'game';
export interface Lesson {
  id: string;
  kind: Kind;
  title: string;
  question: string;
  preview?: string;
  group?: string;
  setup?: string;
  sourceId?: string;
  // Rebuilt from the original line when loading a single decision.
  origin?: { branch: number; ply: number; last?: Move; note?: string };
  rule: string;
  warning?: string;
  fen: string;
  // Each step can be SAN (authored courses) or UCI (stored games and drills).
  lines: {
    moves: string[];
    notes: (string | undefined)[];
    label?: string;
    marks?: Record<number, string>;
    verdict?: 'main' | 'alternative' | 'mistake';
  }[];
  acceptsMate?: boolean;
  alternatives?: string[];
}
// Rebuild a legal continuation after any tablebase-approved alternative.
export function techniqueLine(id: string, history: string[] = []) {
  const moves = [...history];
  while (moves.length < 6) {
    const replies = drillAnswers(id, moves);
    if (!replies) break;
    const [move, reply] = Object.entries(replies)[0];
    moves.push(move);
    if (!reply) break;
    moves.push(reply);
  }
  return moves;
}
export function library(en: boolean): Lesson[] {
  const n = en ? 1 : 0;
  const items: Lesson[] = examples.map((x) => ({
    id: 'example:' + x.id,
    kind: x.kind,
    title: x.title[n],
    question: x.question[n],
    rule: x.rule[n],
    fen: x.fen,
    lines: [{ moves: x.steps.map((s) => s[0]), notes: x.steps.map((s) => s[n + 1]) }],
  }));
  for (const l of ENDGAME_LESSONS) {
    const root = endgameRoots[l.fen],
      lesson = getEndgameTakeaway(l);
    const tour = walkthroughs[l.id];
    items.push({
      id: 'endgame:' + l.id,
      kind: 'endgame',
      title: en ? l.titleEn : l.titleTr,
      fen: l.fen,
      question: lessonGuide(l, l.fen, en ? 'en' : 'tr', false),
      rule: en ? lesson.practicalRuleEn : lesson.practicalRuleTr,
      warning: en ? lesson.commonMistakeEn : lesson.commonMistakeTr,
      alternatives: l.line ? undefined : root.hold,
      lines: [
        {
          moves: tour?.map((s) => s[0]) ?? (l.line ? techniqueLine(l.id) : [root.best]),
          notes: tour?.map((s) => s[n + 1]) ?? [en ? l.hintEn : l.hintTr],
        },
      ],
    });
  }
  for (const l of TACTICS_LESSONS) {
    items.push({
      id: 'tactics:' + l.id,
      kind: 'tactics',
      title: en ? l.titleEn : l.titleTr,
      fen: l.fen,
      question: en ? l.goalEn : l.goalTr,
      rule: en ? l.closingEn : l.closingTr,
      acceptsMate: l.category === 'checkmate_patterns',
      lines: [
        {
          moves: l.solutionUcis,
          notes: l.solutionUcis.map((_, i) =>
            i % 2 ? undefined : en ? l.stepAnnotations[i / 2].tipEn : l.stepAnnotations[i / 2].tipTr,
          ),
        },
      ],
    });
  }
  for (const l of POSITIONAL_STUDIES) {
    items.push({
      id: 'position:' + l.id,
      kind: 'position',
      title: en ? l.titleEn : l.titleTr,
      fen: l.fen,
      question: en ? l.questionEn : l.questionTr,
      rule: en ? l.situationEn : l.situationTr,
      warning: en ? l.avoidNoteEn : l.avoidNoteTr,
      lines: l.plans.map((p) => ({
        moves: [p.uci, ...p.followUp],
        notes: [en ? p.explanationEn : p.explanationTr],
      })),
    });
  }
  for (const a of atlas) {
    const info = classifyPawnStructure(a.tasks[0].fen)!;
    a.tasks.forEach((t, i) =>
      items.push({
        id: 'atlas:' + a.id + '_' + i,
        kind: 'atlas',
        title: (en ? info.labelEn : info.labelTr) + ' · ' + (i + 1),
        fen: t.fen,
        question: en ? t.en : t.tr,
        rule: en ? info.planEn : info.planTr,
        warning: en ? a.errorsEn : a.errors,
        lines: [{ moves: [t.move], notes: [] }],
      }),
    );
  }
  for (const c of OPENING_COURSES)
    for (const ch of c.chapters) {
      const board = new Chess();
      // For Black, start immediately after the first White move.
      const first = c.side === 'b' ? 1 : 0;
      if (first) board.move(ch.steps[0].san);
      const steps = ch.steps.slice(first);
      items.push({
        id: 'opening:' + ch.id,
        kind: 'opening',
        group: c.id,
        preview: ch.steps
          .slice(0, 8)
          .map((s) => s.san)
          .join(' '),
        title: (en ? c.titleEn : c.titleTr) + ' · ' + (en ? ch.titleEn : ch.titleTr),
        fen: board.fen(),
        question: en ? ch.summaryEn : ch.summaryTr,
        rule: (en ? ch.takeawaysEn : ch.takeawaysTr)[0] || (en ? c.structureEn : c.structureTr),
        warning: en ? c.watchOutEn : c.watchOutTr,
        lines: [{ moves: steps.map((s) => s.san), notes: steps.map((s) => (en ? s.whyEn : s.whyTr)) }],
      });
    }
  return items;
}

export function gameLesson(m: AnalyzedMove | PersistedMistakeRecord, en: boolean): Lesson | null {
  try {
    const board = new Chess(m.fenBefore);
    if (board.turn() !== m.color || !m.bestMoveUci) return null;
    const best = board.move(m.bestMoveUci);
    const moves = [best.lan];
    const pv = m.pvSan ?? [];
    if (pv[0] === best.san)
      for (const san of pv.slice(1, 5)) {
        try {
          moves.push(board.move(san, { strict: true }).lan);
        } catch {
          break;
        }
      }
    const played = 'playedSan' in m ? m.playedSan : m.san;
    const reason = 'playedSan' in m ? m : m.explanation;
    let reply = 'playedSan' in m ? m.refutationSan : undefined;
    if ('afterPvUci' in m && m.afterPvUci?.length) {
      try {
        reply = new Chess(m.fenAfter).move(m.afterPvUci[0]).san;
      } catch {
        /* Partial engine line */
      }
    }
    const warning =
      (en ? 'Played ' : 'Oynanan ') +
      played +
      (reply ? (en ? ' · Possible reply ' : ' · Olası yanıt ') + reply : '') +
      (en ? ' · Engine choice ' : ' · Motorun tercihi ') +
      best.san;
    return {
      id: mistakeCardKey(m),
      kind: 'game',
      title: (en ? 'Game review · Move ' : 'Maç incelemesi · Hamle ') + Math.ceil(m.ply / 2),
      fen: m.fenBefore,
      question: en
        ? 'What can your opponent do next? Compare checks, captures and threats before you move.'
        : 'Rakibin bir sonraki hamlede ne yapabilir? Oynamadan önce şah çekişleri, alışları ve tehditleri karşılaştır.',
      rule:
        (en ? reason?.textEn : reason?.textTr) ||
        (en
          ? 'Play through the reply before committing to your first idea.'
          : 'İlk fikrine karar vermeden önce rakibin yanıtını hesapla.'),
      warning,
      lines: [{ moves, notes: [] }],
    };
  } catch {
    return null;
  }
}
export function replay(l: Lesson) {
  return l.lines.map((line) => {
    const board = new Chess(l.fen);
    return line.moves.map((san, i) => ({ move: board.move(san), note: line.notes[i] }));
  });
}
export function explain(m: Move, en: boolean) {
  const board = new Chess(m.after);
  if (board.isCheckmate())
    return en
      ? 'Checkmate. The king cannot escape, block or take the attacker.'
      : 'Mat. Şah kaçamaz, araya taş giremez ve saldıran taş alınamaz.';
  if (board.isStalemate())
    return en
      ? 'Stalemate. No legal moves and no check.'
      : 'Pat. Şah çekilmedi ama yasal hamle kalmadı.';
  if (board.isInsufficientMaterial())
    return en ? 'There is no longer enough material for mate.' : 'Mat için yeterli taş kalmadı.';
  if (board.isCheck())
    return en
      ? `The check from this move forces an immediate reply. Look for safe squares around the king.`
      : 'Bu şah çekişine hemen yanıt vermek gerekiyor. Şahın çevresindeki güvenli kareleri ara.';
  if (m.isKingsideCastle() || m.isQueensideCastle())
    return en
      ? 'Castling moves the king to safety and brings a rook closer to the centre.'
      : 'Rokla şah merkezden uzaklaşıyor ve kale merkeze yaklaşıyor.';
  const other = board.turn();
  const targets = board
    .board()
    .flat()
    .filter((p) => p?.color === other && board.attackers(p.square, m.color).includes(m.to))
    .map((p) => p!.square);
  if (targets.length)
    return en
      ? `From ${m.to}, the piece now attacks ${targets.join(', ')}. Which defenders can respond?`
      : `${m.to} üzerinden hedef alınan kareler → ${targets.join(', ')}. Hangi taşlar savunmaya gelebilir?`;
  if (m.captured)
    return en
      ? `After the capture on ${m.to}, check which pieces can recapture.`
      : `${m.to} karesindeki alıştan sonra hangi taşların geri alabileceğine bak.`;
  if (m.piece === 'p')
    return en
      ? `The pawn reaches ${m.to}. Check the two diagonals ahead and the squares it stopped guarding.`
      : `Piyon ${m.to} karesine geldi. Ön çaprazlarını ve artık korumadığı kareleri kontrol et.`;
  const controls = board
    .board()
    .flat()
    .flatMap((row, i) => {
      const sq = ('abcdefgh'[i % 8] + (8 - Math.floor(i / 8))) as Move['to'];
      return board.attackers(sq, m.color).includes(m.to) && (!row || row.color !== m.color) ? [sq] : [];
    })
    .sort((a, b) => Number(/[c-f][3-6]/.test(b)) - Number(/[c-f][3-6]/.test(a)))
    .slice(0, 3);
  return controls.length
    ? en
      ? `Look at the squares covered from ${m.to} → ${controls.join(', ')}.`
      : `${m.to} üzerinden denetlenen karelere bak → ${controls.join(', ')}.`
    : en
      ? 'Which line did this move open?'
      : 'Bu hamle hangi hattı açtı?';
}
