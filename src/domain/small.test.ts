import { describe, expect, it } from 'vitest';
import { csvCell, toCsv } from './csv';
import { gradeQuiz, quizProblems } from './quiz';
import { intBetween, mulberry32, pick, seedFrom } from './prng';
import type { QuizQuestion } from './types';

const quiz: QuizQuestion[] = [
  { id: 'q1', prompt: 'A?', options: ['x', 'y'], answer: 1, clause: '3.1' },
  { id: 'q2', prompt: 'B?', options: ['x', 'y', 'z'], answer: 0, clause: '3.4' },
];

describe('quiz', () => {
  it('passes only when every answer is right', () => {
    expect(gradeQuiz(quiz, { q1: 1, q2: 0 })).toMatchObject({
      correct: 2,
      total: 2,
      passed: true,
      wrong: [],
      unanswered: [],
    });
    expect(gradeQuiz(quiz, { q1: 1, q2: 2 })).toMatchObject({
      correct: 1,
      passed: false,
      wrong: [{ id: 'q2', clause: '3.4' }],
    });
  });

  it('lists unanswered questions and never passes an empty quiz', () => {
    expect(gradeQuiz(quiz, { q1: 1 })).toMatchObject({ passed: false, unanswered: ['q2'] });
    expect(gradeQuiz([], {}).passed).toBe(false);
  });

  it('finds badly formed questions', () => {
    expect(quizProblems(quiz)).toEqual([]);
    expect(
      quizProblems([
        { id: 'q', prompt: '', options: ['a'], answer: 3, clause: '' },
        { id: 'q', prompt: '', options: ['a', 'a'], answer: 0, clause: '' },
      ]),
    ).toEqual([
      'q needs at least two options',
      'q has no valid answer',
      'Duplicate question id q',
      'q repeats an option',
    ]);
  });
});

describe('CSV', () => {
  it('quotes commas, quotes and newlines', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('two\nlines')).toBe('"two\nlines"');
    expect(csvCell(undefined)).toBe('');
    expect(csvCell(3)).toBe('3');
  });

  it('defuses formula injection in text cells, not in numbers', () => {
    for (const s of ['=1+1', '+1', '-1', '@SUM(A1)', '\tx'])
      expect(csvCell(s).includes(`'${s.trim() === s ? s : s}`) || csvCell(s).startsWith('"\'')).toBe(true);
    expect(csvCell(-5)).toBe('-5');
  });

  it('ends rows with CRLF', () => {
    expect(toCsv(['a', 'b'], [[1, 'x']])).toBe('a,b\r\n1,x\r\n');
  });
});

describe('seeded random numbers', () => {
  it('repeats exactly for the same seed', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('derives different seeds from different keys', () => {
    expect(seedFrom('p001|POL-01')).not.toBe(seedFrom('p001|POL-02'));
  });

  it('stays in range', () => {
    const r = mulberry32(7);
    for (let i = 0; i < 500; i++) {
      const n = intBetween(r, 3, 5);
      expect(n >= 3 && n <= 5).toBe(true);
    }
    expect(() => pick(r, [])).toThrow();
  });
});
