import type { ExportData, PaperData, QuestionRecord } from '../types';

/**
 * 纯函数：将 paperData、records 与 totalTimeSpentMs 合并为导出对象。
 * 禁止修改原始输入。
 */
export function mergeExportData(
  paperData: PaperData,
  records: Record<number, QuestionRecord>,
  totalTimeSpentMs: number,
  submitTimestamp: string = new Date().toISOString(),
): ExportData {
  return {
    schema_version: 1,
    paper_title: paperData.paper_title,
    total_time_spent_ms: totalTimeSpentMs,
    submit_timestamp: submitTimestamp,
    questions: paperData.questions.map((question) => {
      const record = records[question.serial_number];
      return {
        ...question,
        time_spent_ms: record?.timeSpentMs ?? 0,
        user_answer: record?.userAnswer ?? null,
        grading: record?.grading ?? null,
        user_note: record?.note ?? '',
      };
    }),
  };
}
