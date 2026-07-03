# PV智枢 UI/UX 高优先级优化方案

> 版本：v1.0 | 日期：2026-07-02 | 范围：初赛 Demo 前冲刺优化

---

## 一、信息架构优化（P0）

### 1.1 任务详情页标签重组

**当前问题**（`src/pages/TaskDetailPage.tsx` 第362-387行）

任务标题下方同时堆叠 8 个标签/标记：
- PriorityTag（优先级）
- StatusBadge（状态）
- blocked 阻塞标签
- RiskTag HIGH（高风险）
- SeverityTag（严重性）
- caseId（病例编号）
- signalFlag 信号标记
- followUpRound 随访轮次

所有标签平铺在同一行，无视觉分组，用户无法快速识别"当前最重要的是什么"。

**优化目标**

建立三级信息层级：核心标识（1眼）> 风险警示（2眼）> 辅助属性（按需查看）。

**具体实现建议**

```tsx
// 建议的新结构：将标签分为三个区域

{/* 第一行：核心身份标识 - 始终可见 */}
<div className="flex items-center gap-2 mb-2 flex-wrap">
  <StatusBadge status={task.status} />
  <PriorityTag p={task.priority} />
  {task.caseId && (
    <span className="chip chip-mono bg-ink-900/[0.04] text-ink-700">
      {task.caseId}
    </span>
  )}
</div>

{/* 第二行：风险与警示 - 仅在高风险时突出 */}
<div className="flex items-center gap-2 mb-3">
  {task.blocked && (
    <span className="chip bg-danger-500/10 text-danger-700 border-danger-500/30">
      <Lock className="w-3 h-3" /> 前置阻塞 · {predecessorTasks.find(t=>!t.done)?.title}
    </span>
  )}
  {task.riskLevel === 'HIGH' && !task.blocked && (
    <RiskTag level="HIGH" />
  )}
  {daysUntilRegDeadline !== undefined && daysUntilRegDeadline <= 3 && (
    <span className="chip bg-amber-50 text-amber-700 border-amber-200">
      <Clock className="w-3 h-3" /> 法规截止剩 {daysUntilRegDeadline} 天
    </span>
  )}
</div>

{/* 第三行：医学属性折叠面板 */}
<MedicalAttributesPanel 
  severity={task.severity}
  seriousness={task.seriousness}
  signalFlag={task.signalFlag}
  followUpRound={task.followUpRound}
  meddraPt={task.meddraPt}
  meddraLlt={task.meddraLlt}
  defaultExpanded={false} // 默认折叠
/>
```

**折叠面板设计**

- 折叠态：显示一行摘要 "医学属性 · 严重/危及生命 · MedDRA PT 已编码 · 随访-2"
- 展开态：显示完整医学评估卡片（严重性、因果关系、MedDRA、信号标记、随访）
- 记忆用户展开偏好（localStorage）

**预期效果**

- 首屏标签数量从 8 个降至 3-4 个
- 高风险信息通过条件渲染动态暴露，减少认知负荷
- 医学属性归拢到专业区域，非医学角色可折叠忽略

---

### 1.2 任务元信息行重组

**当前问题**（第447-488行）

MetaItem 平铺展示：截止、法规截止、项目、产品、区域。在窄屏下会换行混乱。

**优化目标**

将元信息按"时间紧迫性"和"归属信息"分组，法规截止日作为高优先字段突出。

**具体实现建议**

```tsx
{/* 时间紧迫区 - 左侧强视觉 */}
<div className="flex items-center gap-4 flex-wrap">
  <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-ink-900/[0.02]">
    <Clock4 className="w-3.5 h-3.5 text-ink-400" />
    <span className={cn("text-[12.5px] font-mono font-semibold", dueTone)}>
      {formatDate(task.dueAt)} · {relativeFromNow(task.dueAt)}
    </span>
  </div>
  
  {task.regulatoryDeadline && (
    <div className={cn(
      "flex items-center gap-2 px-3 py-1.5 rounded-lg",
      isRegOverdue ? "bg-danger-50" : isRegUrgent ? "bg-amber-50" : "bg-teal-50"
    )}>
      <FileCheck className="w-3.5 h-3.5" />
      <span className="text-[12.5px] font-mono font-semibold">
        法规截止 {formatDate(task.regulatoryDeadline)}
      </span>
    </div>
  )}
</div>

{/* 归属信息 - 右侧弱视觉，可折叠 */}
<div className="flex items-center gap-3 text-[11.5px] text-ink-500 mt-2">
  <span>{project?.name}</span>
  <span className="text-ink-300">·</span>
  <span>{task.product ?? '—'}</span>
  <span className="text-ink-300">·</span>
  <span>{task.region ?? '—'}</span>
</div>
```

**预期效果**

- 截止日和法规截止日获得独立卡片式视觉，优先级一目了然
- 项目/产品/区域降级为次要信息行
- 整体高度减少约 30%

---

## 二、交互流程优化（P0/P1）

### 2.1 通知下拉面板增强

**当前问题**

TopBar 已有通知下拉（`src/components/TopBar.tsx` 第158-224行），但存在以下问题：
1. 面板宽度仅 360px，单条通知过长时内容被截断
2. 无分类筛选，高优先级通知（逾期、退回）与普通通知混排
3. 未读通知仅通过左侧细线和圆点标识，不够醒目
4. 点击通知跳转后无"已读"反馈动画

**优化目标**

将通知面板升级为"智能优先级收件箱"，3 秒内定位最紧急事项。

**具体实现建议**

```tsx
{/* 增强版通知面板 */}
<div className="absolute right-0 top-full mt-1.5 w-[400px] surface z-50 animate-fade-in shadow-xl rounded-xl">
  {/* 头部：统计 + 快捷筛选 */}
  <div className="flex items-center justify-between px-4 pt-3 pb-2">
    <div className="flex items-center gap-2">
      <span className="text-[13px] font-semibold text-ink-800">通知</span>
      {unread > 0 && (
        <span className="chip bg-danger-500 text-white border-0 text-[10px]">
          {unread} 未读
        </span>
      )}
    </div>
    <div className="flex items-center gap-1">
      <button 
        onClick={() => setNotifFilter('urgent')}
        className={cn("px-2 py-1 rounded text-[11px]", filter==='urgent'?"bg-danger-50 text-danger-700":"text-ink-500")}
      >
        紧急
      </button>
      <button onClick={markAllRead} className="text-[11px] text-cobalt-600 hover:underline">
        全部已读
      </button>
    </div>
  </div>
  
  {/* 分组列表：逾期/退回优先置顶 */}
  <div className="max-h-[420px] overflow-y-auto scrollbar-thin">
    {urgentNotifs.length > 0 && (
      <div className="px-3 py-1.5 bg-danger-50/50">
        <span className="text-[10px] font-semibold text-danger-700 uppercase tracking-wider">
          需立即处理 · {urgentNotifs.length}
        </span>
      </div>
    )}
    {urgentNotifs.map(n => <NotifItem key={n.id} data={n} variant="urgent" />)}
    
    {normalNotifs.length > 0 && (
      <div className="px-3 py-1.5">
        <span className="text-[10px] font-semibold text-ink-500 uppercase tracking-wider">其他通知</span>
      </div>
    )}
    {normalNotifs.map(n => <NotifItem key={n.id} data={n} variant="normal" />)}
  </div>
  
  {/* 底部：跳转完整通知中心 */}
  <div className="px-4 py-2.5 border-t border-ink-900/5 text-center">
    <button onClick={() => navigate('/notifications')} className="text-[12px] text-cobalt-600 hover:underline">
      查看全部通知 →
    </button>
  </div>
</div>
```

**NotifItem 组件增强**

```tsx
function NotifItem({ data, variant }: { data: Notification; variant: 'urgent' | 'normal' }) {
  return (
    <button
      onClick={() => { markRead(data.id); navigateToSource(data); }}
      className={cn(
        "w-full text-left px-3 py-2.5 flex gap-3 transition-colors",
        variant === 'urgent' 
          ? "hover:bg-danger-50/30 border-l-2 border-l-danger-500" 
          : "hover:bg-ink-900/[0.03] border-l-2 border-l-transparent",
        data.status === 'UNREAD' && variant === 'normal' && "bg-cobalt-50/20"
      )}
    >
      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", categoryBg[data.category])}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className={cn("text-[12.5px] leading-snug", data.status==='UNREAD'?"font-semibold text-ink-900":"text-ink-700")}>
          {data.content}
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className="chip text-[10px]" style={categoryTone[data.category]}>
            {CATEGORY_CONFIG[data.category].label}
          </span>
          <span className="text-[10.5px] text-ink-400 font-mono">
            {relativeFromNow(data.createdAt)}
          </span>
        </div>
      </div>
      {data.status === 'UNREAD' && <div className="w-2 h-2 rounded-full bg-cobalt-500 mt-1 shrink-0" />}
    </button>
  );
}
```

**预期效果**

- 紧急通知（OVERDUE/REVIEW RETURNED）获得红色边框分组置顶
- 单条通知展示分类标签 + 相对时间，信息密度提升 40%
- 面板增加跳转入口，与独立通知中心形成互补而非替代

---

### 2.2 看板响应式布局重构

**当前问题**（`src/components/KanbanBoard.tsx` 第279行）

```tsx
<div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-3">
```

- `md:grid-cols-3`：平板端 3 列，单列宽度极小，卡片内容严重截断
- `xl:grid-cols-5`：桌面端 5 列，每列约 280px，勉强可用但无呼吸空间
- 移动端无横向滚动，5 列被压缩为 1 列，垂直方向极长

**优化目标**

实现"移动端横向滑动、桌面端弹性列宽、超宽屏自适应"的三级响应式。

**具体实现建议**

```tsx
{/* 看板容器：桌面端弹性网格，移动端横向滚动 */}
<div className="hidden md:grid md:grid-cols-5 lg:grid-cols-5 xl:grid-cols-5 gap-3">
  {COLUMNS.map(renderColumn)}
</div>

{/* 移动端：横向滑动列 */}
<div className="md:hidden flex gap-3 overflow-x-auto scrollbar-thin snap-x snap-mandatory pb-2 -mx-2 px-2">
  {COLUMNS.map(status => (
    <div key={status} className="w-[85vw] shrink-0 snap-start">
      {renderColumn(status)}
    </div>
  ))}
</div>
```

**列宽优化**

```tsx
{/* 列容器增加最小宽度保障 */}
<div className={cn(
  'surface flex flex-col min-h-[200px] transition-all min-w-[240px]',
  isHover && 'ring-2 ring-cobalt-400 bg-cobalt-50/50',
)}>
```

**卡片优化（窄列适配）**

```tsx
{/* 卡片标签精简：移动端只显示优先级，hover 显示风险 */}
<div className="flex flex-wrap items-center gap-1.5 mt-2">
  <Avatar userId={task.assigneeId} size={20} />
  {/* 仅在高风险或屏幕足够时显示 RiskTag */}
  {task.riskLevel === 'HIGH' && <RiskTag level="HIGH" />}
  <div className="ml-auto flex items-center gap-1 text-[11px] shrink-0">
    <CalendarClock className="w-3 h-3 text-ink-400" />
    <span className={cn('font-mono', dueTone(task.dueAt, isDone))}>
      {formatDate(task.dueAt, 'short')} {/* 短格式：07/15 */}
    </span>
  </div>
</div>
```

**增加列宽指示器**

```tsx
{/* 在移动端底部增加滑动提示 */}
<div className="md:hidden flex justify-center gap-1 mt-2">
  {COLUMNS.map((status, i) => (
    <div key={status} className={cn(
      "w-1.5 h-1.5 rounded-full transition-colors",
      activeColumn === i ? "bg-cobalt-500" : "bg-ink-300"
    )} />
  ))}
</div>
```

**预期效果**

- 移动端：单列 85vw 宽度，横向滑动切换，每列内容完整可读
- 桌面端：最小 240px 列宽，5 列均匀分布
- 增加滑动指示器，降低用户学习成本

---

### 2.3 空状态组件体系

**当前问题**（`src/components/Empty.tsx`）

```tsx
export default function Empty() {
  return <div className="flex h-full items-center justify-center">Empty</div>
}
```

组件存在但完全未使用，且设计简陋。以下场景缺少引导：
1. AI 助手页面生成前（`src/pages/AIPage.tsx`）
2. 批量操作无选中项（`src/pages/ProjectDetailPage.tsx`）
3. 高级搜索无结果
4. 随访记录为空
5. 证据上传区为空

**优化目标**

建立可复用的 EmptyState 组件体系，每个空状态提供"解释 + 行动引导"。

**具体实现建议**

```tsx
// src/components/EmptyState.tsx
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  variant?: 'default' | 'inline' | 'compact';
  className?: string;
}

export function EmptyState({ 
  icon: Icon, 
  title, 
  description, 
  action, 
  variant = 'default',
  className 
}: EmptyStateProps) {
  const variants = {
    default: 'py-12',
    inline: 'py-6',
    compact: 'py-3',
  };
  
  return (
    <div className={cn('text-center', variants[variant], className)}>
      <div className={cn(
        "mx-auto flex items-center justify-center mb-3",
        variant === 'default' && "w-14 h-14 rounded-full bg-ink-100",
        variant === 'inline' && "w-10 h-10 rounded-lg bg-ink-100",
        variant === 'compact' && "w-8 h-8 rounded-md bg-ink-100",
      )}>
        <Icon className={cn(
          "text-ink-400",
          variant === 'default' && "w-7 h-7",
          variant === 'inline' && "w-5 h-5", 
          variant === 'compact' && "w-4 h-4",
        )} />
      </div>
      <div className={cn(
        "font-semibold text-ink-800",
        variant === 'default' && "text-[15px]",
        variant === 'inline' && "text-[13.5px]",
        variant === 'compact' && "text-[12.5px]",
      )}>
        {title}
      </div>
      {description && (
        <div className="text-[12px] text-ink-500 mt-1.5 max-w-sm mx-auto">{description}</div>
      )}
      {action && (
        <button 
          onClick={action.onClick} 
          className="btn btn-soft text-[12px] mt-3"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
```

**场景化配置表**

| 场景 | 图标 | 标题 | 描述 | 行动按钮 |
|---|---|---|---|---|
| AI 无草稿 | Sparkles | 暂无 AI 草稿 | 选择项目类型后，AI 将基于任务进展生成周报/会议纪要 | 去创建项目 |
| 批量未选中 | ListChecks | 未选择任务 | 勾选左侧复选框以启用批量分配、修改风险等级等操作 | — |
| 高级搜索无结果 | Search | 未找到匹配任务 | 尝试减少筛选条件或更换关键词 | 清除筛选 |
| 随访记录为空 | Calendar | 暂无随访记录 | 添加随访日期和记录，追踪患者后续状态 | 添加随访 |
| 证据缺失 | Paperclip | 尚未上传证据 | 按要求上传原始报告表、随访记录等材料 | 上传文件 |
| 通知为空 | BellOff | 暂无通知 | 系统会在任务即将到期、逾期或需要复核时发送通知 | — |
| 阻塞任务为空 | CheckCircle2 | 无阻塞任务 | 所有前置任务已完成，项目推进顺畅 | — |

**批量操作空状态集成**

```tsx
{/* ProjectDetailPage.tsx 批量操作栏 */}
{showBatchBar && selectedCount === 0 && (
  <div className="surface p-4 border-amber-200 bg-amber-50/30">
    <EmptyState 
      variant="compact"
      icon={ListChecks}
      title="未选择任务"
      description="勾选任务左侧的复选框以启用批量操作"
    />
  </div>
)}
```

**预期效果**

- 所有空场景均有统一视觉风格和行动引导
- 用户不再面对空白区域感到迷茫
- 减少客服/培训成本

---

### 2.4 操作反馈统一

**当前问题**

代码中存在三种反馈方式混用：
1. **Toast 通知**：`pushToast('success', '...')` / `pushToast('error', '...')` —— 主要用于成功/轻量错误
2. **confirm()**：`confirm('确定要删除吗？')` —— 原生弹窗，视觉风格不统一（`TaskDetailPage.tsx` 第341行）
3. **无反馈**：部分状态切换无提示

**优化目标**

所有操作反馈统一为 Toast（轻量）或自定义 Dialog（重要确认），消灭原生 confirm/alert。

**具体实现建议**

```tsx
// 1. 替换所有 confirm 为自定义 Dialog
const [confirmDialog, setConfirmDialog] = useState<{
  open: boolean;
  title: string;
  description: string;
  onConfirm: () => void;
  variant?: 'danger' | 'warning';
}>>({ open: false, title: '', description: '', onConfirm: () => {} });

// 使用方式
const onDeleteSubmission = (subId: string) => {
  setConfirmDialog({
    open: true,
    title: '删除提交记录',
    description: '此操作不可撤销，相关审计日志仍将保留。',
    variant: 'danger',
    onConfirm: () => {
      deleteSubmission(project.id, subId);
      setConfirmDialog(d => ({ ...d, open: false }));
    }
  });
};
```

**反馈规则表**

| 操作类型 | 反馈方式 | 持续时间 |
|---|---|---|
| 保存/更新成功 | Toast success | 2.5s |
| 创建成功 | Toast success + 自动跳转 | 2s |
| 表单验证失败 | Toast error + 字段高亮 | 4s |
| 删除/退回/重置 | Dialog 确认 + Toast success | — |
| 状态流转 | Toast success（带新状态名） | 2.5s |
| 批量操作 | Toast success（带影响数量） | 3s |
| 网络异常 | Toast error + 重试按钮 | 常驻 |

**状态流转反馈增强**

```tsx
const updateStatus = useStore((s) => s.updateTaskStatus);

const onStatusChange = (next: TaskStatus) => {
  updateStatus(task.id, next);
  pushToast('success', `任务已移至「${TASK_STATUS_LABEL[next]}」`);
};
```

**预期效果**

- 消除所有原生 confirm/alert，视觉统一
- 用户每次操作都获得明确反馈
- 重要操作增加二次确认，防止误触

---

## 三、视觉层次优化（P1）

### 3.1 颜色系统一致性检查

**当前问题**

通过代码扫描发现以下不一致：
1. **琥珀色用法混乱**：`bg-amber-500/10` 和 `bg-amber-500/15` 混用（Badge.tsx 与 DashboardPage.tsx）
2. ** teal/cobalt 语义重叠**：两者都用于"正面/进行中"状态，用户难以建立稳定映射
3. **危险色分级缺失**：只有 `bg-danger-500/10` 一级，无法区分"警告"和"严重"

**优化目标**

建立语义化颜色映射表，每个颜色对应唯一业务语义。

**具体实现建议**

```css
/* tailwind.config.js 扩展语义颜色 */
module.exports = {
  theme: {
    extend: {
      colors: {
        // 状态语义（主色）
        'status-active': '#0d9488',     /* teal-600 - 进行中/正常 */
        'status-review': '#d97706',     /* amber-600 - 待复核/注意 */
        'status-danger': '#dc2626',     /* danger-600 - 逾期/阻塞/退回 */
        'status-done': '#059669',       /* teal-700 - 已完成 */
        
        // 风险语义（辅助色）
        'risk-low': '#14b8a6',          /* teal-500 */
        'risk-medium': '#f59e0b',       /* amber-500 */
        'risk-high': '#ef4444',         /* danger-500 */
        
        // 信息层级
        'info-primary': '#2563eb',      /* cobalt-600 - 主要操作/链接 */
        'info-secondary': '#64748b',    /* slate-500 - 次要信息 */
      }
    }
  }
}
```

**组件颜色统一**

| 元素 | 当前色值 | 统一为 | 语义 |
|---|---|---|---|
| 进行中状态 | `bg-cobalt-50` | `bg-teal-50` | 正常推进 |
| 待复核状态 | `bg-amber-500/10` | `bg-amber-50` | 需要关注 |
| 逾期任务 | `bg-danger-500/10` | `bg-danger-50` | 紧急处理 |
| 低风险 | `bg-teal-50` | `bg-teal-50` | 保持 |
| 中风险 | `bg-amber-500/10` | `bg-amber-50` | 保持 |
| 高风险 | `bg-danger-500/10` | `bg-danger-50` | 保持 |
| AI 相关 | `bg-cobalt-50` | `bg-violet-50` | 区分 AI 特性 |
| 法规相关 | `bg-cobalt-50` | `bg-sky-50` | 独立法规语义 |

**预期效果**

- 用户建立稳定的颜色-语义映射，降低认知成本
- 代码维护性提升，减少"这个场景该用什么色"的决策成本

---

### 3.2 字体层级统一

**当前问题**

1. 页面标题：`font-display text-[26px]`（TopBar.tsx） vs `font-display text-[24px]`（TaskDetailPage.tsx）— 不统一
2. 卡片标题：12.5px-15px 之间任意取值，无系统层级
3. 正文与辅助文字对比度不足，12px 与 11px 差异过小

**优化目标**

建立 5 级字体层级系统，覆盖所有场景。

**具体实现建议**

```css
/* index.css 或 Tailwind 配置 */
.text-display { @apply font-display text-[24px] font-semibold tracking-tight text-ink-900; }
.text-headline { @apply font-display text-[18px] font-semibold text-ink-900; }
.text-title { @apply text-[15px] font-semibold text-ink-900; }
.text-body { @apply text-[13px] text-ink-700 leading-relaxed; }
.text-caption { @apply text-[11px] text-ink-500; }
.text-mono { @apply font-mono text-[11.5px] text-ink-600; }
```

**替换映射**

| 当前用法 | 新层级 | 应用场景 |
|---|---|---|
| `text-[26px]` | `text-display` | PageHeader 标题 |
| `text-[24px]` | `text-display` | TaskDetail 标题 |
| `text-[15px]` | `text-title` | 区块标题 |
| `text-[14.5px]` | `text-title` | 卡片标题 |
| `text-[13.5px]` | `text-body` | 正文/列表项 |
| `text-[12.5px]` | `text-body` | 按钮/标签文字 |
| `text-[11.5px]` | `text-caption` | 辅助说明 |
| `text-[10.5px]` | `text-caption` | 时间戳/元数据 |

**预期效果**

- 全站字体层级统一，视觉节奏一致
- 减少开发时的字号选择成本
- 提升可读性，关键信息更突出

---

### 3.3 重要信息突出方式

**当前问题**

法规截止日、高风险标记等重要信息与普通信息使用相同的 chip 样式，缺乏视觉跳跃感。

**优化目标**

对"需要立即行动"的信息使用脉冲动画、边框强化、背景填充等手法。

**具体实现建议**

```tsx
// 1. 高风险任务脉冲指示器
{task.riskLevel === 'HIGH' && (
  <span className="chip bg-danger-50 text-danger-700 border-danger-300 animate-pulse-border">
    <AlertTriangle className="w-3 h-3" /> 高风险
  </span>
)}

// 2. 法规截止日紧急态
{daysUntilRegDeadline !== undefined && daysUntilRegDeadline <= 3 && (
  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-danger-50 border border-danger-200 shadow-sm">
    <Clock className="w-4 h-4 text-danger-600 animate-pulse" />
    <span className="text-[13px] font-semibold text-danger-700">
      法规截止 · 剩 {daysUntilRegDeadline} 天
    </span>
  </div>
)}

// 3. 阻塞状态强化
{task.blocked && (
  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200">
    <Lock className="w-4 h-4 text-amber-600" />
    <span className="text-[12.5px] text-amber-800">
      阻塞 · 等待 <span className="font-medium">{blockingTaskTitle}</span>
    </span>
    <button 
      onClick={() => navigate(`/tasks/${blockingTaskId}`)}
      className="text-[11px] text-cobalt-600 hover:underline ml-auto"
    >
      查看前置任务 →
    </button>
  </div>
)}
```

**新增动画**

```css
@keyframes pulse-border {
  0%, 100% { border-color: rgba(220, 38, 38, 0.3); }
  50% { border-color: rgba(220, 38, 38, 0.8); }
}
.animate-pulse-border {
  animation: pulse-border 2s ease-in-out infinite;
}
```

**预期效果**

- 高风险/紧急信息在页面中形成视觉锚点
- 用户进入任务页后 1 秒内识别关键风险
- 阻塞状态提供可直接跳转的快捷操作

---

## 四、业务场景优化（P0/P1）

### 4.1 MedDRA 编码校验（P0）

**当前问题**（`src/pages/TaskDetailPage.tsx` 第877-898行）

```tsx
<input
  type="text"
  value={meddraPt}
  onChange={(e) => setMeddraPt(e.target.value)}
  placeholder="例如：10012345"
/>
```

- 纯文本输入，无格式校验
- 无编码提示/联想
- PT 和 LLT 之间无关联校验

**优化目标**

实现 MedDRA 编码的实时格式校验 + 编码联想输入。

**具体实现建议**

```tsx
// 1. 创建 MedDRA 输入组件
function MedDRAInput({
  value,
  onChange,
  label,
  disabled,
}: {
  value: string;
  onChange: (val: string) => void;
  label: string;
  disabled?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  
  const validate = (val: string) => {
    if (!val) return null;
    // MedDRA 编码规则：8 位数字
    if (!/^\d{8}$/.test(val)) {
      return 'MedDRA 编码应为 8 位数字';
    }
    // 可选：校验码范围（示例）
    const num = parseInt(val, 10);
    if (num < 10000000 || num > 99999999) {
      return '编码范围无效';
    }
    return null;
  };
  
  return (
    <div className="field">
      <label className="field-label flex items-center gap-1">
        {label}
        <span className="text-[10px] text-ink-400 font-normal">8位数字</span>
      </label>
      <input
        type="text"
        inputMode="numeric"
        pattern="\d{8}"
        maxLength={8}
        className={cn(
          "field-input font-mono",
          error && "border-danger-400 focus:border-danger-500 focus:ring-danger-200",
          value && !error && "border-teal-400 focus:border-teal-500"
        )}
        value={value}
        onChange={(e) => {
          const val = e.target.value.replace(/\D/g, '').slice(0, 8);
          onChange(val);
          setError(validate(val));
        }}
        placeholder="10012345"
        disabled={disabled}
      />
      {error && (
        <div className="flex items-center gap-1 mt-1 text-[11px] text-danger-600">
          <AlertCircle className="w-3 h-3" /> {error}
        </div>
      )}
      {value && !error && (
        <div className="flex items-center gap-1 mt-1 text-[11px] text-teal-600">
          <CheckCircle2 className="w-3 h-3" /> 格式有效
        </div>
      )}
    </div>
  );
}
```

**PT/LLT 关联校验**

```tsx
// 在保存医学评估时增加关联校验
const onSaveMedicalAssessment = () => {
  if (meddraPt && !/^\d{8}$/.test(meddraPt)) {
    pushToast('error', 'MedDRA PT 编码格式不正确，应为 8 位数字');
    return;
  }
  if (meddraLlt && !/^\d{8}$/.test(meddraLlt)) {
    pushToast('error', 'MedDRA LLT 编码格式不正确，应为 8 位数字');
    return;
  }
  // 如果 PT 和 LLT 都填写，提示校验通过
  if (meddraPt && meddraLlt) {
    pushToast('success', 'MedDRA 编码已校验通过');
  }
  saveMedicalAssessment(task.id, { ... });
};
```

**预期效果**

- 杜绝非法 MedDRA 编码录入
- 输入体验提升（数字键盘、自动截断、实时校验）
- 满足 PV 行业数据质量要求

---

### 4.2 法规日历视图（P1）

**当前问题**

Dashboard 的 RegulatoryDeadlinePanel 仅展示列表视图，PV 经理无法：
1. 按周/月查看所有项目的法规截止日分布
2. 识别同一周的截止日堆积风险
3. 拖拽调整计划截止日以平衡负载

**优化目标**

新增法规日历视图页面，支持周/月切换、截止日密度热力图、项目类型筛选。

**具体实现建议**

```tsx
// src/pages/RegulatoryCalendarPage.tsx
export function RegulatoryCalendarPage() {
  const [viewMode, setViewMode] = useState<'week' | 'month'>('week');
  const [selectedDate, setSelectedDate] = useState(new Date());
  
  const tasks = useStore((s) => s.tasks.filter(t => t.regulatoryDeadline));
  
  // 按日期分组统计
  const deadlineMap = useMemo(() => {
    const map = new Map<string, Task[]>();
    tasks.forEach(t => {
      const date = t.regulatoryDeadline!.split('T')[0];
      if (!map.has(date)) map.set(date, []);
      map.get(date)!.push(t);
    });
    return map;
  }, [tasks]);
  
  return (
    <div>
      <PageHeader 
        title="法规日历" 
        subtitle="按周/月查看所有项目的法规截止日分布"
        actions={
          <div className="flex items-center gap-1 bg-ink-900/[0.04] rounded-lg p-0.5">
            <button 
              onClick={() => setViewMode('week')}
              className={cn("px-3 py-1.5 rounded-md text-[12px]", viewMode==='week'?"bg-white shadow-sm":"text-ink-500")}
            >
              周视图
            </button>
            <button 
              onClick={() => setViewMode('month')}
              className={cn("px-3 py-1.5 rounded-md text-[12px]", viewMode==='month'?"bg-white shadow-sm":"text-ink-500")}
            >
              月视图
            </button>
          </div>
        }
      />
      
      {viewMode === 'week' ? (
        <WeekView 
          selectedDate={selectedDate}
          deadlineMap={deadlineMap}
          onDateClick={setSelectedDate}
        />
      ) : (
        <MonthView 
          selectedDate={selectedDate}
          deadlineMap={deadlineMap}
          onDateClick={setSelectedDate}
        />
      )}
      
      {/* 选中日期任务侧栏 */}
      <DeadlineDetailPanel 
        date={selectedDate}
        tasks={deadlineMap.get(selectedDate.toISOString().split('T')[0]) || []}
      />
    </div>
  );
}

// 周视图组件
function WeekView({ selectedDate, deadlineMap, onDateClick }) {
  const weekStart = startOfWeek(selectedDate);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  
  return (
    <div className="grid grid-cols-7 gap-2">
      {days.map(day => {
        const dateStr = format(day, 'yyyy-MM-dd');
        const dayTasks = deadlineMap.get(dateStr) || [];
        const isOverdue = isBefore(day, new Date()) && dayTasks.length > 0;
        const density = dayTasks.length;
        
        return (
          <button
            key={dateStr}
            onClick={() => onDateClick(day)}
            className={cn(
              "min-h-[100px] rounded-xl border p-2 text-left transition-all",
              isSameDay(day, selectedDate) && "ring-2 ring-cobalt-500 border-cobalt-500",
              isOverdue && "bg-danger-50 border-danger-200",
              !isOverdue && density > 2 && "bg-amber-50 border-amber-200",
              !isOverdue && density <= 2 && "bg-white border-ink-200"
            )}
          >
            <div className="text-[11px] text-ink-500 mb-1">
              {format(day, 'EEE')}
            </div>
            <div className={cn(
              "text-[18px] font-semibold",
              isOverdue ? "text-danger-700" : "text-ink-900"
            )}>
              {format(day, 'd')}
            </div>
            {density > 0 && (
              <div className="mt-1.5 flex items-center gap-1">
                <span className={cn(
                  "chip text-[10px]",
                  isOverdue ? "bg-danger-100 text-danger-700" : 
                  density > 2 ? "bg-amber-100 text-amber-700" : "bg-teal-50 text-teal-700"
                )}>
                  {density} 个截止
                </span>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
```

**路由配置**

```tsx
// App.tsx 增加路由
<Route path="calendar" element={<ProtectedRoute><RegulatoryCalendarPage /></ProtectedRoute>} />
```

**导航入口**

```tsx
// Sidebar.tsx 增加菜单项
{ title: '法规日历', icon: Calendar, path: '/calendar', badge: regulatoryDueSoon.length }
```

**预期效果**

- PV 经理一眼识别"下周有 5 个截止日，需协调资源"
- 月视图发现截止日堆积模式，提前调整计划
- 支持点击日期查看当日所有截止任务

---

### 4.3 SLA 追踪组件（P1）

**当前问题**（`src/pages/VendorsPage.tsx`）

供应商页面仅展示：
- 任务数量
- 逾期数量
- 证据上传比例

缺少：
1. 承诺时限 vs 实际完成的对比
2. 供应商维度的平均响应时间
3. SLA 达标率趋势

**优化目标**

在供应商页面增加 SLA 仪表盘，量化供应商交付质量。

**具体实现建议**

```tsx
// 扩展数据模型（store/useStore.ts）
type VendorSLA = {
  vendorId: string;
  tasksTotal: number;
  tasksOnTime: number;
  tasksLate: number;
  avgResponseHours: number; // 平均响应小时
  evidenceSubmitRate: number; // 证据提交率
  reviewPassRate: number; // 复核通过率
  monthlyTrend: { month: string; onTimeRate: number }[];
};

// SLA 仪表盘组件
function VendorSLADashboard({ vendorId }: { vendorId: string }) {
  const tasks = useStore((s) => s.tasks.filter(t => t.assigneeId === vendorId));
  
  const sla = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter(t => t.status === 'DONE');
    const onTime = done.filter(t => !isOverdue(t.dueAt));
    const late = done.filter(t => isOverdue(t.dueAt));
    const evidenceTotal = tasks.reduce((sum, t) => sum + t.requiredEvidence.length, 0);
    const evidenceDone = tasks.reduce((sum, t) => sum + t.evidenceUploaded.length, 0);
    
    return {
      total,
      completionRate: total > 0 ? done.length / total : 0,
      onTimeRate: done.length > 0 ? onTime.length / done.length : 0,
      evidenceRate: evidenceTotal > 0 ? evidenceDone / evidenceTotal : 0,
      lateCount: late.length,
    };
  }, [tasks]);
  
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
      <SLACard
        label="任务完成率"
        value={`${Math.round(sla.completionRate * 100)}%`}
        sub={`${tasks.filter(t => t.status === 'DONE').length}/${sla.total}`}
        tone={sla.completionRate >= 0.9 ? 'teal' : sla.completionRate >= 0.7 ? 'amber' : 'danger'}
      />
      <SLACard
        label="准时交付率"
        value={`${Math.round(sla.onTimeRate * 100)}%`}
        sub={`${sla.lateCount} 个逾期`}
        tone={sla.onTimeRate >= 0.95 ? 'teal' : sla.onTimeRate >= 0.8 ? 'amber' : 'danger'}
      />
      <SLACard
        label="证据提交率"
        value={`${Math.round(sla.evidenceRate * 100)}%`}
        sub="已上传/需上传"
        tone={sla.evidenceRate >= 0.95 ? 'teal' : sla.evidenceRate >= 0.8 ? 'amber' : 'danger'}
      />
      <SLACard
        label="SLA 综合评分"
        value={calculateSLAScore(sla)}
        sub="A/B/C/D 评级"
        tone={getScoreTone(calculateSLAScore(sla))}
      />
    </div>
  );
}

function SLACard({ label, value, sub, tone }: { label: string; value: string; sub: string; tone: string }) {
  return (
    <div className="surface p-3.5">
      <div className="text-[11px] text-ink-500">{label}</div>
      <div className={cn("text-[22px] font-semibold mt-1", {
        'text-teal-700': tone === 'teal',
        'text-amber-700': tone === 'amber', 
        'text-danger-700': tone === 'danger',
      })}>
        {value}
      </div>
      <div className="text-[11px] text-ink-400 mt-1">{sub}</div>
    </div>
  );
}
```

**供应商任务列表增强**

```tsx
{/* VendorsPage.tsx 任务行增加 SLA 指标 */}
<div className="shrink-0 flex flex-col items-end gap-1.5 min-w-[120px]">
  <div className="flex items-center gap-1">
    <span className="text-[10.5px] text-ink-400">承诺：</span>
    <span className="text-[11px] font-mono">{formatDate(t.dueAt)}</span>
  </div>
  <div className="flex items-center gap-1">
    <span className="text-[10.5px] text-ink-400">实际：</span>
    <span className={cn("text-[11px] font-mono", isOverdue(t.dueAt) ? "text-danger-600" : "text-teal-600")}>
      {t.status === 'DONE' ? formatDate(t.updatedAt) : '—'}
    </span>
  </div>
  <div className="w-full h-1 bg-ink-100 rounded-full mt-1">
    <div 
      className={cn("h-full rounded-full", getEvidenceBarColor(t))}
      style={{ width: `${(t.evidenceUploaded.length / Math.max(t.requiredEvidence.length, 1)) * 100}%` }}
    />
  </div>
</div>
```

**预期效果**

- PV 经理可量化评估供应商表现
- 供应商自身可见 SLA 评分，驱动改进
- 为供应商续签/淘汰提供数据依据

---

### 4.4 证据完整度仪表盘（P1）

**当前问题**

证据完整度仅在任务级别显示（`evidenceHave/evidenceNeed`），项目级别无汇总指标。QA 无法一眼判断"这个项目是否准备好审计"。

**优化目标**

在项目详情页增加"整体证据完整度"仪表盘，支持按任务维度下钻。

**具体实现建议**

```tsx
// ProjectDetailPage.tsx - 概览 Tab
function EvidenceDashboard({ projectId }: { projectId: string }) {
  const tasks = useStore((s) => s.tasks.filter(t => t.projectId === projectId));
  const attachments = useStore((s) => s.attachments);
  
  const stats = useMemo(() => {
    const totalTasks = tasks.length;
    const tasksWithEvidence = tasks.filter(t => {
      const missing = getMissingEvidence(t.requiredEvidence, t.evidenceUploaded, attachments);
      return missing.length === 0;
    });
    
    const totalRequired = tasks.reduce((sum, t) => sum + t.requiredEvidence.length, 0);
    const totalUploaded = tasks.reduce((sum, t) => sum + t.evidenceUploaded.length, 0);
    
    const byTaskType = tasks.map(t => ({
      taskId: t.id,
      title: t.title,
      required: t.requiredEvidence.length,
      uploaded: t.evidenceUploaded.length,
      complete: t.evidenceUploaded.length >= t.requiredEvidence.length,
    }));
    
    return {
      overallRate: totalRequired > 0 ? totalUploaded / totalRequired : 1,
      taskCompleteRate: totalTasks > 0 ? tasksWithEvidence.length / totalTasks : 1,
      byTaskType,
      totalRequired,
      totalUploaded,
    };
  }, [tasks, attachments]);
  
  return (
    <div className="surface p-5">
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-display text-[15px] font-semibold">证据完整度</h3>
        <span className={cn("chip", 
          stats.overallRate >= 1 ? "bg-teal-50 text-teal-700" :
          stats.overallRate >= 0.8 ? "bg-amber-50 text-amber-700" :
          "bg-danger-50 text-danger-700"
        )}>
          {Math.round(stats.overallRate * 100)}% 完整
        </span>
      </div>
      
      {/* 环形进度图（简化版） */}
      <div className="flex items-center gap-6 mb-6">
        <div className="relative w-24 h-24">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
            <path className="text-ink-100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3" />
            <path 
              className={cn(
                stats.overallRate >= 1 ? "text-teal-500" :
                stats.overallRate >= 0.8 ? "text-amber-500" : "text-danger-500"
              )}
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="3"
              strokeDasharray={`${stats.overallRate * 100}, 100`}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[16px] font-bold text-ink-800">{Math.round(stats.overallRate * 100)}%</span>
          </div>
        </div>
        
        <div className="flex-1 space-y-2">
          <div className="flex justify-between text-[12px]">
            <span className="text-ink-500">已上传证据</span>
            <span className="font-mono font-semibold text-ink-800">{stats.totalUploaded}</span>
          </div>
          <div className="flex justify-between text-[12px]">
            <span className="text-ink-500">需上传证据</span>
            <span className="font-mono font-semibold text-ink-800">{stats.totalRequired}</span>
          </div>
          <div className="flex justify-between text-[12px]">
            <span className="text-ink-500">证据齐备任务</span>
            <span className="font-mono font-semibold text-ink-800">
              {Math.round(stats.taskCompleteRate * tasks.length)}/{tasks.length}
            </span>
          </div>
        </div>
      </div>
      
      {/* 按任务下钻 */}
      <div className="space-y-1.5">
        <div className="text-[11px] text-ink-500 uppercase tracking-wider mb-2">各任务证据状态</div>
        {stats.byTaskType.map(task => (
          <button
            key={task.taskId}
            onClick={() => navigate(`/tasks/${task.taskId}`)}
            className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-ink-900/[0.03] text-left"
          >
            <div className={cn("w-2 h-2 rounded-full", task.complete ? "bg-teal-500" : "bg-danger-500")} />
            <span className="flex-1 text-[12.5px] text-ink-800 truncate">{task.title}</span>
            <span className="text-[11px] font-mono text-ink-500">
              {task.uploaded}/{task.required}
            </span>
            <div className="w-16 h-1.5 bg-ink-100 rounded-full overflow-hidden">
              <div 
                className={cn("h-full rounded-full", task.complete ? "bg-teal-500" : "bg-amber-500")}
                style={{ width: `${Math.min((task.uploaded / Math.max(task.required, 1)) * 100, 100)}%` }}
              />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
```

**预期效果**

- QA 和 PM 可快速判断项目审计准备度
- 证据缺失任务一键下钻，减少查找时间
- 项目级别完整度指标为合规报告提供数据

---

## 五、Demo 故事线优化（P0）

### 5.1 当前问题

Demo 演示时用户不知道从何开始，页面间跳转缺乏逻辑串联，观众难以在 5 分钟内理解产品价值。

### 5.2 优化目标
n
设计一条"从登录到完成 ICSR 项目"的 5 分钟演示路径，每个页面都有明确的故事节点和台词建议。

### 5.3 完整演示路径

```
【第1幕：角色代入】30秒
登录页 → 选择 PM 角色 → 进入驾驶舱

【第2幕：发现风险】1分钟  
驾驶舱 → 点击"今日最该处理" → 查看高风险任务

【第3幕：深入调查】1.5分钟
任务详情 → 医学评估 → MedDRA 编码 → 随访记录

【第4幕：协作处理】1分钟
评论协作 → 上传证据 → 提交复核

【第5幕：质量把关】1分钟
切换 QA 角色 → 复核任务 → 通过/退回

【第6幕：归档导出】30秒
项目审计页 → 导出审计包
```

### 5.4 各节点详细设计

#### 节点 1：驾驶舱 — "今天最该处理什么"

**当前状态**：DashboardPage.tsx 已有"今日最该处理"板块

**优化建议**：
1. 增加"演示模式"引导浮层（首次访问时显示）
2. 高风险任务卡片增加"演示高亮"脉冲边框

```tsx
// 演示引导组件
function DemoGuide({ step, onNext, onSkip }: DemoGuideProps) {
  const steps = [
    {
      target: '.today-critical-section',
      title: '今日最该处理',
      content: 'AI 自动排序的紧急任务清单，优先展示逾期、临期、待复核事项。',
    },
    {
      target: '.risk-panel',
      title: '风险仪表盘',
      content: '逾期、证据缺失、高风险任务一目了然。',
    },
  ];
  
  return (
    <div className="fixed inset-0 bg-ink-900/30 z-50 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-xl max-w-sm p-5">
        <div className="text-[15px] font-semibold mb-2">{steps[step].title}</div>
        <div className="text-[13px] text-ink-600 leading-relaxed">{steps[step].content}</div>
        <div className="flex items-center justify-between mt-4">
          <button onClick={onSkip} className="text-[12px] text-ink-500">跳过引导</button>
          <button onClick={onNext} className="btn btn-primary text-[12px]">
            {step < steps.length - 1 ? '下一步' : '开始体验'}
          </button>
        </div>
      </div>
    </div>
  );
}
```

**台词建议**：
> "这是 PV 项目经理每天打开的第一个页面。系统已经帮林经理排好了优先级——最上面这 3 条，一条逾期 2 天，一条今天截止，还有一条 Safety Physician 已经复核退回了。"

---

#### 节点 2：任务详情 — "一个 ICSR 病例的全生命周期"

**当前状态**：TaskDetailPage.tsx 标签页已覆盖评论、随访、医学、监管、证据

**优化建议**：
1. 为 Demo 预置一个"故事性任务"（含完整随访记录、医学评估、提交记录）
2. 标签切换时增加平滑过渡动画

**台词建议**：
> "我们点开这条『泰诺林肝损伤信号』任务。先看医学评估——已经判定为严重不良反应，MedDRA PT 编码 10012345 已校验通过。再看随访，这是第 2 轮随访，已经联系了首诊医生获取了 ALT 趋势图。"

---

#### 节点 3：角色切换 — "不同角色看到什么"

**当前状态**：TopBar.tsx 已有角色切换下拉

**优化建议**：
1. 角色切换后增加页面刷新动画
2. 不同角色的差异点用 Tooltip 高亮

**台词建议**：
> "现在我们从 PM 切换到 QA 角色。注意到页面有什么变化吗？QA 多了『审计中心』入口，任务操作按钮变成了『复核通过』和『退回补充』——权限差异直接体现在界面上。"

---

#### 节点 4：AI 工作台 — "AI 辅助但不替代"

**当前状态**：AIPage.tsx 已有周报/会议纪要生成

**优化建议**：
1. 增加"一键生成演示草稿"按钮
2. 生成结果页顶部增加免责声明高亮条

**台词建议**：
> "最后看一下 AI 工作台。基于这个项目的所有任务进展、医学评估和提交记录，AI 已经生成了周报草稿。注意顶部的黄色提示——AI 输出仅为草稿，不替代医学判断，必须人工确认后才能使用。"

---

#### 节点 5：审计导出 — "一键合规"

**当前状态**：AuditPage.tsx 已有审计日志

**优化建议**：
1. 增加"导出审计包"按钮
2. 导出进度动画

**台词建议**：
> "项目完成后，QA 可以一键导出审计包——包含所有操作记录、审批意见、版本记录、提交回执。这是我们为 GMP 检查准备的完整证据链。"

---

### 5.5 Demo 数据准备清单

| 数据项 | 内容 | 目的 |
|---|---|---|
| 用户 | 林婉清(PM)、Dr. Chen(PHYSICIAN)、王磊(QA)、CRO-康泰(VENDOR) | 展示多角色协作 |
| 项目 | 泰诺林® 肝损伤信号评估（ICSR） | 提供故事主线 |
| 任务 | 原始报告录入（逾期2天）、医学评估（待复核）、随访-2（进行中） | 展示风险分层 |
| 评论 | @Dr. Chen 的医学意见、QA 的退回说明 | 展示协作流程 |
| 附件 | 原始报告表.pdf、随访记录.docx、ALT趋势图.png | 展示证据管理 |
| MedDRA | PT: 10012345, LLT: 10012346 | 展示编码校验 |
| 提交记录 | NMPA/E2B 提交，回执号 2026-XXXX | 展示监管闭环 |
| AI 草稿 | 周报草稿（含风险摘要） | 展示 AI 能力 |

---

## 六、优先级总览与实施建议

### 6.1 优先级矩阵

| 优化项 | 优先级 | 影响范围 | 预估工时 | 依赖 |
|---|---|---|---|---|
| 任务详情页标签重组 | P0 | 1 个页面 | 4h | 无 |
| 操作反馈统一（替换 confirm） | P0 | 3 个页面 | 3h | 无 |
| MedDRA 编码校验 | P0 | 1 个组件 | 2h | 无 |
| 看板响应式重构 | P0 | 1 个组件 | 3h | 无 |
| Demo 数据与引导 | P0 | 全局 | 4h | 无 |
| 通知面板增强 | P1 | 1 个组件 | 3h | 无 |
| 空状态组件体系 | P1 | 6+ 个场景 | 4h | 无 |
| 颜色系统统一 | P1 | 全局样式 | 3h | 无 |
| 字体层级统一 | P1 | 全局样式 | 2h | 无 |
| 法规日历视图 | P1 | 新增页面 | 6h | 日期库 |
| SLA 追踪组件 | P1 | 1 个页面 | 4h | 数据扩展 |
| 证据完整度仪表盘 | P1 | 1 个页面 | 4h | 无 |
| 重要信息突出方式 | P2 | 2 个页面 | 2h | 颜色系统 |

### 6.2 实施顺序建议

**第一阶段（Demo 前 3 天）**：
1. Demo 数据准备 + 引导流程
2. 任务详情页标签重组
3. MedDRA 编码校验
4. 操作反馈统一

**第二阶段（Demo 前 2 天）**：
5. 看板响应式重构
6. 空状态组件体系
7. 通知面板增强

**第三阶段（Demo 前 1 天）**：
8. 颜色/字体统一
9. 视觉微调与动画优化
10. 端到端 Demo 彩排

**赛后迭代**：
11. 法规日历视图
12. SLA 追踪组件
13. 证据完整度仪表盘

---

## 七、附录：关键代码文件清单

| 文件路径 | 当前问题 | 优化内容 |
|---|---|---|
| `src/pages/TaskDetailPage.tsx` | 标签过载、MedDRA无校验 | 标签重组、MedDRAInput组件、confirm替换 |
| `src/components/KanbanBoard.tsx` | 响应式缺陷 | 移动端横向滚动、列宽优化 |
| `src/components/TopBar.tsx` | 通知面板简陋 | 紧急分组、分类筛选、跳转入口 |
| `src/components/Empty.tsx` | 未使用 | 重构为EmptyState体系 |
| `src/pages/VendorsPage.tsx` | 无SLA量化 | SLA仪表盘、交付率组件 |
| `src/pages/DashboardPage.tsx` | 无法规日历入口 | 增加导航入口 |
| `src/index.css` | 颜色/字体不统一 | 新增语义化工具类 |
| `src/types/index.ts` | 无SLA类型 | 扩展VendorSLA类型 |
| `src/store/useStore.ts` | 无SLA计算 | 增加证据完整度selector |

---

*文档结束。本方案基于对 PV智枢 现有代码的逐文件分析，所有建议均附带具体实现代码，可直接进入开发阶段。*
