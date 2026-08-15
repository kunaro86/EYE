# 刷题记录系统

无后端的纯前端单页应用（SPA），用于导入标准化 JSON 试卷、记录答题过程、人工批改与导出结构化结果。

## 技术栈

- React 18 + TypeScript + Vite
- Zustand（含 persist 持久化）
- Zod 运行时校验
- Tailwind CSS + Radix UI
- react-markdown + remark-math + rehype-katex
- html-to-image（复制为图片）
- lucide-react 图标

## 快速开始

```bash
npm install
npm run dev
```

构建与测试：

```bash
npm run build
npm test
```

## 使用流程

1. 在首页上传标准化 JSON 试卷（示例：`examples/sample-paper.json`）。
> 该 JSON 文件的格式规范：见docs/IO_JSON_FORMAT.md
> 该 JSON 文件的获取：将 docs/parsing_rules_prompt.md 作为有视觉能力的外部 LLM 的提示词，让其解析原始试卷。

2. 点击“开始答题”，进入答题页。
3. 答题过程中可暂停/恢复、切换题目、复制题目为图片。
4. 点击“提交答卷”进入批改页，逐题标记 `correct / wrong / uncertain` 并填写备注。
5. 全部判卷完成后，点击“完成批改”进入完成页。
6. 下载 `result.json` 或重新开始。

## 已知问题
见 /docs/KNOWN_ISSUES.md
