import { describe, expect, it } from 'vitest';
import { toRecoveryPendingState, validateSnapshot } from './persistence';

function makeValidSnapshot() {
  return {
    phase: 'testing' as const,
    isPaused: false,
    paperData: {
      paper_title: '测试试卷',
      questions: [
        {
          serial_number: 1,
          type: 'single_choice' as const,
          category_name: '选择',
          content: '第一题',
          options: [{ key: 'A', text: '选项 A' }],
        },
      ],
    },
    records: {
      '1': { timeSpentMs: 1000, userAnswer: 'A', grading: null, note: '' },
    },
    currentQuestionId: 1,
    totalTimeSpentMs: 1000,
    timer: { lastActiveTimestamp: 2000, currentQuestionId: 1 },
  };
}

describe('persistence 快照验证', () => {
  it('合法快照通过验证', () => {
    const snapshot = validateSnapshot(makeValidSnapshot());
    expect(snapshot).not.toBeNull();
    expect(snapshot?.records[1].timeSpentMs).toBe(1000);
  });

  it('不兼容快照被安全丢弃', () => {
    expect(validateSnapshot({ phase: 'testing' })).toBeNull();
    expect(validateSnapshot({ ...makeValidSnapshot(), totalTimeSpentMs: -1 })).toBeNull();
    expect(
      validateSnapshot({ ...makeValidSnapshot(), phase: 'unknown' }),
    ).toBeNull();
    expect(
      validateSnapshot({
        ...makeValidSnapshot(),
        records: { '999': { timeSpentMs: 0, userAnswer: null, grading: null, note: '' } },
      }),
    ).toBeNull();
  });

  it('恢复前重建计时基准，避免加载等待被计入', () => {
    const pending = toRecoveryPendingState({
      phase: 'testing',
      isPaused: false,
      paperData: makeValidSnapshot().paperData,
      records: { 1: { timeSpentMs: 1000, userAnswer: 'A', grading: null, note: '' } },
      currentQuestionId: 1,
      totalTimeSpentMs: 1000,
      timer: { lastActiveTimestamp: 2000, currentQuestionId: 1 },
    });

    expect(pending.timer.lastActiveTimestamp).toBeNull();
    expect(pending.timer.currentQuestionId).toBe(1);
    expect(pending.totalTimeSpentMs).toBe(1000);
  });
});
