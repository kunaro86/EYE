import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AppPhase, GradingResult, PaperData, QuestionRecord, TimerState } from '../types';
import {
  buildStartTestingState,
  createDefaultRecords,
  createEmptyTimer,
  getFirstQuestionId,
  goToQuestion,
  pauseTimer,
  resumeTimer,
  settleTime,
  submitPaper,
} from '../domain/timer';
import { isAllGraded } from '../domain/grading';
import {
  isUnfinishedPhase,
  PERSIST_KEY,
  PERSIST_VERSION,
  toRecoveryPendingState,
  validateSnapshot,
} from './persistence';

interface AppStoreState {
  phase: AppPhase;
  isPaused: boolean;
  paperData: PaperData | null;
  records: Record<number, QuestionRecord>;
  currentQuestionId: number;
  totalTimeSpentMs: number;
  timer: TimerState;

  /** 存在未完成快照时，需要用户显式选择恢复或放弃 */
  hasPendingSnapshot: boolean;

  importPaper: (paperData: PaperData) => void;
  start: () => void;
  goToQuestion: (questionId: number) => void;
  pause: () => void;
  resume: () => void;
  submit: () => void;
  setUserAnswer: (questionId: number, answer: string | null) => void;
  setGrading: (questionId: number, grading: GradingResult) => void;
  setNote: (questionId: number, note: string) => void;
  finishGrading: () => boolean;
  settleNow: () => void;
  resumeSnapshot: () => void;
  discardSnapshot: () => void;
  resetToIdle: () => void;
}

const initialCoreState = {
  phase: 'idle' as AppPhase,
  isPaused: false,
  paperData: null as PaperData | null,
  records: {} as Record<number, QuestionRecord>,
  currentQuestionId: 1,
  totalTimeSpentMs: 0,
  timer: createEmptyTimer(),
};

function makeEmptyPaperRecords(paperData: PaperData | null): Record<number, QuestionRecord> {
  return paperData ? createDefaultRecords(paperData) : {};
}

const safeLocalStorage = {
  getItem: (name: string): string | null => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    try {
      localStorage.setItem(name, value);
    } catch {
      // 忽略持久化写入失败，避免影响主流程
    }
  },
  removeItem: (name: string): void => {
    try {
      localStorage.removeItem(name);
    } catch {
      // 忽略持久化清理失败
    }
  },
};

export const useAppStore = create<AppStoreState>()(
  persist(
    (set, get) => ({
      ...initialCoreState,
      hasPendingSnapshot: false,

      importPaper: (paperData) => {
        set({
          phase: 'idle',
          isPaused: false,
          paperData,
          records: makeEmptyPaperRecords(paperData),
          currentQuestionId: getFirstQuestionId(paperData),
          totalTimeSpentMs: 0,
          timer: createEmptyTimer(),
          hasPendingSnapshot: false,
        });
      },

      start: () => {
        const { paperData, phase } = get();
        if (phase !== 'idle' || !paperData || paperData.questions.length === 0) {
          return;
        }
        const next = buildStartTestingState(paperData, Date.now());
        set({
          phase: next.phase,
          isPaused: next.isPaused,
          records: next.records,
          currentQuestionId: next.currentQuestionId,
          totalTimeSpentMs: next.totalTimeSpentMs,
          timer: next.timer,
          hasPendingSnapshot: false,
        });
      },

      goToQuestion: (questionId) => {
        const { paperData, phase } = get();
        if (phase !== 'testing' || !paperData) return;
        const exists = paperData.questions.some((q) => q.serial_number === questionId);
        if (!exists) return;

        const state = {
          phase: get().phase,
          isPaused: get().isPaused,
          records: get().records,
          totalTimeSpentMs: get().totalTimeSpentMs,
          timer: get().timer,
          currentQuestionId: get().currentQuestionId,
        };
        const next = goToQuestion(state, questionId, Date.now());
        set({
          records: next.records,
          totalTimeSpentMs: next.totalTimeSpentMs,
          currentQuestionId: next.currentQuestionId,
          timer: next.timer,
        });
      },

      pause: () => {
        if (get().phase !== 'testing') return;
        const state = {
          phase: get().phase,
          isPaused: get().isPaused,
          records: get().records,
          totalTimeSpentMs: get().totalTimeSpentMs,
          timer: get().timer,
        };
        const next = pauseTimer(state, Date.now());
        set({
          records: next.records,
          totalTimeSpentMs: next.totalTimeSpentMs,
          isPaused: next.isPaused,
          timer: next.timer,
        });
      },

      resume: () => {
        if (get().phase !== 'testing') return;
        const state = {
          phase: get().phase,
          isPaused: get().isPaused,
          records: get().records,
          totalTimeSpentMs: get().totalTimeSpentMs,
          timer: get().timer,
        };
        const next = resumeTimer(state, Date.now());
        set({
          isPaused: next.isPaused,
          timer: next.timer,
        });
      },

      submit: () => {
        if (get().phase !== 'testing') return;
        const state = {
          phase: get().phase,
          isPaused: get().isPaused,
          records: get().records,
          totalTimeSpentMs: get().totalTimeSpentMs,
          timer: get().timer,
        };
        const next = submitPaper(state, Date.now());
        set({
          phase: next.phase,
          isPaused: next.isPaused,
          records: next.records,
          totalTimeSpentMs: next.totalTimeSpentMs,
          timer: next.timer,
        });
      },

      setUserAnswer: (questionId, answer) => {
        const { records, phase } = get();
        if (phase !== 'testing') return;
        const record = records[questionId];
        if (!record) return;
        set({
          records: {
            ...records,
            [questionId]: {
              ...record,
              userAnswer: answer,
            },
          },
        });
      },

      setGrading: (questionId, grading) => {
        const { records, phase } = get();
        if (phase !== 'grading') return;
        const record = records[questionId];
        if (!record) return;
        set({
          records: {
            ...records,
            [questionId]: {
              ...record,
              grading,
            },
          },
        });
      },

      setNote: (questionId, note) => {
        const { records, phase } = get();
        if (phase !== 'grading') return;
        const record = records[questionId];
        if (!record) return;
        set({
          records: {
            ...records,
            [questionId]: {
              ...record,
              note,
            },
          },
        });
      },

      finishGrading: () => {
        const { records, paperData, phase } = get();
        if (phase !== 'grading' || !paperData) {
          return false;
        }
        if (!isAllGraded(records, paperData)) {
          return false;
        }
        set({ phase: 'finished' });
        return true;
      },

      settleNow: () => {
        const state = {
          phase: get().phase,
          isPaused: get().isPaused,
          records: get().records,
          totalTimeSpentMs: get().totalTimeSpentMs,
          timer: get().timer,
        };
        const next = settleTime(state, Date.now());
        set({
          records: next.records,
          totalTimeSpentMs: next.totalTimeSpentMs,
          timer: next.timer,
        });
      },

      resumeSnapshot: () => {
        const { phase, paperData } = get();
        if (!paperData || !isUnfinishedPhase(phase)) {
          set({ hasPendingSnapshot: false });
          return;
        }
        const now = Date.now();
        set({
          hasPendingSnapshot: false,
          timer: {
            ...get().timer,
            lastActiveTimestamp: now,
          },
        });
      },

      discardSnapshot: () => {
        safeLocalStorage.removeItem(PERSIST_KEY);
        set({
          ...initialCoreState,
          hasPendingSnapshot: false,
        });
      },

      resetToIdle: () => {
        set({
          ...initialCoreState,
          hasPendingSnapshot: false,
        });
      },
    }),
    {
      name: PERSIST_KEY,
      version: PERSIST_VERSION,
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({
        phase: state.phase,
        isPaused: state.isPaused,
        paperData: state.paperData,
        records: state.records,
        currentQuestionId: state.currentQuestionId,
        totalTimeSpentMs: state.totalTimeSpentMs,
        timer: state.timer,
      }),
      merge: (persistedState, currentState) => {
        const snapshot = validateSnapshot(persistedState);
        if (!snapshot) {
          // 不兼容快照安全丢弃，并清除旧数据避免下次启动重复解析
          safeLocalStorage.removeItem(PERSIST_KEY);
          return currentState;
        }

        const recoveryPending = isUnfinishedPhase(snapshot.phase);
        if (!recoveryPending) {
          return {
            ...currentState,
            ...snapshot,
            hasPendingSnapshot: false,
          };
        }

        return {
          ...currentState,
          ...toRecoveryPendingState(snapshot),
          hasPendingSnapshot: true,
        };
      },
    },
  ),
);
