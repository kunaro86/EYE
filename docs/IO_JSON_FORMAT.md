## 输入 JSON 格式

```json
{
  "paper_title": "示例试卷",
  "questions": [
    {
      "serial_number": 1,
      "type": "single_choice",
      "category_name": "示例",
      "content": "计算 $\\frac{1}{2}$。",
      "options": [
        { "key": "A", "text": "1/2" },
        { "key": "B", "text": "1" }
      ]
    }
  ]
}
```

约束：

- `serial_number` 为从 1 开始的连续唯一正整数；
- `single_choice` 必须存在非空 `options`；
- option 的 `key` 必须唯一；
- 题型支持：`single_choice` / `fill_in_the_blank` / `calculation`；
- 题干、选项支持 Markdown 与 LaTeX（行内 `$...$`、独立 `$$...$$`）。

## 输出 JSON 格式

导出文件在原始题目的同级节点追加运行时字段：

- `time_spent_ms`
- `user_answer`
- `grading`
- `user_note`

最外层增加：

- `schema_version`（V1 固定为 `1`）
- `paper_title`
- `total_time_spent_ms`
- `submit_timestamp`
