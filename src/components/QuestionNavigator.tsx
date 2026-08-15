import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaperData, QuestionRecord } from '../types';
import { isQuestionAnswered } from '../domain/answer';

interface QuestionNavigatorProps {
  paperData: PaperData;
  records: Record<number, QuestionRecord>;
  currentQuestionId: number;
  onSelectQuestion: (questionId: number) => void;
  onPrev: () => void;
  onNext: () => void;
  canGoPrev: boolean;
  canGoNext: boolean;
}

export function QuestionNavigator({
  paperData,
  records,
  currentQuestionId,
  onSelectQuestion,
  onPrev,
  onNext,
  canGoPrev,
  canGoNext,
}: QuestionNavigatorProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-sm font-semibold text-slate-900">答题卡</h2>
        <p className="mt-1 text-xs text-slate-400">
          点击题号可快速跳转；绿色表示已作答
        </p>
      </div>

      <div className="grid grid-cols-6 gap-2 px-5 py-4">
        {paperData.questions.map((question) => {
          const answered = isQuestionAnswered(records[question.serial_number]);
          const isCurrent = question.serial_number === currentQuestionId;

          return (
            <button
              key={question.serial_number}
              type="button"
              onClick={() => onSelectQuestion(question.serial_number)}
              aria-label={`跳转到第 ${question.serial_number} 题`}
              className={[
                'flex h-10 items-center justify-center rounded-lg text-sm font-medium transition',
                isCurrent
                  ? 'bg-blue-600 text-white ring-2 ring-blue-200'
                  : answered
                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200',
              ].join(' ')}
            >
              {question.serial_number}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex items-center gap-2 border-t border-slate-100 px-5 py-4">
        <button
          type="button"
          onClick={onPrev}
          disabled={!canGoPrev}
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
          上一题
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!canGoNext}
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          下一题
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
