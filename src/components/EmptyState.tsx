import type { LucideIcon } from 'lucide-react';
import { FileStack, Inbox, SearchX, ShieldCheck, Sparkles, AlertCircle } from 'lucide-react';

type EmptyStateTone = 'default' | 'teal' | 'cobalt' | 'amber' | 'muted';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  tone?: EmptyStateTone;
  size?: 'default' | 'compact';
  className?: string;
}

const toneMap: Record<EmptyStateTone, string> = {
  default: 'bg-ink-50 text-ink-500',
  teal: 'bg-teal-50 text-teal-600',
  cobalt: 'bg-cobalt-50 text-cobalt-600',
  amber: 'bg-amber-50 text-amber-600',
  muted: 'bg-ink-900/[0.03] text-ink-400',
};

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  tone = 'muted',
  size = 'default',
  className = '',
}: EmptyStateProps) {
  const isCompact = size === 'compact';
  return (
    <div className={`flex flex-col items-center justify-center text-center ${isCompact ? 'py-6 px-2' : 'py-12 px-4'} ${className}`}>
      <div className={`${isCompact ? 'w-10 h-10 rounded-xl mb-2' : 'w-14 h-14 rounded-2xl mb-4'} flex items-center justify-center ${toneMap[tone]}`}>
        <Icon className={isCompact ? 'w-5 h-5' : 'w-7 h-7'} />
      </div>
      <h3 className={`${isCompact ? 'text-[12px]' : 'text-[14px]'} font-semibold text-ink-800 ${!isCompact && 'mb-1'}`}>{title}</h3>
      {description && (
        <p className={`${isCompact ? 'text-[11px] mt-0.5' : 'text-[12.5px] mt-1 mb-4'} text-ink-500 max-w-sm leading-relaxed`}>{description}</p>
      )}
      {action}
    </div>
  );
}

export const EmptyIcons = {
  projects: FileStack,
  tasks: FileStack,
  search: SearchX,
  compliance: ShieldCheck,
  ai: Sparkles,
  alert: AlertCircle,
  inbox: Inbox,
};
