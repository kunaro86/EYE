import { z } from 'zod';
import { paperInputSchema } from '../schemas/paperSchema';
import type { AppState, PaperData, QuestionRecord, TimerState } from '../types';

export const PERSIST_KEY = 'exam-record-app-v1';
export const PERSIST_VERSION = 1;

const gradingResultSchema = z.union([
  z.literal('correct'),
  z.literal('wrong'),
  z.literal('uncertain'),
  z.null(),
]);

const questionRecordSchema = z.object({
  timeSpentMs: z.number().nonnegative(),
  userAnswer: z.string().nullable(),
  grading: gradingResultSchema,
  note: z.string(),
});

const timerStateSchema = z.object({
  lastActiveTimestamp: z.number().nonnegative().nullable(),
  currentQuestionId: z.number().int().positive().nullable(),
});

const persistedStateSchema = z.object({
  phase: z.enum(['idle', 'testing', 'grading', 'finished']),
  isPaused: z.boolean(),
  paperData: paperInputSchema.nullable(),
  records: z.record(z.string(), questionRecordSchema),
  currentQuestionId: z.number().int().positive(),
  totalTimeSpentMs: z.number().nonnegative(),
  timer: timerStateSchema,
});

export type PersistedState = z.infer<typeof persistedStateSchema>;

export interface ValidatedSnapshot {
  phase: AppState['phase'];
  isPaused: boolean;
  paperData: PaperData | null;
  records: Record<number, QuestionRecord>;
  currentQuestionId: number;
  totalTimeSpentMs: number;
  timer: TimerState;
}

export function validateSnapshot(raw: unknown): ValidatedSnapshot | null {
  try {
    const parsed = persistedStateSchema.parse(raw);
    const records: Record<number, QuestionRecord> = {};
    for (const [key, value] of Object.entries(parsed.records)) {
      const numericKey = Number(key);
      if (!Number.isInteger(numericKey) || numericKey <= 0) {
        return null;
      }
      records[numericKey] = value;
    }

    if (parsed.paperData) {
      for (const question of parsed.paperData.questions) {
        if (records[question.serial_number] === undefined) {
          return null;
        }
      }
    }

    return {
      phase: parsed.phase,
      isPaused: parsed.isPaused,
      paperData: parsed.paperData,
      records,
      currentQuestionId: parsed.currentQuestionId,
      totalTimeSpentMs: parsed.totalTimeSpentMs,
      timer: parsed.timer,
    };
  } catch {
    return null;
  }
}

/**
 * 恢复流程必须重新建立计时基准：把 lastActiveTimestamp 置空，
 * 等用户点击“恢复”时再设置为当前时间，避免页面加载等待被重复计入。
 */
export function toRecoveryPendingState(snapshot: ValidatedSnapshot) {
  return {
    phase: snapshot.phase,
    isPaused: snapshot.isPaused,
    paperData: snapshot.paperData,
    records: snapshot.records,
    currentQuestionId: snapshot.currentQuestionId,
    totalTimeSpentMs: snapshot.totalTimeSpentMs,
    timer: {
      lastActiveTimestamp: null,
      currentQuestionId: snapshot.timer.currentQuestionId,
    },
  };
}

export function isUnfinishedPhase(phase: AppState['phase']): boolean {
  return phase === 'testing' || phase === 'grading';
}
