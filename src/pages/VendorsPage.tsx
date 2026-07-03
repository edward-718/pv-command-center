import { useNavigate } from 'react-router-dom';
import { useStore, roleCan } from '@/store/useStore';
import { PageHeader } from '@/components/TopBar';
import { Avatar, RoleChip } from '@/components/Avatar';
import { Chip, PriorityTag, StatusBadge } from '@/components/Badge';
import { cn, daysFromNow, dueUrgency, formatDate, relativeFromNow } from '@/lib/utils';
import { ArrowRight, Building2, CheckCircle2, Clock, FileCheck, MessageSquare, Shield, Upload, Truck } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import type { Task } from '@/types';

/* ------------------------------------------------------------------ */
/*  SLA 计算逻辑                                                       */
/* ------------------------------------------------------------------ */

type VendorSLA = {
  completionRate: number; // 0-1
  onTimeRate: number;
  evidenceRate: number;
  overallScore: number;
};

function calculateVendorSLA(tasks: Task[]): VendorSLA {
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === 'DONE');
  const onTime = done.filter((t) => {
    const deadline = new Date(t.dueAt);
    const completed = new Date(t.updatedAt);
    return completed <= deadline;
  });

  const totalRequired = tasks.reduce((sum, t) => sum + t.requiredEvidence.length, 0);
  const totalSubmitted = tasks.reduce((sum, t) => {
    return sum + t.evidenceUploaded.filter((e) => t.requiredEvidence.includes(e)).length;
  }, 0);

  const completionRate = total > 0 ? done.length / total : 1;
  const onTimeRate = done.length > 0 ? onTime.length / done.length : 1;
  const evidenceRate = totalRequired > 0 ? totalSubmitted / totalRequired : 1;
  const overallScore = completionRate * 0.3 + onTimeRate * 0.4 + evidenceRate * 0.3;

  return { completionRate, onTimeRate, evidenceRate, overallScore };
}

function slaGrade(score: number): { letter: string; color: 'teal' | 'amber' | 'danger' } {
  if (score >= 0.9) return { letter: 'A', color: 'teal' };
  if (score >= 0.75) return { letter: 'B', color: 'amber' };
  if (score >= 0.6) return { letter: 'C', color: 'amber' };
  return { letter: 'D', color: 'danger' };
}

function slaColor(pct: number): 'teal' | 'amber' | 'danger' {
  if (pct >= 0.9) return 'teal';
  if (pct >= 0.7) return 'amber';
  return 'danger';
}

const COLOR_MAP = {
  teal: {
    value: 'text-teal-600',
    ring: 'bg-teal-50',
    bar: 'bg-teal-500',
    badge: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  amber: {
    value: 'text-amber-600',
    ring: 'bg-amber-50',
    bar: 'bg-amber-500',
    badge: 'bg-amber-500/10 text-amber-700 border-amber-500/30',
  },
  danger: {
    value: 'text-danger-600',
    ring: 'bg-danger-50',
    bar: 'bg-danger-500',
    badge: 'bg-danger-500/10 text-danger-600 border-danger-500/30',
  },
} as const;

function pctFmt(v: number): string {
  return `${Math.round(v * 100)}%`;
}

/* ------------------------------------------------------------------ */
/*  SLACard 组件                                                       */
/* ------------------------------------------------------------------ */

function SLACard({
  label,
  value,
  sub,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  sub?: string;
  tone: 'teal' | 'amber' | 'danger';
  icon: React.ComponentType<{ className?: string }>;
}) {
  const c = COLOR_MAP[tone];
  return (
    <div className="surface p-3.5 rounded-xl flex items-start gap-3">
      <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', c.ring)}>
        <Icon className={cn('w-4 h-4', c.value)} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] text-ink-500 leading-tight">{label}</div>
        <div className={cn('text-[22px] font-semibold font-mono leading-tight mt-0.5', c.value)}>
          {value}
        </div>
        {sub && (
          <div className={cn('text-[10.5px] mt-1 leading-tight', c.badge, 'inline-block px-1.5 py-0.5 rounded')}>
            {sub}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  证据进度条                                                         */
/* ------------------------------------------------------------------ */

function EvidenceBar({ task }: { task: Task }) {
  const total = task.requiredEvidence.length;
  if (total === 0) return null;
  const submitted = task.evidenceUploaded.filter((e) => task.requiredEvidence.includes(e)).length;
  const ratio = submitted / total;
  const tone = slaColor(ratio);
  return (
    <div className="mt-1.5 flex items-center gap-2">
      <div className="h-1.5 bg-ink-100 rounded-full flex-1 overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-[width]', COLOR_MAP[tone].bar)}
          style={{ width: `${Math.round(ratio * 100)}%` }}
        />
      </div>
      <span className="text-[10px] font-mono text-ink-400 shrink-0">
        {submitted}/{total}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  主页面                                                             */
/* ------------------------------------------------------------------ */

export function VendorsPage() {
  const me = useStore((s) => s.currentUser)!;
  const allTasks = useStore((s) => s.tasks);
  const allProjects = useStore((s) => s.projects);
  const users = useStore((s) => s.users);
  const navigate = useNavigate();

  // 供应商只能看到分配给自己的任务；PM 可以看到所有供应商空间
  const isVendor = me.role === 'VENDOR';
  const tasks = isVendor
    ? allTasks.filter((t) => t.assigneeId === me.id || t.reviewerId === me.id)
    : allTasks.filter((t) => {
        const assignee = users.find((u) => u.id === t.assigneeId);
        return assignee?.role === 'VENDOR';
      });

  const projects = isVendor
    ? allProjects.filter((p) => p.memberIds.includes(me.id) || tasks.some((t) => t.projectId === p.id))
    : allProjects.filter((p) =>
        p.memberIds.some((mid) => users.find((u) => u.id === mid)?.role === 'VENDOR'),
      );

  // SLA 计算
  const sla = calculateVendorSLA(tasks);
  const grade = slaGrade(sla.overallScore);

  return (
    <>
      <PageHeader
        title="供应商协作空间"
        subtitle={
          isVendor
            ? '您只看到被分派的任务、缺失项和反馈。任务清单、附件、提交回执等操作受限于授权范围。'
            : '按供应商查看分派任务、SLA 与交付状态。仅 PM / QA 可查看完整审计日志。'
        }
        actions={
          <Chip tone="amber" className="text-[11px]">
            受限视图
          </Chip>
        }
      />

      {/* SLA 仪表盘 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <SLACard
          label="任务完成率"
          value={pctFmt(sla.completionRate)}
          sub={`${tasks.filter((t) => t.status === 'DONE').length}/${tasks.length} 已完成`}
          tone={slaColor(sla.completionRate)}
          icon={CheckCircle2}
        />
        <SLACard
          label="准时交付率"
          value={pctFmt(sla.onTimeRate)}
          sub="截止日前完成"
          tone={slaColor(sla.onTimeRate)}
          icon={Clock}
        />
        <SLACard
          label="证据提交率"
          value={pctFmt(sla.evidenceRate)}
          sub="已上传 / 需上传"
          tone={slaColor(sla.evidenceRate)}
          icon={FileCheck}
        />
        <SLACard
          label="SLA 综合评分"
          value={`${grade.letter}`}
          sub={`加权 ${(sla.overallScore * 100).toFixed(0)}%`}
          tone={grade.color}
          icon={Shield}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5">
        <aside className="surface p-4">
          <h3 className="font-display text-[13.5px] font-semibold mb-3 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-cobalt-600" /> 供应商档案
          </h3>
          <div className="space-y-2.5">
            {users
              .filter((u) => u.role === 'VENDOR')
              .map((u) => {
                const myTasks = allTasks.filter((t) => t.assigneeId === u.id || t.reviewerId === u.id);
                const overdue = myTasks.filter((t) => t.status !== 'DONE' && daysFromNow(t.dueAt) < 0).length;
                return (
                  <div key={u.id} className="rounded-lg border border-ink-900/5 p-3 flex items-center gap-2.5">
                    <Avatar userId={u.id} size={36} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[12.5px] font-semibold text-ink-900">{u.name}</div>
                      <div className="text-[10.5px] text-ink-500">{u.org}</div>
                      <div className="mt-1.5 flex items-center gap-1">
                        <Chip tone={overdue > 0 ? 'danger' : 'teal'} className="text-[10px]">
                          {myTasks.length} 任务 · {overdue} 逾期
                        </Chip>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>

          {!isVendor && roleCan(me.role, 'create_project') && (
            <div className="mt-4 pt-4 border-t border-ink-900/5">
              <button className="btn btn-ghost w-full text-[12px]">+ 邀请新供应商</button>
            </div>
          )}
        </aside>

        <section className="surface p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-[14.5px] font-semibold">
              供应商分派任务 · {tasks.length} 个
            </h3>
            <div className="text-[11.5px] text-ink-500">涉及项目 {projects.length} 个</div>
          </div>

          {tasks.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="供应商任务管理"
              description="此处展示外部供应商（CRO、翻译公司等）参与的项目任务。当项目成员中包含 Vendor 角色时，相关任务会出现在这里。"
              tone="muted"
              size="compact"
            />
          ) : (
            <div className="space-y-2.5">
              {tasks.map((t) => {
                const p = allProjects.find((x) => x.id === t.projectId);
                const isDone = t.status === 'DONE';
                const deadline = new Date(t.dueAt);
                const completed = isDone ? new Date(t.updatedAt) : null;
                const diffDays = isDone && completed
                  ? Math.round((deadline.getTime() - completed.getTime()) / 86_400_000)
                  : null;

                return (
                  <button
                    key={t.id}
                    onClick={() => navigate(`/tasks/${t.id}`)}
                    className="w-full text-left p-3.5 rounded-xl border border-ink-900/5 hover:border-cobalt-500/30 hover:bg-cobalt-50/30 transition-[border-color,background-color] flex items-center gap-3.5"
                  >
                    <div
                      className={cn(
                        'w-1 self-stretch rounded-full',
                        dueUrgency(t.dueAt) === 'overdue' && 'bg-danger-500',
                        dueUrgency(t.dueAt) === 'today' && 'bg-amber-500',
                        dueUrgency(t.dueAt) === 'soon' && 'bg-amber-500',
                        dueUrgency(t.dueAt) === 'ok' && 'bg-cobalt-500',
                      )}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="text-[13.5px] font-semibold text-ink-900 truncate">{t.title}</div>
                        <PriorityTag p={t.priority} />
                        <StatusBadge status={t.status} />
                      </div>
                      <div className="text-[11.5px] text-ink-500 mt-1 flex items-center gap-2 flex-wrap">
                        <span className="font-mono">{p?.code}</span>
                        <span className="text-ink-300">·</span>
                        <span>{p?.name}</span>
                        <span className="text-ink-300">·</span>
                        <span>截止 {formatDate(t.dueAt)}</span>
                        <span className="text-ink-300">·</span>
                        <span>{relativeFromNow(t.dueAt)}</span>
                      </div>

                      {/* 承诺截止日 vs 实际完成日 */}
                      {isDone && completed && (
                        <div className="text-[11px] mt-1 flex items-center gap-1.5">
                          <span className="text-ink-400">实际完成 {formatDate(t.updatedAt)}</span>
                          <span className="text-ink-300">·</span>
                          {diffDays !== null &&
                            diffDays >= 0 && (
                              <span className="text-teal-600">
                                提前 {diffDays === 0 ? '当天' : `${diffDays} 天`}
                              </span>
                            )}
                          {diffDays !== null &&
                            diffDays < 0 && (
                              <span className="text-danger-600">逾期 {Math.abs(diffDays)} 天</span>
                            )}
                        </div>
                      )}

                      {/* 需提交证据标签 */}
                      {t.requiredEvidence.length > 0 && (
                        <div className="text-[11px] text-ink-500 mt-1 flex items-center gap-1.5 flex-wrap">
                          <span>需提交：</span>
                          {t.requiredEvidence.map((e) => (
                            <span
                              key={e}
                              className="chip chip-mono bg-cobalt-50 text-cobalt-700 border-cobalt-200 text-[10px]"
                            >
                              {e}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* 证据提交进度条 */}
                      <EvidenceBar task={t} />
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-1.5">
                      <div className="text-[10.5px] text-ink-500 font-mono">
                        {t.evidenceUploaded.filter((e) => t.requiredEvidence.includes(e)).length}
                        /{t.requiredEvidence.length} 证据
                      </div>
                      <div className="flex items-center gap-1.5">
                        <ActionHint label="上传" icon={Upload} />
                        <ActionHint label="评论" icon={MessageSquare} />
                        <ActionHint label="查看" icon={ArrowRight} />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function ActionHint({ label, icon: Icon }: { label: string; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <span className="text-[10.5px] text-ink-500 inline-flex items-center gap-0.5">
      <Icon className="w-3 h-3" />
      {label}
    </span>
  );
}
