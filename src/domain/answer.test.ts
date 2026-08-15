import { describe, expect, it } from 'vitest';
import type { QuestionRecord } from '../types';
import { isQuestionAnswered } from './answer';

function record(userAnswer: string | null): QuestionRecord {
  return { timeSpentMs: 0, userAnswer, grading: null, note: '' };
}

describe('isQuestionAnswered', () => {
  it('无记录或答案为 null 视为未作答', () => {
    expect(isQuestionAnswered(undefined)).toBe(false);
    expect(isQuestionAnswered(record(null))).toBe(false);
  });

  it('空白字符串视为未作答', () => {
    expect(isQuestionAnswered(record(''))).toBe(false);
    expect(isQuestionAnswered(record('   '))).toBe(false);
  });

  it('非空答案视为已作答', () => {
    expect(isQuestionAnswered(record('A'))).toBe(true);
    expect(isQuestionAnswered(record(' 解答 '))).toBe(true);
  });
});
