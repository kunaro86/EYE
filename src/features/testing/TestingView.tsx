import { useEffect } from 'react';
import { Pause, Play, Send } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { QuestionCard } from '../../components/QuestionCard';
import { QuestionNavigator } from '../../components/QuestionNavigator';
import { TimerDisplay } from '../../components/TimerDisplay';

export function TestingView() {
  const paperData = useAppStore((state) => state.paperData);
  const records = useAppStore((state) => state.records);
  const currentQuestionId = useAppStore((state) => state.currentQuestionId);
  const totalTimeSpentMs = useAppStore((state) => state.totalTimeSpentMs);
  const isPaused = useAppStore((state) => state.isPaused);
  const goToQuestion = useAppStore((state) => state.goToQuestion);
  const pause = useAppStore((state) => state.pause);
  const resume = useAppStore((state) => state.resume);
  const submit = useAppStore((state) => state.submit);
  const setUserAnswer = useAppStore((state) => state.setUserAnswer);

  useEffect(() => {
    // setInterval 只作为 UI 触发结算的触发器，真实耗时来自时间戳差值
    const interval = window.setInterval(() => {
      useAppStore.getState().settleNow();
    }, 1000);

    const handleVisibilityChange = () => {
      // 后台/前台切换只触发结算或重新同步，不改变 isPaused
      useAppStore.getState().settleNow();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  if (!paperData) {
    return null;
  }

  const currentIndex = paperData.questions.findIndex(
    (q) => q.serial_number === currentQuestionId,
  );
  const question = paperData.questions[currentIndex];
  const record = records[currentQuestionId];

  if (!question || !record) {
    return null;
  }

  const canGoPrev = currentIndex > 0;
  const canGoNext = currentIndex < paperData.questions.length - 1;

  const handlePrev = () => {
    const prev = paperData.questions[currentIndex - 1];
    if (prev) goToQuestion(prev.serial_number);
  };

  const handleNext = () => {
    const next = paperData.questions[currentIndex + 1];
    if (next) goToQuestion(next.serial_number);
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="fixed inset-x-0 top-0 z-10 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="text-xs text-slate-500">总用时</p>
            <TimerDisplay
              ms={totalTimeSpentMs}
              className="text-xl font-bold tabular-nums text-slate-900"
            />
          </div>

          <div className="flex items-center gap-3">
            {isPaused && (
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                已暂停，不计时
              </span>
            )}
            <span className="text-sm tabular-nums text-slate-500">
              {currentIndex + 1} / {paperData.questions.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isPaused ? (
              <button
                type="button"
                onClick={resume}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
              >
                <Play className="h-4 w-4" />
                恢复
              </button>
            ) : (
              <button
                type="button"
                onClick={pause}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Pause className="h-4 w-4" />
                暂停
              </button>
            )}
            <button
              type="button"
              onClick={submit}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              <Send className="h-4 w-4" />
              提交答卷
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-10 pt-24">
        <div className="flex flex-col-reverse gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_288px]">
          <main className="min-w-0">
            <QuestionCard
              question={question}
              record={record}
              currentIndex={currentIndex}
              totalQuestions={paperData.questions.length}
              locked={false}
              onAnswerChange={(answer) => setUserAnswer(question.serial_number, answer)}
            />
          </main>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <QuestionNavigator
              paperData={paperData}
              records={records}
              currentQuestionId={currentQuestionId}
              onSelectQuestion={(questionId) => goToQuestion(questionId)}
              onPrev={handlePrev}
              onNext={handleNext}
              canGoPrev={canGoPrev}
              canGoNext={canGoNext}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
