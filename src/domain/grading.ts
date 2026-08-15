import type { PaperData, QuestionRecord } from '../types';

export function countGraded(
  records: Record<number, QuestionRecord>,
  paperData: PaperData,
): { total: number; graded: number } {
  const total = paperData.questions.length;
  let graded = 0;
  for (const question of paperData.questions) {
    const record = records[question.serial_number];
    if (record && record.grading !== null) {
      graded += 1;
    }
  }
  return { total, graded };
}

export function isAllGraded(
  records: Record<number, QuestionRecord>,
  paperData: PaperData,
): boolean {
  const { total, graded } = countGraded(records, paperData);
  return total > 0 && graded === total;
}

export function countGradingResults(
  records: Record<number, QuestionRecord>,
  paperData: PaperData,
): { correct: number; wrong: number; uncertain: number } {
  const result = { correct: 0, wrong: 0, uncertain: 0 };
  for (const question of paperData.questions) {
    const record = records[question.serial_number];
    if (record && record.grading === 'correct') result.correct += 1;
    if (record && record.grading === 'wrong') result.wrong += 1;
    if (record && record.grading === 'uncertain') result.uncertain += 1;
  }
  return result;
}
