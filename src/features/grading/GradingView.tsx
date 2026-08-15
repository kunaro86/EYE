import * as RadioGroup from '@radix-ui/react-radio-group';
import { CheckCircle2 } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { MarkdownRenderer } from '../../components/MarkdownRenderer';
import { countGraded } from '../../domain/grading';
import type { GradingResult } from '../../types';

const gradingOptions: {
  value: Exclude<GradingResult, null>;
  label: string;
  checkedClass: string;
}[] = [
  {
    value: 'correct',
    label: '正确',
    checkedClass:
      'data-[state=checked]:border-emerald-400 data-[state=checked]:bg-emerald-50 data-[state=checked]:text-emerald-700',
  },
  {
    value: 'wrong',
    label: '错误',
    checkedClass:
      'data-[state=checked]:border-red-400 data-[state=checked]:bg-red-50 data-[state=checked]:text-red-700',
  },
  {
    value: 'uncertain',
    label: '不确定',
    checkedClass:
      'data-[state=checked]:border-amber-400 data-[state=checked]:bg-amber-50 data-[state=checked]:text-amber-700',
  },
];

export function GradingView() {
  const paperData = useAppStore((state) => state.paperData);
  const records = useAppStore((state) => state.records);
  const setGrading = useAppStore((state) => state.setGrading);
  const setNote = useAppStore((state) => state.setNote);
  const finishGrading = useAppStore((state) => state.finishGrading);

  if (!paperData) {
    return null;
  }

  const { total, graded } = countGraded(records, paperData);
  const allGraded = graded === total;

  const handleFinish = () => {
    const ok = finishGrading();
    if (!ok) {
      alert('请先完成全部题目的判卷');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="fixed inset-x-0 top-0 z-10 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
          <div>
            <h1 className="text-lg font-semibold text-slate-900">人工批改</h1>
            <p className="text-xs text-slate-500">
              判卷进度：{graded} / {total}
            </p>
          </div>
          <button
            type="button"
            onClick={handleFinish}
            disabled={!allGraded}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <CheckCircle2 className="h-4 w-4" />
            完成批改
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-3xl space-y-6 px-4 pb-16 pt-24">
        {paperData.questions.map((question, index) => {
          const record = records[question.serial_number];
          if (!record) return null;

          return (
            <div key={question.serial_number} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
                  第 {index + 1} 题 · {question.category_name}
                </span>
                {record.grading !== null && (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-600">
                    已判卷
                  </span>
                )}
              </div>

              <div className="mb-4">
                <MarkdownRenderer content={question.content} className="prose prose-slate max-w-none" />
              </div>

              <div className="mb-4 rounded-lg bg-slate-50 p-3 text-sm">
                <span className="font-medium text-slate-600">用户答案：</span>
                <span className="whitespace-pre-wrap text-slate-900">
                  {record.userAnswer ?? '（未作答）'}
                </span>
              </div>

              <RadioGroup.Root
                value={record.grading ?? ''}
                onValueChange={(value) =>
                  setGrading(question.serial_number, value as Exclude<GradingResult, null>)
                }
                className="flex flex-wrap gap-2"
              >
                {gradingOptions.map((option) => (
                  <RadioGroup.Item
                    key={option.value}
                    value={option.value}
                    className={`inline-flex items-center rounded-full border border-slate-200 px-4 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 ${option.checkedClass}`}
                  >
                    <span className="mr-1.5 h-2.5 w-2.5 rounded-full border border-current" />
                    {option.label}
                  </RadioGroup.Item>
                ))}
              </RadioGroup.Root>

              <textarea
                value={record.note}
                onChange={(event) => setNote(question.serial_number, event.target.value)}
                placeholder="复盘备注（可选）"
                rows={3}
                className="mt-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          );
        })}
      </main>
    </div>
  );
}
