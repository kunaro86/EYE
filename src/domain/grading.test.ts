import { describe, expect, it } from 'vitest';
import type { PaperData, QuestionRecord } from '../types';
import { isAllGraded, countGraded, countGradingResults } from './grading';

const paper: PaperData = {
  paper_title: '测试试卷',
  questions: [
    {
      serial_number: 1,
      type: 'single_choice',
      category_name: '选择',
      content: '第一题',
      options: [{ key: 'A', text: '选项 A' }],
    },
    {
      serial_number: 2,
      type: 'fill_in_the_blank',
      category_name: '填空',
      content: '第二题',
    },
  ],
};

function makeRecords(): Record<number, QuestionRecord> {
  return {
    1: { timeSpentMs: 1000, userAnswer: 'A', grading: null, note: '' },
    2: { timeSpentMs: 2000, userAnswer: '答案', grading: null, note: '' },
  };
}

describe('grading 纯逻辑', () => {
  it('所有题目完成判卷后才能进入 finished', () => {
    const records = makeRecords();
    expect(isAllGraded(records, paper)).toBe(false);

    records[1].grading = 'correct';
    expect(isAllGraded(records, paper)).toBe(false);

    records[2].grading = 'wrong';
    expect(isAllGraded(records, paper)).toBe(true);
  });

  it('countGraded 返回正确进度', () => {
    const records = makeRecords();
    records[1].grading = 'correct';
    expect(countGraded(records, paper)).toEqual({ total: 2, graded: 1 });
  });

  it('countGradingResults 返回正确统计', () => {
    const records = makeRecords();
    records[1].grading = 'correct';
    records[2].grading = 'uncertain';
    expect(countGradingResults(records, paper)).toEqual({
      correct: 1,
      wrong: 0,
      uncertain: 1,
    });
  });
});
