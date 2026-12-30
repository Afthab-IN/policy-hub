/** Optional comprehension check before signing. Every answer must be right; a wrong answer points back to the clause. */
import type { QuizQuestion } from './types';

export interface QuizResult {
  correct: number;
  total: number;
  passed: boolean;
  unanswered: string[];
  wrong: { id: string; clause: string }[];
}

export function gradeQuiz(
  questions: readonly QuizQuestion[],
  answers: Readonly<Record<string, number | undefined>>,
): QuizResult {
  let correct = 0;
  const unanswered: string[] = [];
  const wrong: QuizResult['wrong'] = [];
  for (const q of questions) {
    const a = answers[q.id];
    if (a === undefined) unanswered.push(q.id);
    else if (a === q.answer) correct++;
    else wrong.push({ id: q.id, clause: q.clause });
  }
  return {
    correct,
    total: questions.length,
    passed: questions.length > 0 && correct === questions.length,
    unanswered,
    wrong,
  };
}

/** Questions are well formed: unique ids, at least two options, the answer is one of them. */
export function quizProblems(questions: readonly QuizQuestion[]): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const q of questions) {
    if (ids.has(q.id)) problems.push(`Duplicate question id ${q.id}`);
    ids.add(q.id);
    if (q.options.length < 2) problems.push(`${q.id} needs at least two options`);
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length)
      problems.push(`${q.id} has no valid answer`);
    if (new Set(q.options).size !== q.options.length) problems.push(`${q.id} repeats an option`);
  }
  return problems;
}
