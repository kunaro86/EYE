import type {
  AppPhase,
  PaperData,
  QuestionRecord,
  TimerState,
} from '../types';

export interface TimerSettledState {
  phase: AppPhase;
  isPaused: boolean;
  records: Record<number, QuestionRecord>;
  totalTimeSpentMs: number;
  timer: TimerState;
}

export function createDefaultRecords(paperData: PaperData): Record<number, QuestionRecord> {
  const records: Record<number, QuestionRecord> = {};
  for (const question of paperData.questions) {
    records[question.serial_number] = {
      timeSpentMs: 0,
      userAnswer: null,
      grading: null,
      note: '',
    };
  }
  return records;
}

export function createEmptyTimer(): TimerState {
  return {
    lastActiveTimestamp: null,
    currentQuestionId: null,
  };
}

export function getFirstQuestionId(paperData: PaperData): number {
  return paperData.questions[0]?.serial_number ?? 1;
}

/**
 * 结算当前有效答题时间。
 * 真实耗时始终来自 timestamp 差值；调用方传入 now。
 * 仅当 phase === 'testing' 且未暂停且当前题存在时累计。
 */
export function settleTime(
  state: TimerSettledState,
  now: number,
): {
  records: Record<number, QuestionRecord>;
  totalTimeSpentMs: number;
  timer: TimerState;
} {
  const { phase, isPaused, records, totalTimeSpentMs, timer } = state;

  const canSettle =
    phase === 'testing' &&
    !isPaused &&
    timer.lastActiveTimestamp !== null &&
    timer.currentQuestionId !== null &&
    records[timer.currentQuestionId] !== undefined;

  if (!canSettle) {
    return {
      records,
      totalTimeSpentMs,
      timer: { ...timer, lastActiveTimestamp: now },
    };
  }

  const delta = Math.max(0, now - (timer.lastActiveTimestamp as number));
  const currentId = timer.currentQuestionId as number;
  const current = records[currentId];

  return {
    records: {
      ...records,
      [currentId]: {
        ...current,
        timeSpentMs: current.timeSpentMs + delta,
      },
    },
    totalTimeSpentMs: totalTimeSpentMs + delta,
    timer: { ...timer, lastActiveTimestamp: now },
  };
}

export interface StartTestingState {
  phase: AppPhase;
  isPaused: boolean;
  records: Record<number, QuestionRecord>;
  totalTimeSpentMs: number;
  timer: TimerState;
  currentQuestionId: number;
}

/**
 * 开始答题：phase -> testing，并建立计时基准。
 */
export function buildStartTestingState(paperData: PaperData, now: number): StartTestingState {
  const firstQuestionId = getFirstQuestionId(paperData);
  return {
    phase: 'testing',
    isPaused: false,
    records: createDefaultRecords(paperData),
    totalTimeSpentMs: 0,
    currentQuestionId: firstQuestionId,
    timer: {
      lastActiveTimestamp: now,
      currentQuestionId: firstQuestionId,
    },
  };
}

/**
 * 切题。顺序：先结算当前题，再更新题号与计时基准。
 * 若题目没有实际切换，不结算，避免同一时间段重复计入。
 */
export function goToQuestion(
  state: TimerSettledState & { currentQuestionId: number },
  targetQuestionId: number,
  now: number,
): TimerSettledState & { currentQuestionId: number } {
  if (state.timer.currentQuestionId === targetQuestionId) {
    return state;
  }

  const settled = settleTime(state, now);
  return {
    ...state,
    ...settled,
    currentQuestionId: targetQuestionId,
    timer: {
      lastActiveTimestamp: now,
      currentQuestionId: targetQuestionId,
    },
  };
}

/**
 * 暂停。顺序：先结算暂停前时间，再置 isPaused，最后更新计时基准。
 */
export function pauseTimer(
  state: TimerSettledState,
  now: number,
): TimerSettledState {
  const settled = settleTime(state, now);
  return {
    ...state,
    ...settled,
    isPaused: true,
    timer: {
      ...settled.timer,
      lastActiveTimestamp: now,
    },
  };
}

/**
 * 恢复。顺序：先解除暂停，再重建计时基准；暂停期间不追算。
 */
export function resumeTimer(
  state: TimerSettledState,
  now: number,
): TimerSettledState {
  return {
    ...state,
    isPaused: false,
    timer: {
      ...state.timer,
      lastActiveTimestamp: now,
    },
  };
}

/**
 * 交卷。顺序：结算当前题最后一段有效时间，终止计时，进入 grading。
 * 交卷后 phase 不再是 testing，settleTime 不会再累计任何时间。
 */
export function submitPaper(
  state: TimerSettledState,
  now: number,
): TimerSettledState & { phase: AppPhase } {
  const settled = settleTime(state, now);
  return {
    ...state,
    ...settled,
    phase: 'grading',
    isPaused: false,
    timer: {
      ...settled.timer,
      lastActiveTimestamp: now,
    },
  };
}

export function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((v) => String(v).padStart(2, '0')).join(':');
}
