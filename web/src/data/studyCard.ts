type TextPair = [string, string]; // Turkish, English
export interface StudyCard {
  id: string;
  group: string;
  title: TextPair;
  setup?: string; // SAN from the start, or use fen for a composed position
  fen?: string;
  question: TextPair;
  principle: TextPair;
  lines: {
    moves: string;
    label: TextPair;
    verdict: 'main' | 'alternative' | 'mistake';
    notes: TextPair[];
    marks?: Record<number, string>;
  }[];
}
