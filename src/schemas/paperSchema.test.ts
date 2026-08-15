import { describe, expect, it } from 'vitest';
import { parsePaperDataWithErrors } from './paperSchema';

function validPaperJson(): string {
  return JSON.stringify({
    paper_title: '测试试卷',
    questions: [
      {
        serial_number: 1,
        type: 'single_choice',
        category_name: '选择',
        content: '第一题',
        options: [
          { key: 'A', text: '选项 A' },
          { key: 'B', text: '选项 B' },
        ],
      },
      {
        serial_number: 2,
        type: 'fill_in_the_blank',
        category_name: '填空',
        content: '第二题',
      },
    ],
  });
}

describe('paperSchema 校验', () => {
  it('非法 JSON 被拦截', () => {
    const result = parsePaperDataWithErrors('{ not valid json');
    expect(result.success).toBe(false);
  });

  it('缺少 questions 字段被拦截', () => {
    const result = parsePaperDataWithErrors(JSON.stringify({ paper_title: '没有题' }));
    expect(result.success).toBe(false);
  });

  it('非连续题号被拦截', () => {
    const json = JSON.stringify({
      paper_title: '测试试卷',
      questions: [
        {
          serial_number: 1,
          type: 'single_choice',
          category_name: '选择',
          content: '第一题',
          options: [{ key: 'A', text: '选项 A' }],
        },
        {
          serial_number: 3,
          type: 'fill_in_the_blank',
          category_name: '填空',
          content: '第三题',
        },
      ],
    });
    const result = parsePaperDataWithErrors(json);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain('连续');
    }
  });

  it('重复题号被拦截', () => {
    const json = JSON.stringify({
      paper_title: '测试试卷',
      questions: [
        {
          serial_number: 1,
          type: 'single_choice',
          category_name: '选择',
          content: '第一题',
          options: [{ key: 'A', text: '选项 A' }],
        },
        {
          serial_number: 1,
          type: 'fill_in_the_blank',
          category_name: '填空',
          content: '第二题',
        },
      ],
    });
    const result = parsePaperDataWithErrors(json);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain('唯一');
    }
  });

  it('单选题缺少 options 被拦截', () => {
    const json = JSON.stringify({
      paper_title: '测试试卷',
      questions: [
        {
          serial_number: 1,
          type: 'single_choice',
          category_name: '选择',
          content: '第一题',
        },
      ],
    });
    const result = parsePaperDataWithErrors(json);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain('options');
    }
  });

  it('未知题型被拦截', () => {
    const json = JSON.stringify({
      paper_title: '测试试卷',
      questions: [
        {
          serial_number: 1,
          type: 'unknown_type',
          category_name: '未知',
          content: '题目',
        },
      ],
    });
    const result = parsePaperDataWithErrors(json);
    expect(result.success).toBe(false);
  });

  it('option key 重复被拦截', () => {
    const json = JSON.stringify({
      paper_title: '测试试卷',
      questions: [
        {
          serial_number: 1,
          type: 'single_choice',
          category_name: '选择',
          content: '第一题',
          options: [
            { key: 'A', text: '选项 A' },
            { key: 'A', text: '选项 B' },
          ],
        },
      ],
    });
    const result = parsePaperDataWithErrors(json);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain('key');
    }
  });

  it('合法 JSON 能通过校验', () => {
    const result = parsePaperDataWithErrors(validPaperJson());
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.paper_title).toBe('测试试卷');
      expect(result.data.questions).toHaveLength(2);
    }
  });
});
