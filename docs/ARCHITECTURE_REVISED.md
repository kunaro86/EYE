# 刷题记录系统前端架构设计说明书（修订版）

本设计基于纯前端单页应用（SPA）架构，限定现代前端技术栈，并对数据的完整生命周期、状态机、计时、持久化与导出协议进行明确规范。

## 1. 技术栈选型

- **核心框架**：React 18 + TypeScript + Vite
- **状态管理**：Zustand
- **运行时数据校验**：Zod
- **样式方案**：Tailwind CSS + Radix UI
- **Markdown 与公式渲染**：`react-markdown` + `remark-math` + `rehype-katex`
- **DOM 转图像**：`html-to-image`
- **图标**：`lucide-react`

TypeScript 负责编译期约束，Zod 负责用户上传 JSON 的运行时校验。两者不能互相替代。

## 2. 分层原则

建议采用以下目录职责：

```text
src/
  components/       # 纯 UI 组件
  features/         # 按业务功能组织的页面与交互
    import/
    testing/
    grading/
    finished/
  store/             # Zustand store 与状态转换 action
  schemas/           # Zod schema
  types/             # TypeScript 类型
  domain/            # 纯业务逻辑，如计时与数据合并
  utils/             # 通用工具
```

核心原则：计时和导出合并等可测试业务逻辑尽量写成纯函数，不把所有业务逻辑塞进 React 组件或 `useEffect`。

## 3. 数据结构与状态模型

### 3.1 输入结构

```typescript
interface Option {
  key: string;
  text: string;
}

type QuestionType =
  | 'single_choice'
  | 'fill_in_the_blank'
  | 'calculation';

interface QuestionInput {
  serial_number: number;
  type: QuestionType;
  category_name: string;
  content: string;
  options?: Option[];
}

interface PaperData {
  paper_title: string;
  questions: QuestionInput[];
}
```

V1 校验约束：

- `serial_number` 为从 1 开始的连续唯一正整数；
- `single_choice` 必须存在非空 `options`；
- option 的 `key` 必须唯一；
- 所有题目必须包含必要字段；
- 不允许未知题型进入运行态。

### 3.2 运行时题目记录

```typescript
type GradingResult = 'correct' | 'wrong' | 'uncertain' | null;

interface QuestionRecord {
  timeSpentMs: number;
  userAnswer: string | null;
  grading: GradingResult;
  note: string;
}
```

不用 `isCorrect: boolean | null` 表达批改结果，因为 V1 明确支持三分类判卷，并为未来“部分正确”等结果保留扩展空间。

### 3.3 Store 状态

```typescript
type AppPhase = 'idle' | 'testing' | 'grading' | 'finished';

interface TimerState {
  lastActiveTimestamp: number | null;
  currentQuestionId: number | null;
}

interface AppState {
  phase: AppPhase;
  isPaused: boolean;
  paperData: PaperData | null;
  records: Record<number, QuestionRecord>;
  currentQuestionId: number;
  totalTimeSpentMs: number;
  timer: TimerState;
}
```

`isPaused` 只在 `phase === 'testing'` 时有业务意义。

### 3.4 状态转换

```text
idle
  |
  | start
  v
testing <---- pause/resume ----> testing
  |
  | submit
  v
grading
  |
  | finish grading
  v
finished
```

禁止以下非法转换：

- `grading -> testing`；
- `finished -> grading`；
- `finished` 后继续修改答题记录；
- `idle` 下运行计时。

重新做一份试卷应重新加载或重新初始化新的状态实例。

## 4. 数据处理生命周期

### 4.1 Parse & Init

1. 用户选择 JSON 文件。
2. 使用 `JSON.parse()` 解析文本。
3. 使用 Zod 校验完整结构。
4. 校验题号连续性、题型与选项约束。
5. 初始化 `paperData`。
6. 遍历题目，创建默认 `QuestionRecord`：耗时 0、答案为空、批改为空、备注为空。
7. 进入 `idle`。

任何一步失败都不得修改当前有效答题状态。

### 4.2 Start

开始答题时：

- `phase = 'testing'`；
- `isPaused = false`；
- `currentQuestionId` 指向第一题；
- `lastActiveTimestamp = Date.now()`。

### 4.3 Runtime Update

计时以时间戳差值为唯一真实来源。

伪代码：

```typescript
const now = Date.now();
const delta = now - (timer.lastActiveTimestamp ?? now);

if (phase === 'testing' && !isPaused && timer.currentQuestionId !== null) {
  records[timer.currentQuestionId].timeSpentMs += delta;
  totalTimeSpentMs += delta;
}

timer.lastActiveTimestamp = now;
```

正式实现必须保证状态更新不可变；可以使用展开运算符或 Immer。

`setInterval` 只能作为 UI 更新时间的触发器，绝不能作为真实耗时的来源。

### 4.4 切题

切换题目时必须按固定顺序：

1. 结算当前题的时间；
2. 更新 `currentQuestionId`；
3. 将 `lastActiveTimestamp` 更新为当前时间。

如果题目没有发生实际切换，不应重复结算相同时间段。

### 4.5 Pause / Resume

暂停时：

1. 先结算暂停发生之前的有效时间；
2. 设置 `isPaused = true`；
3. `lastActiveTimestamp` 更新为暂停时刻。

恢复时：

1. 设置 `isPaused = false`；
2. 将 `lastActiveTimestamp = Date.now()`；
3. 不追算暂停期间时间。

### 4.6 Submit

交卷时：

1. 结算当前题的最后一段有效时间；
2. 停止所有计时；
3. 设置 `phase = 'grading'`；
4. 后续任何时间都不得进入 `timeSpentMs` 或 `totalTimeSpentMs`。

### 4.7 Grading

用户逐题写入：

- `grading`；
- `note`。

完成批改的判断条件为所有题目的 `grading !== null`。

### 4.8 Merge & Export

导出必须是纯函数：输入 `paperData + records + totalTimeSpentMs`，输出新的结果对象；禁止修改原始输入。

```typescript
const exportData = {
  schema_version: 1,
  paper_title: paperData.paper_title,
  total_time_spent_ms: totalTimeSpentMs,
  submit_timestamp: new Date().toISOString(),
  questions: paperData.questions.map((q) => ({
    ...q,
    time_spent_ms: records[q.serial_number]?.timeSpentMs ?? 0,
    user_answer: records[q.serial_number]?.userAnswer ?? null,
    grading: records[q.serial_number]?.grading ?? null,
    user_note: records[q.serial_number]?.note ?? '',
  })),
};
```

## 5. Markdown 与 LaTeX 渲染

创建通用 `MarkdownRenderer` 组件，配置：

- `react-markdown`
- `remark-math`
- `rehype-katex`

必须全局加载 KaTeX CSS。

输入处理原则：JSON 解析完成后，不对 LaTeX 进行额外反转义或正则替换。JSON 本身负责反斜杠转义；数学公式边界由 `$...$` / `$$...$$` 标识。

因此类似：

```json
{
  "content": "计算 $\\frac{1}{2}$。"
}
```

经过 `JSON.parse()` 后即可直接进入 Markdown 数学渲染管线。

## 6. 图片复制

`QuestionCard` 使用 `useRef` 获取当前 DOM 节点。

点击“复制为图片”后：

1. 调用 `html-to-image` 的 `toBlob()`；
2. 必要时临时提供纯背景色，确保截图稳定；
3. 调用 Clipboard API 写入 PNG；
4. 处理浏览器权限拒绝及不支持情况并显示错误提示。

剪贴板功能属于增强能力，不得阻塞主要答题流程。

## 7. 本地持久化与恢复

使用 `zustand/middleware/persist` + `localStorage`。

持久化对象至少包含：

- `paperData`；
- `phase`；
- `isPaused`；
- `records`；
- `currentQuestionId`；
- `totalTimeSpentMs`；
- `timer`。

恢复流程必须验证快照版本与结构；不兼容快照应安全丢弃，而不是直接反序列化导致页面崩溃。

刷新恢复时，不允许把“页面加载等待时间”重复计入。恢复逻辑应先取得当前时间，再重新建立计时基准。

## 8. 安全与稳健性

- 外部 JSON 永远视为不可信输入。
- Markdown/HTML 渲染配置不得允许任意脚本执行。
- 导出文件由本地对象生成，不向网络发送用户答题数据。
- 所有文件读取、解析、剪贴板及下载操作都必须处理异常。

## 9. 可测试业务逻辑

至少独立测试以下纯逻辑：

- 题目计时累计；
- 暂停/恢复；
- 切题；
- 交卷结算；
- JSON schema 校验；
- 所有题目完成批改判断；
- 输入数据与运行时数据的 merge；
- 导出 JSON 的结构完整性。
