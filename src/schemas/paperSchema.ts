import { z } from 'zod';
import type { PaperData } from '../types';

export const optionSchema = z.object({
  key: z.string().min(1, '选项 key 不能为空字符串'),
  text: z.string(),
});

export const questionTypeSchema = z.enum([
  'single_choice',
  'fill_in_the_blank',
  'calculation',
]);

export const questionInputSchema = z.object({
  serial_number: z.number().int('题号必须为整数').positive('题号必须为正整数'),
  type: questionTypeSchema,
  category_name: z.string().min(1, 'category_name 不能为空字符串'),
  content: z.string(),
  options: z.array(optionSchema).optional(),
});

export const paperInputSchema = z
  .object({
    paper_title: z.string().min(1, 'paper_title 不能为空字符串'),
    questions: z.array(questionInputSchema).min(1, 'questions 至少包含一道题'),
  })
  .superRefine((data, ctx) => {
    const serials = data.questions.map((q) => q.serial_number);
    const sorted = [...serials].sort((a, b) => a - b);
    const expected = Array.from({ length: data.questions.length }, (_, i) => i + 1);

    const isContinuous = sorted.every((value, index) => value === expected[index]);
    const isUnique = new Set(serials).size === serials.length;

    if (!isUnique) {
      ctx.addIssue({
        code: 'custom',
        path: ['questions'],
        message: 'serial_number 必须唯一，当前存在重复题号',
      });
    }

    if (!isContinuous) {
      ctx.addIssue({
        code: 'custom',
        path: ['questions'],
        message: 'serial_number 必须为从 1 开始的连续正整数',
      });
    }

    data.questions.forEach((question, index) => {
      if (question.type === 'single_choice') {
        if (!question.options || question.options.length === 0) {
          ctx.addIssue({
            code: 'custom',
            path: ['questions', index, 'options'],
            message: `第 ${question.serial_number} 题为 single_choice，必须存在非空 options`,
          });
        }
      }

      if (question.options) {
        const keys = question.options.map((option) => option.key);
        if (new Set(keys).size !== keys.length) {
          ctx.addIssue({
            code: 'custom',
            path: ['questions', index, 'options'],
            message: `第 ${question.serial_number} 题的 option key 必须唯一`,
          });
        }
      }
    });
  });

export function parsePaperData(jsonText: string): PaperData {
  const raw = JSON.parse(jsonText);
  const parsed = paperInputSchema.parse(raw);
  return parsed;
}

export function formatZodError(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const path = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
      return `${path}${issue.message}`;
    })
    .join('\n');
}

export function parsePaperDataWithErrors(jsonText: string): {
  success: true;
  data: PaperData;
} | {
  success: false;
  error: string;
} {
  try {
    const raw = JSON.parse(jsonText);
    const parsed = paperInputSchema.parse(raw);
    return { success: true, data: parsed };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: formatZodError(error) };
    }
    if (error instanceof Error) {
      return { success: false, error: `JSON 解析失败：${error.message}` };
    }
    return { success: false, error: 'JSON 解析失败：未知错误' };
  }
}
