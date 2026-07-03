import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  AlertTriangle,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  addDays,
  addWeeks,
  subWeeks,
  addMonths,
  subMonths,
  eachDayOfInterval,
  format,
  isSameDay,
  isBefore,
  startOfDay,
  getDay,
} from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { useStore, selectVisibleTasks } from '@/store/useStore';
import { PageHeader } from '@/components/TopBar';
import { cn, formatDate } from '@/lib/utils';
import {
  PROJECT_TYPE_LABEL,
  TASK_STATUS_LABEL,
  TASK_STATUS_TONE,
  PRIORITY_LABEL,
  PRIORITY_TONE,
  type ProjectType,
  type Task,
} from '@/types';

type ViewMode = 'week' | 'month';

const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

const PROJECT_TYPE_FILTERS: { key: ProjectType | 'ALL'; label: string }[] = [
  { key: 'ALL', label: '全部类型' },
  { key: 'ICSR', label: PROJECT_TYPE_LABEL.ICSR },
  { key: 'INQUIRY', label: PROJECT_TYPE_LABEL.INQUIRY },
  { key: 'CAPA', label: PROJECT_TYPE_LABEL.CAPA },
  { key: 'PSUR', label: PROJECT_TYPE_LABEL.PSUR },
];

const PROJECT_TYPE_TONE: Record<ProjectType, string> = {
  ICSR: 'bg-cobalt-50 text-cobalt-700 border-cobalt-200',
  INQUIRY: 'bg-amber-500/10 text-amber-700 border-amber-500/30',
  CAPA: 'bg-teal-50 text-teal-700 border-teal-200',
  PSUR: 'bg-ink-100 text-ink-700 border-ink-200',
};

export function RegulatoryCalendarPage() {
  const me = useStore((s) => s.currentUser);
  const allTasks = useStore((s) => s.tasks);
  const allProjects = useStore((s) => s.projects);
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [filterType, setFilterType] = useState<ProjectType | 'ALL'>('ALL');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date());

  if (!me) return null;

  // 获取当前用户可见的任务
  const visibleTasks = useMemo(
    () => selectVisibleTasks({ ...useStore.getState(), currentUser: me }, me),
    [me, allTasks, allProjects],
  );

  // 按 regulatoryDeadline 分组的任务
  const tasksWithDeadline = useMemo(() => {
    return visibleTasks.filter((t) => t.regulatoryDeadline);
  }, [visibleTasks]);

  // 按项目类型筛选
  const filteredTasks = useMemo(() => {
    if (filterType === 'ALL') return tasksWithDeadline;
    const projectIds = new Set(
      allProjects.filter((p) => p.type === filterType).map((p) => p.id),
    );
    return tasksWithDeadline.filter((t) => projectIds.has(t.projectId));
  }, [tasksWithDeadline, filterType, allProjects]);

  // 构建 deadline -> tasks 映射
  const deadlineMap = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of filteredTasks) {
      if (t.regulatoryDeadline) {
        const dateKey = t.regulatoryDeadline.slice(0, 10);
        const list = map.get(dateKey) ?? [];
        list.push(t);
        map.set(dateKey, list);
      }
    }
    return map;
  }, [filteredTasks]);

  // 获取当前视图的日期范围
  const viewDates = useMemo(() => {
    if (viewMode === 'week') {
      const start = startOfWeek(currentDate, { weekStartsOn: 1 });
      const end = endOfWeek(currentDate, { weekStartsOn: 1 });
      return eachDayOfInterval({ start, end });
    }
    // 月视图：从月第一天的周一开始到月最后一天的周日结束
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const start = startOfWeek(monthStart, { weekStartsOn: 1 });
    const end = endOfWeek(monthEnd, { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [currentDate, viewMode]);

  const today = startOfDay(new Date());

  // 日期格的样式判定
  function getDayCellClass(date: Date): string {
    const dateStr = format(date, 'yyyy-MM-dd');
    const tasks = deadlineMap.get(dateStr);
    const count = tasks?.length ?? 0;

    // 当月/当前周的判断
    const isCurrentMonth = date.getMonth() === currentDate.getMonth();
    const isOtherMonth = viewMode === 'month' && !isCurrentMonth;

    // 逾期判定：该日期已过，且有未完成的截止任务
    const isOverdue =
      isBefore(date, today) &&
      count > 0 &&
      tasks!.some((t) => t.status !== 'DONE');

    if (isOtherMonth) {
      if (isOverdue) return 'bg-danger-50/50 border-danger-200/50 opacity-50';
      return 'bg-ink-50/50 border-ink-900/5 opacity-50';
    }

    if (isOverdue) return 'bg-danger-50 border-danger-200';
    if (count > 2) return 'bg-amber-50 border-amber-200';
    return 'bg-white border-ink-900/5';
  }

  // 导航：上/下一个周期
  function handlePrev() {
    if (viewMode === 'week') {
      setCurrentDate((d) => subWeeks(d, 1));
    } else {
      setCurrentDate((d) => subMonths(d, 1));
    }
  }

  function handleNext() {
    if (viewMode === 'week') {
      setCurrentDate((d) => addWeeks(d, 1));
    } else {
      setCurrentDate((d) => addMonths(d, 1));
    }
  }

  function handleToday() {
    setCurrentDate(new Date());
  }

  // 视图标题
  const viewTitle = useMemo(() => {
    if (viewMode === 'week') {
      const start = startOfWeek(currentDate, { weekStartsOn: 1 });
      const end = endOfWeek(currentDate, { weekStartsOn: 1 });
      return `${format(start, 'M月d日', { locale: zhCN })} — ${format(end, 'M月d日', { locale: zhCN })}`;
    }
    return format(currentDate, 'yyyy年M月', { locale: zhCN });
  }, [currentDate, viewMode]);

  // 选中日期的任务列表
  const selectedDateTasks = useMemo(() => {
    if (!selectedDate) return [];
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    return deadlineMap.get(dateStr) ?? [];
  }, [selectedDate, deadlineMap]);

  return (
    <div className="p-6 max-w-[1200px] mx-auto">
      <PageHeader
        title="法规日历"
        subtitle="按周/月查看所有项目的法规截止日分布"
        actions={
          <div className="flex items-center gap-3">
            {/* 周/月视图切换 */}
            <div className="bg-ink-900/[0.04] rounded-lg p-0.5 flex">
              <button
                onClick={() => setViewMode('week')}
                className={cn(
                  'px-3 py-1.5 rounded-md text-[12px] font-medium transition-[background-color,color,box-shadow]',
                  viewMode === 'week'
                    ? 'bg-white shadow-sm text-ink-900'
                    : 'text-ink-500 hover:text-ink-700',
                )}
              >
                周
              </button>
              <button
                onClick={() => setViewMode('month')}
                className={cn(
                  'px-3 py-1.5 rounded-md text-[12px] font-medium transition-[background-color,color,box-shadow]',
                  viewMode === 'month'
                    ? 'bg-white shadow-sm text-ink-900'
                    : 'text-ink-500 hover:text-ink-700',
                )}
              >
                月
              </button>
            </div>

            {/* 项目类型筛选 */}
            <div className="flex items-center gap-1">
              {PROJECT_TYPE_FILTERS.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFilterType(f.key)}
                  className={cn(
                    'px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-[background-color,color,border-color]',
                    filterType === f.key
                      ? 'bg-ink-900 text-white border-ink-900'
                      : 'bg-white text-ink-600 border-ink-900/10 hover:bg-ink-900/[0.04]',
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        }
      />

      {/* 导航栏 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrev}
            className="w-8 h-8 rounded-lg border border-ink-900/10 flex items-center justify-center hover:bg-ink-900/[0.04] transition-colors"
          >
            <ChevronLeft className="w-4 h-4 text-ink-600" />
          </button>
          <button
            onClick={handleToday}
            className="px-3 py-1.5 rounded-lg border border-ink-900/10 text-[12px] font-medium text-ink-600 hover:bg-ink-900/[0.04] transition-colors"
          >
            今天
          </button>
          <button
            onClick={handleNext}
            className="w-8 h-8 rounded-lg border border-ink-900/10 flex items-center justify-center hover:bg-ink-900/[0.04] transition-colors"
          >
            <ChevronRight className="w-4 h-4 text-ink-600" />
          </button>
          <span className="ml-2 text-[15px] font-semibold text-ink-800">
            {viewTitle}
          </span>
        </div>

        {/* 图例 */}
        <div className="flex items-center gap-4 text-[11px] text-ink-500">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-danger-50 border border-danger-200" />
            <span>逾期</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-amber-50 border border-amber-200" />
            <span>高密度 (&gt;2)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-white border border-ink-900/10" />
            <span>正常</span>
          </div>
        </div>
      </div>

      {/* 日历网格 */}
      <div
        className={cn(
          'surface rounded-xl overflow-hidden border border-ink-900/5',
          viewMode === 'month' && 'overflow-x-auto',
        )}
      >
        {/* 星期标题行 */}
        <div className="grid grid-cols-7 border-b border-ink-900/5">
          {WEEKDAY_LABELS.map((label) => (
            <div
              key={label}
              className="py-2 text-center text-[11px] text-ink-500 font-medium"
            >
              {label}
            </div>
          ))}
        </div>

        {/* 日期网格 */}
        <div className="grid grid-cols-7">
          {viewDates.map((date) => {
            const dateStr = format(date, 'yyyy-MM-dd');
            const tasks = deadlineMap.get(dateStr);
            const count = tasks?.length ?? 0;
            const isSelected = selectedDate && isSameDay(date, selectedDate);
            const isTodayDate = isSameDay(date, today);
            const hasOverdue =
              isBefore(date, today) && count > 0 && tasks!.some((t) => t.status !== 'DONE');

            return (
              <button
                key={dateStr}
                onClick={() => setSelectedDate(isSelected ? null : date)}
                className={cn(
                  'min-h-[100px] p-2 border-b border-r border-ink-900/5 text-left transition-[background-color,box-shadow,border-color] hover:shadow-sm focus:outline-none',
                  getDayCellClass(date),
                  isSelected && 'ring-2 ring-cobalt-500 ring-inset',
                  // 月视图适配移动端
                  viewMode === 'month' && 'min-w-[140px]',
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      'text-[18px] font-semibold leading-none',
                      isTodayDate
                        ? 'w-7 h-7 rounded-full bg-cobalt-600 text-white flex items-center justify-center text-[13px]'
                        : 'text-ink-800',
                    )}
                  >
                    {format(date, 'd')}
                  </span>
                  {count > 0 && (
                    <span
                      className={cn(
                        'chip text-[10px] border min-w-[20px] text-center',
                        hasOverdue
                          ? 'bg-danger-500 text-white border-danger-500'
                          : count > 2
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-cobalt-50 text-cobalt-700 border-cobalt-200',
                      )}
                    >
                      {count}
                    </span>
                  )}
                </div>

                {/* 任务缩略列表 */}
                {tasks && tasks.length > 0 && (
                  <div className="mt-1.5 space-y-0.5 overflow-hidden">
                    {tasks.slice(0, 3).map((t) => {
                      const project = allProjects.find((p) => p.id === t.projectId);
                      const taskDone = t.status === 'DONE';
                      return (
                        <div
                          key={t.id}
                          className={cn(
                            'truncate text-[10px] px-1 py-0.5 rounded',
                            taskDone
                              ? 'text-ink-400 line-through'
                              : hasOverdue
                                ? 'text-danger-700'
                                : 'text-ink-600',
                          )}
                          title={t.title}
                        >
                          {project?.code ?? ''}
                          {t.caseId ? ` ${t.caseId}` : ''}
                        </div>
                      );
                    })}
                    {tasks.length > 3 && (
                      <div className="text-[10px] text-ink-400 pl-1">
                        +{tasks.length - 3} 更多
                      </div>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 选中日期的任务列表面板 */}
      {selectedDate && (
        <div className="mt-6 surface rounded-xl border border-ink-900/5 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-cobalt-600" />
              <h3 className="text-[15px] font-semibold text-ink-900">
                {format(selectedDate, 'yyyy年M月d日 EEEE', { locale: zhCN })}
              </h3>
              <span className="chip text-[11px] bg-ink-100 text-ink-600 border-ink-200">
                {selectedDateTasks.length} 个截止任务
              </span>
            </div>
            <button
              onClick={() => setSelectedDate(null)}
              className="text-[12px] text-ink-500 hover:text-ink-700 transition-colors"
            >
              关闭
            </button>
          </div>

          {selectedDateTasks.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="法规时限日历"
              description="选择左侧日历中的日期，查看当天的法规截止任务。系统会根据 ICSR 的 Day 0 日期自动计算 NMPA / EMA / FDA 的法定提交截止日。"
              tone="muted"
              size="compact"
            />
          ) : (
            <div className="space-y-2">
              {selectedDateTasks.map((task) => {
                const project = allProjects.find((p) => p.id === task.projectId);
                const isOverdueTask =
                  task.status !== 'DONE' &&
                  isBefore(selectedDate, today);

                return (
                  <div
                    key={task.id}
                    className={cn(
                      'flex items-center gap-3 p-3 rounded-lg border transition-colors hover:bg-ink-900/[0.02]',
                      isOverdueTask
                        ? 'bg-danger-50/50 border-danger-200/50'
                        : 'bg-white border-ink-900/5',
                    )}
                  >
                    {/* 任务状态指示器 */}
                    <div
                      className={cn(
                        'w-2 h-2 rounded-full shrink-0',
                        task.status === 'DONE'
                          ? 'bg-teal-500'
                          : isOverdueTask
                            ? 'bg-danger-500'
                            : 'bg-amber-500',
                      )}
                    />

                    {/* 任务信息 */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/tasks/${task.id}`);
                          }}
                          className="text-[13px] font-medium text-ink-800 hover:text-cobalt-600 transition-colors truncate"
                        >
                          {task.title}
                        </button>
                        {task.caseId && (
                          <span className="text-[11px] font-mono text-ink-400 shrink-0">
                            {task.caseId}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        {project && (
                          <span
                            className={cn(
                              'chip text-[10px] border',
                              PROJECT_TYPE_TONE[project.type],
                            )}
                          >
                            {project.code}
                          </span>
                        )}
                        <span
                          className={cn(
                            'chip text-[10px] border',
                            TASK_STATUS_TONE[task.status],
                          )}
                        >
                          {TASK_STATUS_LABEL[task.status]}
                        </span>
                        <span
                          className={cn(
                            'chip text-[10px] border',
                            PRIORITY_TONE[task.priority],
                          )}
                        >
                          {PRIORITY_LABEL[task.priority]}
                        </span>
                        {isOverdueTask && (
                          <span className="flex items-center gap-0.5 text-[10px] text-danger-600 font-medium">
                            <AlertTriangle className="w-3 h-3" />
                            逾期
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 截止日时间 */}
                    <div className="text-right shrink-0">
                      <div className="text-[12px] font-mono text-ink-600">
                        {formatDate(task.regulatoryDeadline)}
                      </div>
                      {task.regulatoryDeadline && (
                        <div className="flex items-center gap-1 mt-0.5 justify-end">
                          <Clock className="w-3 h-3 text-ink-400" />
                          <span className="text-[10px] text-ink-400">
                            {task.dueAt !== task.regulatoryDeadline
                              ? `任务截止: ${formatDate(task.dueAt)}`
                              : '任务截止日 = 法规截止日'}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* 跳转按钮 */}
                    <button
                      onClick={() => navigate(`/tasks/${task.id}`)}
                      className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center hover:bg-ink-900/[0.04] transition-colors"
                      title="查看任务详情"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-ink-400" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 统计概览 */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          label="总截止任务"
          value={filteredTasks.length}
          tone="bg-cobalt-50 text-cobalt-700 border-cobalt-200"
        />
        <StatCard
          label="逾期未完成"
          value={filteredTasks.filter(
            (t) =>
              t.status !== 'DONE' &&
              t.regulatoryDeadline &&
              isBefore(new Date(t.regulatoryDeadline), today),
          ).length}
          tone="bg-danger-50 text-danger-700 border-danger-200"
        />
        <StatCard
          label="本周截止"
          value={() => {
            const weekStart = startOfWeek(today, { weekStartsOn: 1 });
            const weekEnd = endOfWeek(today, { weekStartsOn: 1 });
            return filteredTasks.filter((t) => {
              if (!t.regulatoryDeadline) return false;
              const d = new Date(t.regulatoryDeadline);
              return d >= weekStart && d <= weekEnd;
            }).length;
          }}
          tone="bg-amber-50 text-amber-700 border-amber-200"
        />
        <StatCard
          label="已完成"
          value={filteredTasks.filter((t) => t.status === 'DONE').length}
          tone="bg-teal-50 text-teal-700 border-teal-200"
        />
      </div>
    </div>
  );
}

/** 统计卡片 */
function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | (() => number);
  tone: string;
}) {
  const computedValue = typeof value === 'function' ? value() : value;
  return (
    <div className={cn('surface rounded-lg border p-3', tone)}>
      <div className="text-[11px] font-medium opacity-70">{label}</div>
      <div className="text-[22px] font-semibold mt-0.5">{computedValue}</div>
    </div>
  );
}
