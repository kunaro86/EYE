import { describe, expect, it } from 'vitest';
import type { PaperData, QuestionRecord } from '../types';
import { mergeExportData } from './merge';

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
      type: 'calculation',
      category_name: '计算',
      content: '第二题',
    },
  ],
};

const records: Record<number, QuestionRecord> = {
  1: { timeSpentMs: 1000, userAnswer: 'A', grading: 'correct', note: '不错' },
  2: { timeSpentMs: 2000, userAnswer: '解答', grading: 'wrong', note: '需要复习' },
};

describe('merge 纯函数', () => {
  it('merge 不修改原始 paperData', () => {
    const paperCopy = structuredClone(paper);
    const recordsCopy = structuredClone(records);

    mergeExportData(paper, records, 3000, '2026-08-15T09:00:00.000Z');

    expect(paper).toEqual(paperCopy);
    expect(records).toEqual(recordsCopy);
  });

  it('导出的 JSON 能重新解析', () => {
    const exportData = mergeExportData(paper, records, 3000, '2026-08-15T09:00:00.000Z');
    const json = JSON.stringify(exportData);
    const reparsed = JSON.parse(json);

    expect(reparsed.schema_version).toBe(1);
    expect(reparsed.paper_title).toBe('测试试卷');
    expect(reparsed.total_time_spent_ms).toBe(3000);
    expect(reparsed.submit_timestamp).toBe('2026-08-15T09:00:00.000Z');
    expect(reparsed.questions).toHaveLength(2);
  });

  it('导出的每道题都具有要求的运行时字段', () => {
    const exportData = mergeExportData(paper, records, 3000, '2026-08-15T09:00:00.000Z');

    for (const question of exportData.questions) {
      expect(question).toHaveProperty('serial_number');
      expect(question).toHaveProperty('type');
      expect(question).toHaveProperty('category_name');
      expect(question).toHaveProperty('content');
      expect(question).toHaveProperty('time_spent_ms');
      expect(question).toHaveProperty('user_answer');
      expect(question).toHaveProperty('grading');
      expect(question).toHaveProperty('user_note');
    }

    expect(exportData.questions[0].time_spent_ms).toBe(1000);
    expect(exportData.questions[0].user_answer).toBe('A');
    expect(exportData.questions[0].grading).toBe('correct');
    expect(exportData.questions[0].user_note).toBe('不错');
  });

  it('缺失 record 时使用默认值', () => {
    const exportData = mergeExportData(paper, {}, 0, '2026-08-15T09:00:00.000Z');
    expect(exportData.questions[0].time_spent_ms).toBe(0);
    expect(exportData.questions[0].user_answer).toBeNull();
    expect(exportData.questions[0].grading).toBeNull();
    expect(exportData.questions[0].user_note).toBe('');
  });
});
