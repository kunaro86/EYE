import { useRef, useState } from 'react';
import { Copy, Loader2 } from 'lucide-react';
import type { QuestionInput, QuestionRecord } from '../types';
import { MarkdownRenderer } from './MarkdownRenderer';
import { copyNodeAsImage } from '../utils/clipboardImage';

interface QuestionCardProps {
  question: QuestionInput;
  record: QuestionRecord;
  currentIndex: number;
  totalQuestions: number;
  locked: boolean;
  onAnswerChange: (answer: string | null) => void;
}

export function QuestionCard({
  question,
  record,
  currentIndex,
  totalQuestions,
  locked,
  onAnswerChange,
}: QuestionCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copying' | 'copied' | 'error'>('idle');
  const [copyError, setCopyError] = useState<string>('');

  const handleCopyImage = async () => {
    if (!cardRef.current || copyState === 'copying') return;
    setCopyState('copying');
    setCopyError('');
    try {
      await copyNodeAsImage(cardRef.current);
      setCopyState('copied');
      setTimeout(() => setCopyState('idle'), 2000);
    } catch (error) {
      setCopyState('error');
      setCopyError(error instanceof Error ? error.message : '复制图片失败');
    }
  };

  return (
    <div ref={cardRef} className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
          第 {currentIndex + 1} / {totalQuestions} 题 · {question.category_name}
        </span>
        <button
          type="button"
          onClick={handleCopyImage}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600 transition hover:bg-slate-50"
        >
          {copyState === 'copying' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
          {copyState === 'copied' ? '已复制' : '复制为图片'}
        </button>
      </div>

      <div className="mb-5">
        <MarkdownRenderer content={question.content} className="prose prose-slate max-w-none" />
      </div>

      {question.type === 'single_choice' && (
        <div className="space-y-2">
          {(question.options ?? []).map((option) => (
            <label
              key={option.key}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition ${
                record.userAnswer === option.key
                  ? 'border-blue-400 bg-blue-50'
                  : 'border-slate-200 hover:bg-slate-50'
              } ${locked ? 'pointer-events-none opacity-70' : ''}`}
            >
              <input
                type="radio"
                name={`question-${question.serial_number}`}
                value={option.key}
                checked={record.userAnswer === option.key}
                onChange={() => onAnswerChange(option.key)}
                disabled={locked}
                className="h-4 w-4 text-blue-600"
              />
              <MarkdownRenderer content={option.text} className="prose prose-slate max-w-none" />
            </label>
          ))}
        </div>
      )}

      {question.type === 'fill_in_the_blank' && (
        <input
          type="text"
          value={record.userAnswer ?? ''}
          onChange={(event) => onAnswerChange(event.target.value)}
          disabled={locked}
          placeholder="请输入答案"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
        />
      )}

      {question.type === 'calculation' && (
        <textarea
          value={record.userAnswer ?? ''}
          onChange={(event) => onAnswerChange(event.target.value)}
          disabled={locked}
          placeholder="请输入完整作答过程，可包含 Markdown/LaTeX"
          rows={6}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
        />
      )}

      {copyState === 'error' && (
        <div className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{copyError}</div>
      )}
    </div>
  );
}
