import { useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TimerDisplay } from '../../components/TimerDisplay';
import { countGradingResults } from '../../domain/grading';
import { mergeExportData } from '../../domain/merge';
import { downloadJson } from '../../utils/download';

export function FinishedView() {
  const paperData = useAppStore((state) => state.paperData);
  const records = useAppStore((state) => state.records);
  const totalTimeSpentMs = useAppStore((state) => state.totalTimeSpentMs);
  const resetToIdle = useAppStore((state) => state.resetToIdle);
  const [exportState, setExportState] = useState<'idle' | 'done' | 'error'>('idle');

  if (!paperData) {
    return null;
  }

  const { correct, wrong, uncertain } = countGradingResults(records, paperData);

  const handleDownload = () => {
    try {
      const exportData = mergeExportData(paperData, records, totalTimeSpentMs);
      downloadJson('result.json', exportData);
      setExportState('done');
    } catch {
      setExportState('error');
    }
  };

  const handleRestart = () => {
    resetToIdle();
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <main className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">批改完成</h1>
          <p className="mt-1 text-sm text-slate-500">{paperData.paper_title}</p>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl bg-emerald-50 p-4 text-center">
              <p className="text-2xl font-bold text-emerald-700">{correct}</p>
              <p className="mt-1 text-sm text-emerald-600">正确</p>
            </div>
            <div className="rounded-xl bg-red-50 p-4 text-center">
              <p className="text-2xl font-bold text-red-700">{wrong}</p>
              <p className="mt-1 text-sm text-red-600">错误</p>
            </div>
            <div className="rounded-xl bg-amber-50 p-4 text-center">
              <p className="text-2xl font-bold text-amber-700">{uncertain}</p>
              <p className="mt-1 text-sm text-amber-600">不确定</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 text-center">
              <TimerDisplay ms={totalTimeSpentMs} className="text-2xl font-bold tabular-nums text-slate-900" />
              <p className="mt-1 text-sm text-slate-500">总用时</p>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <Download className="h-4 w-4" />
              下载 result.json
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-6 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              重新开始
            </button>
          </div>

          {exportState === 'done' && (
            <p className="mt-4 text-sm text-emerald-600">导出成功，result.json 已开始下载</p>
          )}
          {exportState === 'error' && (
            <p className="mt-4 text-sm text-red-600">导出失败，请重试</p>
          )}
        </div>
      </main>
    </div>
  );
}
