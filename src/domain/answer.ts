import type { QuestionRecord } from '../types';

/**
 * V1 所有题型均以字符串承载答案。
 * 已完成作答定义为：答案非 null 且去除首尾空白后不为空。
 */
export function isQuestionAnswered(record: QuestionRecord | undefined): boolean {
  if (!record) return false;
  return record.userAnswer !== null && record.userAnswer.trim().length > 0;
}
