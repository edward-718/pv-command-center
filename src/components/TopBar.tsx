import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Search, Sparkles, RotateCcw, AlertTriangle } from 'lucide-react';
import { useStore, roleCan, selectVisibleProjects, selectVisibleTasks } from '@/store/useStore';
import { ROLE_LABEL, type Role } from '@/types';
import { Avatar } from './Avatar';
import { cn, formatDate, relativeFromNow } from '@/lib/utils';

export function TopBar() {
  const me = useStore((s) => s.currentUser);
  const users = useStore((s) => s.users);
  const notifications = useStore((s) => s.notifications);
  const tasks = useStore((s) => s.tasks);
  const projects = useStore((s) => s.projects);
  const switchUser = useStore((s) => s.switchUser);
  const logout = useStore((s) => s.logout);
  const markAllNotificationsRead = useStore((s) => s.markAllNotificationsRead);
  const markNotificationRead = useStore((s) => s.markNotificationRead);
  const resetData = useStore((s) => s.resetData);
  const navigate = useNavigate();

  const [userOpen, setUserOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const userRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  if (!me) return null;

  const myNotifs = notifications
    .filter((n) => n.userId === me.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const unread = myNotifs.filter((n) => n.status === 'UNREAD').length;

  // 搜索结果
  const searchResults = search.trim() && me
    ? {
        tasks: selectVisibleTasks({ ...useStore.getState(), currentUser: me }, me)
          .filter(
            (t) =>
              t.title.toLowerCase().includes(search.toLowerCase()) ||
              t.description.toLowerCase().includes(search.toLowerCase()) ||
              (t.caseId ?? '').toLowerCase().includes(search.toLowerCase()),
          )
          .slice(0, 5),
        projects: selectVisibleProjects({ ...useStore.getState(), currentUser: me }, me)
          .filter(
            (p) =>
              p.name.toLowerCase().includes(search.toLowerCase()) ||
              p.code.toLowerCase().includes(search.toLowerCase()),
          )
          .slice(0, 4),
      }
    : null;

  return (
    <header className="h-14 border-b border-ink-900/5 bg-white/70 backdrop-blur-sm flex items-center px-5 sticky top-0 z-30">
      <div className="flex-1 flex items-center gap-3">
        <span className="chip text-[10.5px] bg-amber-50 text-amber-700 border-amber-200 shrink-0">
          <Sparkles className="w-3 h-3" /> Demo 模式
        </span>
        <div className="relative max-w-md w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSearchOpen(false);
            }}
            placeholder="搜索项目、病例编号、任务标题…"
            className="w-full bg-ink-900/[0.03] border border-transparent hover:border-ink-900/10 focus:border-cobalt-500/40 focus:bg-white focus:shadow-soft rounded-lg pl-9 pr-3 py-1.5 text-[13px] text-ink-800 placeholder:text-ink-400 transition-[border-color,background-color,box-shadow] outline-none"
          />

          {searchOpen && search.trim() && searchResults && (
            <div className="absolute top-full mt-1.5 left-0 right-0 surface p-2 max-h-[480px] overflow-y-auto scrollbar-thin z-40 animate-fade-in">
              {searchResults.projects.length === 0 && searchResults.tasks.length === 0 ? (
                <div className="px-3 py-6 text-center text-[12px] text-ink-500">没有匹配结果</div>
              ) : (
                <>
                  {searchResults.projects.length > 0 && (
                    <div className="px-2 pt-1.5 pb-1 text-[10px] uppercase tracking-widest text-ink-400">项目</div>
                  )}
                  {searchResults.projects.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        navigate(`/projects/${p.id}`);
                        setSearchOpen(false);
                        setSearch('');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-md hover:bg-ink-900/[0.04] flex items-center gap-2"
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-cobalt-500" />
                      <div className="flex-1 min-w-0">
                        <div className="text-[12.5px] text-ink-800 truncate">{p.name}</div>
                        <div className="text-[10.5px] text-ink-500 font-mono">{p.code}</div>
                      </div>
                    </button>
                  ))}
                  {searchResults.tasks.length > 0 && (
                    <div className="px-2 pt-2 pb-1 text-[10px] uppercase tracking-widest text-ink-400">任务</div>
                  )}
                  {searchResults.tasks.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        navigate(`/tasks/${t.id}`);
                        setSearchOpen(false);
                        setSearch('');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-md hover:bg-ink-900/[0.04] flex items-center gap-2"
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      <div className="flex-1 min-w-0">
                        <div className="text-[12.5px] text-ink-800 truncate">{t.title}</div>
                        {t.caseId && (
                          <div className="text-[10.5px] text-ink-500 font-mono">{t.caseId}</div>
                        )}
                      </div>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate('/ai')}
          className="hidden md:flex items-center gap-1.5 text-[12px] font-medium text-ink-700 px-2.5 py-1.5 rounded-lg hover:bg-cobalt-50/60 hover:text-cobalt-700 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          AI 工作台
        </button>

        <div ref={notifRef} className="relative">
          <button
            onClick={() => setNotifOpen((v) => !v)}
            className="relative w-8 h-8 rounded-lg hover:bg-ink-900/[0.04] flex items-center justify-center transition-colors"
            aria-label={`通知${unread > 0 ? `，${unread}条未读` : ''}`}
          >
            <Bell className="w-4 h-4 text-ink-700" aria-hidden="true" />
            {unread > 0 && (
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-danger-500 ring-2 ring-white" />
            )}
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-[400px] surface z-40 animate-fade-in shadow-xl rounded-xl">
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
                <button
                  onClick={() => markAllNotificationsRead(me.id)}
                  className="text-[11px] text-cobalt-600 hover:underline"
                >
                  全部标为已读
                </button>
              </div>

              <div className="max-h-[420px] overflow-y-auto scrollbar-thin">
                {myNotifs.length === 0 ? (
                  <div className="px-3 py-8 text-center text-[12px] text-ink-500">暂无通知</div>
                ) : (
                  (() => {
                    const urgent = myNotifs.filter((n) => n.category === 'OVERDUE' || n.category === 'REVIEW');
                    const normal = myNotifs.filter((n) => n.category !== 'OVERDUE' && n.category !== 'REVIEW');
                    return (
                      <>
                        {urgent.length > 0 && (
                          <div className="px-3 py-1.5 bg-danger-50/50">
                            <span className="text-[10px] font-semibold text-danger-700 uppercase tracking-wider flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" /> 需立即处理 · {urgent.length}
                            </span>
                          </div>
                        )}
                        {urgent.map((n) => (
                          <NotifItem
                            key={n.id}
                            n={n}
                            variant="urgent"
                            onClick={() => {
                              markNotificationRead(n.id);
                              navigateToSource(n, navigate, setNotifOpen);
                            }}
                          />
                        ))}
                        {normal.length > 0 && (
                          <div className="px-3 py-1.5">
                            <span className="text-[10px] font-semibold text-ink-500 uppercase tracking-wider">其他通知</span>
                          </div>
                        )}
                        {normal.map((n) => (
                          <NotifItem
                            key={n.id}
                            n={n}
                            variant="normal"
                            onClick={() => {
                              markNotificationRead(n.id);
                              navigateToSource(n, navigate, setNotifOpen);
                            }}
                          />
                        ))}
                      </>
                    );
                  })()
                )}
              </div>

              {/* 底部：跳转完整通知中心 */}
              <div className="px-4 py-2.5 border-t border-ink-900/5 text-center">
                <button
                  onClick={() => { navigate('/notifications'); setNotifOpen(false); }}
                  className="text-[12px] text-cobalt-600 hover:underline"
                >
                  查看全部通知 →
                </button>
              </div>
            </div>
          )}
        </div>

        <div ref={userRef} className="relative">
          <button
            onClick={() => setUserOpen((v) => !v)}
            className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-lg hover:bg-ink-900/[0.04] transition-colors"
          >
            <Avatar userId={me.id} size={28} />
            <div className="hidden md:block text-left">
              <div className="text-[12.5px] font-semibold text-ink-800 leading-tight">{me.name}</div>
              <div className="text-[10.5px] text-ink-500 leading-tight">{ROLE_LABEL[me.role]}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-ink-500" />
          </button>
          {userOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-[280px] surface p-2 z-40 animate-fade-in">
              <div className="px-2.5 pt-1.5 pb-2">
                <div className="text-[12px] font-semibold text-ink-800">切换角色（演示）</div>
                <div className="text-[10.5px] text-ink-500 mt-0.5">选择不同角色查看权限差异</div>
              </div>
              <div className="max-h-[280px] overflow-y-auto scrollbar-thin">
                {users.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => {
                      switchUser(u.id);
                      setUserOpen(false);
                    }}
                    className={cn(
                      'w-full px-2.5 py-1.5 rounded-md hover:bg-ink-900/[0.04] flex items-center gap-2 text-left',
                      u.id === me.id && 'bg-teal-50/50',
                    )}
                  >
                    <Avatar userId={u.id} size={24} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[12.5px] text-ink-800">{u.name}</div>
                      <div className="text-[10.5px] text-ink-500">{ROLE_LABEL[u.role]} · {u.org}</div>
                    </div>
                    {u.id === me.id && <div className="w-1.5 h-1.5 rounded-full bg-teal-500" />}
                  </button>
                ))}
              </div>
              <div className="border-t border-ink-900/5 mt-1 pt-1 flex items-center justify-between">
                <button
                  onClick={() => {
                    resetData();
                    logout();
                    setUserOpen(false);
                  }}
                  className="flex-1 flex items-center gap-1.5 px-2.5 py-1.5 rounded-md hover:bg-ink-900/[0.04] text-[12px] text-ink-700"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  重置演示数据
                </button>
                <button
                  onClick={() => {
                    logout();
                    setUserOpen(false);
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md hover:bg-danger-500/10 text-[12px] text-danger-700"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  退出
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

// 通知项组件
function NotifItem({
  n,
  variant,
  onClick,
}: {
  n: { id: string; content: string; category: string; status: string; createdAt: string };
  variant: 'urgent' | 'normal';
  onClick: () => void;
}) {
  const notifCategoryTone: Record<string, string> = {
    DEADLINE: 'bg-amber-500',
    OVERDUE: 'bg-danger-500',
    REVIEW: 'bg-cobalt-500',
    EVIDENCE: 'bg-violet-500',
    SUBMISSION: 'bg-teal-500',
    SYSTEM: 'bg-ink-400',
    COMMENT: 'bg-sky-500',
    MENTION: 'bg-fuchsia-500',
    TASK: 'bg-emerald-500',
  };

  const categoryLabel: Record<string, string> = {
    DEADLINE: '截止提醒',
    OVERDUE: '逾期',
    REVIEW: '复核',
    EVIDENCE: '证据',
    SUBMISSION: '提交',
    SYSTEM: '系统',
    COMMENT: '评论',
    MENTION: '提及',
    TASK: '任务',
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left px-3 py-2.5 flex gap-3 transition-colors',
        variant === 'urgent'
          ? 'hover:bg-danger-50/30 border-l-2 border-l-danger-500'
          : 'hover:bg-ink-900/[0.03] border-l-2 border-l-transparent',
        n.status === 'UNREAD' && variant === 'normal' && 'bg-cobalt-50/20',
      )}
    >
      <div
        className={cn(
          'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
          notifCategoryTone[n.category] ? `${notifCategoryTone[n.category]}/10` : 'bg-ink-100',
        )}
      >
        <div className={cn('w-2 h-2 rounded-full', notifCategoryTone[n.category] ?? 'bg-ink-400')} />
      </div>
      <div className="flex-1 min-w-0">
        <div
          className={cn(
            'text-[12.5px] leading-snug',
            n.status === 'UNREAD' ? 'font-semibold text-ink-900' : 'text-ink-700',
          )}
        >
          {n.content}
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className="chip text-[10px] bg-ink-100 text-ink-600">
            {categoryLabel[n.category] ?? n.category}
          </span>
          <span className="text-[10.5px] text-ink-400 font-mono">
            {relativeFromNow(n.createdAt)}
          </span>
        </div>
      </div>
      {n.status === 'UNREAD' && (
        <div className="w-2 h-2 rounded-full bg-cobalt-500 mt-1 shrink-0" />
      )}
    </button>
  );
}

// 通知跳转辅助函数
function navigateToSource(
  n: { category: string; source?: string },
  navigate: ReturnType<typeof useNavigate>,
  setNotifOpen: (v: boolean) => void,
) {
  if (n.source && n.source !== 'system' && n.source !== 'batch') {
    if (n.category === 'SUBMISSION') {
      navigate(`/projects/${n.source}`);
    } else {
      navigate(`/tasks/${n.source}`);
    }
  }
  setNotifOpen(false);
}

export function PageHeader({
  title,
  subtitle,
  actions,
  meta,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-6 mb-6">
      <div>
        <h1 className="text-display leading-tight">
          {title}
        </h1>
        {subtitle && <p className="text-body mt-1.5 max-w-2xl">{subtitle}</p>}
        {meta && <div className="mt-3 flex items-center gap-2 flex-wrap">{meta}</div>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
