# 刷题记录系统开发指导书（修订版）

本文档针对纯前端刷题记录系统，提供环境配置、开发路径、工程约束、测试与最终验收标准。开发时以《设计说明书》与《架构设计说明书》定义的状态、数据结构和业务边界为准。

## 一、开发工具与依赖部署

### 1. 基础环境

- **Node.js**：18 或以上版本。
- **包管理器**：推荐 `pnpm`，也可使用 `npm`。

### 2. 项目初始化

```bash
npm create vite@latest exam-record-app -- --template react-ts
cd exam-record-app

npm install zustand zod react-markdown remark-math rehype-katex html-to-image lucide-react @radix-ui/react-dialog @radix-ui/react-radio-group
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

KaTeX CSS 必须全局引入，例如：

```typescript
import 'katex/dist/katex.min.css';
```

### 3. 工程目录

推荐：

```text
src/
  components/
  features/
    import/
    testing/
    grading/
    finished/
  store/
  schemas/
  types/
  domain/
  utils/
```

## 二、实现原则

### 1. 状态机优先

主状态固定为：

```typescript
type AppPhase = 'idle' | 'testing' | 'grading' | 'finished';
```

暂停使用：

```typescript
isPaused: boolean
```

不要新增 `paused` 作为主状态，也不要通过组件局部 state 复制一份应用级状态。

### 2. 输入校验必须独立

TypeScript interface 不能替代 JSON 运行时校验。上传文件必须先 `JSON.parse()`，再通过 Zod schema 校验。

校验失败时不得写入 Store。

至少检查：

- `paper_title`；
- `questions`；
- 每题必要字段；
- 题号从 1 开始并连续唯一；
- `single_choice` 必须存在 `options`；
- option key 唯一。

### 3. 计时器规范

严禁使用：

```typescript
setInterval(() => timeSpent++, 1000);
```

作为真实计时方案。

必须维护时间戳，并使用 `Date.now()` 差值累计。

推荐把计时逻辑放在 `src/domain/timer.ts`，由 Store 调用。UI 组件只负责触发 action 和显示结果。

### 4. 暂停规范

暂停的处理顺序必须是：

1. 结算暂停前时间；
2. `isPaused = true`；
3. 更新 `lastActiveTimestamp`。

恢复的处理顺序必须是：

1. `isPaused = false`；
2. `lastActiveTimestamp = Date.now()`。

暂停期间不得计时。

### 5. 后台运行规范

浏览器后台运行或最小化不等于暂停。除非用户主动点击暂停，否则系统仍处于有效答题状态。

`visibilitychange` 可用于触发时间结算或重新同步，但不能直接改变 `isPaused`。

### 6. 刷新恢复规范

持久化必须能保留：

- 原始试卷；
- 当前题；
- 所有用户答案；
- 每题计时；
- 总计时；
- 判卷与备注；
- 当前阶段；
- 暂停状态；
- 计时基准。

恢复时必须重新建立当前时间基准，不能因为 React hydration 或页面加载时间而重复计算。

### 7. LaTeX 规范

外部 JSON 按 JSON 标准对反斜杠进行转义。JSON 解析后，不允许再执行额外的 LaTeX 反转义正则。

数学边界采用 Markdown 数学语法：

- `$...$`：行内公式；
- `$$...$$`：独立公式。

KaTeX 作为最终数学渲染器。

### 8. Zustand 不可变更新规范

禁止：

```typescript
records[id].timeSpentMs += delta;
```

这种直接修改已有对象引用的写法。

必须通过新对象更新，或使用 Immer。

例如：

```typescript
set((state) => ({
  records: {
    ...state.records,
    [id]: {
      ...state.records[id],
      timeSpentMs: state.records[id].timeSpentMs + delta,
    },
  },
}));
```

## 三、功能实现优先级

### P0：Schema、渲染与导入

里程碑：上传合法 JSON 后能稳定看到整份试卷。

1. 定义 TypeScript types。
2. 定义 Zod schemas。
3. 实现 JSON 文件读取与错误处理。
4. 实现题号、题型、选项校验。
5. 实现 `MarkdownRenderer`。
6. 验证行内与独立 LaTeX。

### P1：Store、状态机与计时

里程碑：能够完成一次真实答题，并得到正确的总计时和单题计时。

1. 创建 `useAppStore`。
2. 实现 `idle -> testing`。
3. 实现上一题/下一题。
4. 实现三种题型的输入。
5. 实现计时纯逻辑。
6. 实现暂停/恢复。
7. 验证后台运行与刷新恢复的计时行为。

### P2：批改与导出

里程碑：完成一次完整的“答题 → 交卷 → 批改 → 导出”。

1. 交卷并结算最后一次计时。
2. 进入 `grading`。
3. 实现 `correct / wrong / uncertain`。
4. 实现批改备注。
5. 完成全部题目的判卷检查。
6. 实现纯函数 merge。
7. 生成 `result.json`。

### P3：外围能力与交付

里程碑：达到稳定可交付状态。

1. `localStorage` 持久化。
2. 恢复/放弃快照。
3. DOM 转图片。
4. Clipboard API。
5. 完成页统计与重新开始。
6. 异常提示与权限失败处理。

## 四、核心数据模型

```typescript
type GradingResult = 'correct' | 'wrong' | 'uncertain' | null;

type AppPhase = 'idle' | 'testing' | 'grading' | 'finished';

interface QuestionRecord {
  timeSpentMs: number;
  userAnswer: string | null;
  grading: GradingResult;
  note: string;
}
```

导出字段固定为：

- `schema_version`
- `paper_title`
- `total_time_spent_ms`
- `submit_timestamp`
- 每题 `time_spent_ms`
- 每题 `user_answer`
- 每题 `grading`
- 每题 `user_note`

V1 的 `schema_version` 为 `1`。

## 五、自动化测试要求

至少为 `src/domain` 和 `src/schemas` 编写单元测试。

必须覆盖：

1. 开始答题后计时增加；
2. 切题时上一题时间被结算；
3. 暂停 1 分钟不计时；
4. 恢复后重新计时；
5. 后台运行 5 分钟仍计入；
6. 交卷时最后一段时间被结算；
7. 交卷后时间不再增加；
8. 非法 JSON 被拦截；
9. 非连续题号被拦截；
10. 单选题缺少 options 被拦截；
11. 所有题目完成判卷后才能进入 `finished`；
12. merge 不修改原始 `paperData`；
13. 导出的 JSON 能重新解析；
14. 导出的每道题都具有要求的运行时字段。

计时测试建议使用可控的时间来源（fake timers 或可注入 clock），避免单元测试依赖真实等待。

## 六、功能验收

### 1. 文件上传

上传缺少 `questions`、题号异常、题型非法等 JSON 时，系统必须显示明确错误，页面不白屏，也不能污染已有有效 Store。

### 2. 数学公式渲染

至少验证：

- 行内公式；
- 独立公式；
- 分数；
- 积分；
- 矩阵；
- 多行公式。

不得出现多余反斜杠或公式错位。

### 3. 题型交互

单选题能够保存 option key；填空题能够保存文本；计算题能够保存多行文本/公式。

### 4. 批改

每题能够设置 `correct / wrong / uncertain`，并保存备注。未完成全部判卷时，不能进入 `finished`。

### 5. 截图复制

点击“复制为图片”后，能够粘贴到支持图片剪贴板的应用中；公式、字体和布局不能出现明显错位。浏览器不支持或权限被拒绝时必须给出提示。

### 6. 导出

`result.json` 必须能够被标准 JSON 解析器正常读取，并包含全部原始题目字段以及运行时扩展字段。

## 七、状态与异常行为验收

### 暂停

在答题过程中暂停，等待 1 分钟，再恢复。单题和总用时均不得包含暂停期间的 1 分钟。

### 后台挂机

在答题过程中切换浏览器后台运行 5 分钟，再返回。恢复后计时数据应包含实际经过的时间，不得因为浏览器标签页不可见而自动停止。

### 页面刷新

在答题完成约 50% 时执行 F5。页面重新加载后，应恢复到之前的答题阶段，并保留当前答案、历史用时、当前题目、总计时及暂停状态。

### 交卷后计时

点击交卷后等待一段时间，所有题目与总用时都不得继续增加。

### 恢复旧快照

存在未完成快照时启动应用，必须允许用户“恢复”或“放弃”。放弃后旧快照必须被清除。

## 八、交付标准

完成以下条件后才视为 V1 交付：

- P0–P3 全部完成；
- 核心 domain 与 schema 单元测试通过；
- 三类题型可正常作答；
- 暂停、后台运行、刷新恢复与交卷计时全部通过验收；
- 批改结果和备注可稳定导出；
- 导出的 JSON 可以被重新解析；
- 浏览器异常、JSON 错误和剪贴板权限错误均不会导致页面白屏。
