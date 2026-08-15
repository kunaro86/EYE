import { describe, expect, it } from 'vitest';
import type { PaperData } from '../types';
import {
  buildStartTestingState,
  createDefaultRecords,
  goToQuestion,
  pauseTimer,
  resumeTimer,
  settleTime,
  submitPaper,
} from './timer';

function makePaper(): PaperData {
  return {
    paper_title: '测试试卷',
    questions: [
      {
        serial_number: 1,
        type: 'single_choice',
        category_name: '选择',
        content: '第一题',
        options: [
          { key: 'A', text: '选项 A' },
          { key: 'B', text: '选项 B' },
        ],
      },
      {
        serial_number: 2,
        type: 'fill_in_the_blank',
        category_name: '填空',
        content: '第二题',
      },
      {
        serial_number: 3,
        type: 'calculation',
        category_name: '计算',
        content: '第三题',
      },
    ],
  };
}

describe('timer 纯逻辑', () => {
  it('开始答题后计时增加', () => {
    const paper = makePaper();
    const started = buildStartTestingState(paper, 1000);
    expect(started.phase).toBe('testing');
    expect(started.totalTimeSpentMs).toBe(0);
    expect(started.timer.lastActiveTimestamp).toBe(1000);
    expect(started.timer.currentQuestionId).toBe(1);

    const settled = settleTime(started, 5000);
    expect(settled.records[1].timeSpentMs).toBe(4000);
    expect(settled.totalTimeSpentMs).toBe(4000);
  });

  it('切题时上一题时间被结算', () => {
    const paper = makePaper();
    const started = buildStartTestingState(paper, 0);
    const next = goToQuestion(started, 2, 10_000);

    expect(next.currentQuestionId).toBe(2);
    expect(next.records[1].timeSpentMs).toBe(10_000);
    expect(next.totalTimeSpentMs).toBe(10_000);
    expect(next.timer.lastActiveTimestamp).toBe(10_000);
    expect(next.timer.currentQuestionId).toBe(2);

    // 切到同一题不应重复结算
    const same = goToQuestion(next, 2, 15_000);
    expect(same.records[1].timeSpentMs).toBe(10_000);
    expect(same.totalTimeSpentMs).toBe(10_000);
  });

  it('暂停 1 分钟不计时', () => {
    const paper = makePaper();
    const started = buildStartTestingState(paper, 0);
    const paused = pauseTimer(started, 60_000);

    expect(paused.isPaused).toBe(true);
    expect(paused.records[1].timeSpentMs).toBe(60_000);
    expect(paused.totalTimeSpentMs).toBe(60_000);

    // 暂停期间的 1 分钟不应计入
    const settledDuringPause = settleTime(paused, 120_000);
    expect(settledDuringPause.records[1].timeSpentMs).toBe(60_000);
    expect(settledDuringPause.totalTimeSpentMs).toBe(60_000);
  });

  it('恢复后重新计时', () => {
    const paper = makePaper();
    const started = buildStartTestingState(paper, 0);
    const paused = pauseTimer(started, 60_000);
    const resumed = resumeTimer(paused, 120_000);

    expect(resumed.isPaused).toBe(false);
    expect(resumed.timer.lastActiveTimestamp).toBe(120_000);

    const settled = settleTime(resumed, 125_000);
    expect(settled.records[1].timeSpentMs).toBe(65_000);
    expect(settled.totalTimeSpentMs).toBe(65_000);
  });

  it('后台运行 5 分钟仍计入（不自动暂停）', () => {
    const paper = makePaper();
    const started = buildStartTestingState(paper, 0);

    // 模拟页面进入后台 5 分钟，isPaused 保持 false
    const settled = settleTime(started, 300_000);
    expect(settled.records[1].timeSpentMs).toBe(300_000);
    expect(settled.totalTimeSpentMs).toBe(300_000);
  });

  it('交卷时最后一段时间被结算', () => {
    const paper = makePaper();
    const started = buildStartTestingState(paper, 0);
    const next = goToQuestion(started, 2, 10_000);
    const submitted = submitPaper(next, 30_000);

    expect(submitted.phase).toBe('grading');
    expect(submitted.records[2].timeSpentMs).toBe(20_000);
    expect(submitted.totalTimeSpentMs).toBe(30_000);
  });

  it('交卷后时间不再增加', () => {
    const paper = makePaper();
    const started = buildStartTestingState(paper, 0);
    const submitted = submitPaper(started, 10_000);
    const settledAfterSubmit = settleTime(submitted, 99_999);

    expect(settledAfterSubmit.records[1].timeSpentMs).toBe(10_000);
    expect(settledAfterSubmit.totalTimeSpentMs).toBe(10_000);
  });

  it('createDefaultRecords 创建默认记录', () => {
    const paper = makePaper();
    const records = createDefaultRecords(paper);
    expect(records[1]).toEqual({ timeSpentMs: 0, userAnswer: null, grading: null, note: '' });
    expect(records[2]).toEqual({ timeSpentMs: 0, userAnswer: null, grading: null, note: '' });
    expect(records[3]).toEqual({ timeSpentMs: 0, userAnswer: null, grading: null, note: '' });
  });
});
