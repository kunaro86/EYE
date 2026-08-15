import { useRef, useState, type ChangeEvent } from 'react';
import { FileJson, Upload } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { parsePaperDataWithErrors } from '../../schemas/paperSchema';

export function ImportView() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const paperData = useAppStore((state) => state.paperData);
  const importPaper = useAppStore((state) => state.importPaper);
  const start = useAppStore((state) => state.start);

  const handleFile = async (file: File) => {
    setError('');
    setFileName(file.name);
    try {
      const text = await file.text();
      const result = parsePaperDataWithErrors(text);
      if (!result.success) {
        setError(result.error);
        return;
      }
      importPaper(result.data);
    } catch {
      setError('读取文件失败，请重试');
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    event.target.value = '';
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900">刷题记录系统</h1>
        <p className="mt-2 text-slate-500">
          导入标准化 JSON 试卷，沉浸式刷题、精细计时、本地批改与数据导出
        </p>
      </div>

      {!paperData && (
        <div className="mt-10">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white px-6 py-16 transition hover:border-blue-400 hover:bg-blue-50/30"
          >
            <Upload className="h-10 w-10 text-slate-400" />
            <p className="mt-4 text-lg font-medium text-slate-700">点击选择 JSON 试卷文件</p>
            <p className="mt-1 text-sm text-slate-400">仅支持 .json 文件，解析与校验均在本地完成</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleFileChange}
          />

          <div className="mt-8 rounded-xl bg-slate-50 p-5 text-sm text-slate-600">
            <div className="flex items-center gap-2 font-medium text-slate-700">
              <FileJson className="h-4 w-4" />
              输入 JSON 格式要求
            </div>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-white p-4 text-xs leading-relaxed text-slate-600">{`{
  "paper_title": "示例试卷",
  "questions": [
    {
      "serial_number": 1,
      "type": "single_choice",
      "category_name": "示例",
      "content": "计算 $\\\\frac{1}{2}$。",
      "options": [
        { "key": "A", "text": "1/2" },
        { "key": "B", "text": "1" }
      ]
    }
  ]
}`}</pre>
            <ul className="mt-3 list-inside list-disc space-y-1">
              <li>题号 serial_number 必须从 1 开始连续且唯一</li>
              <li>single_choice 必须提供非空 options，且 option key 唯一</li>
              <li>题型支持：single_choice / fill_in_the_blank / calculation</li>
              <li>题干与选项支持 Markdown 与 LaTeX（行内 $...$、独立 $$...$$）</li>
            </ul>
          </div>
        </div>
      )}

      {paperData && (
        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-8">
          <h2 className="text-xl font-semibold text-slate-900">{paperData.paper_title}</h2>
          <p className="mt-2 text-sm text-slate-500">
            共 {paperData.questions.length} 道题，已通过 Schema 校验
          </p>

          <div className="mt-6 max-h-96 space-y-3 overflow-y-auto rounded-xl bg-slate-50 p-4">
            {paperData.questions.map((question, index) => (
              <div key={question.serial_number} className="rounded-lg bg-white p-3 text-sm">
                <span className="font-medium text-slate-700">
                  {index + 1}. [{question.type}] {question.category_name}
                </span>
                <p className="mt-1 truncate text-slate-500">{question.content}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={start}
              className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              开始答题
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg border border-slate-200 px-6 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              重新导入
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-medium">导入失败</p>
          <pre className="mt-1 whitespace-pre-wrap">{error}</pre>
        </div>
      )}

      {fileName && !error && (
        <p className="mt-4 text-center text-sm text-slate-400">已选择文件：{fileName}</p>
      )}
    </div>
  );
}
