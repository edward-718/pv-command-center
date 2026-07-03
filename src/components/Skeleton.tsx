import { cn } from '@/lib/utils';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular';
}

export function Skeleton({ className, variant = 'text' }: SkeletonProps) {
  const variants = {
    text: 'h-4 rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
  };

  return (
    <div
      className={cn(
        'bg-ink-100 animate-pulse',
        variants[variant],
        className,
      )}
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="surface p-4">
      <div className="flex items-center gap-3 mb-3">
        <Skeleton className="w-9 h-9 rounded-lg" variant="rectangular" />
        <Skeleton className="w-24 h-3" />
      </div>
      <Skeleton className="w-12 h-7 mb-1" />
      <Skeleton className="w-20 h-3" />
    </div>
  );
}

export function SkeletonList({ count = 3 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-3">
          <Skeleton className="w-8 h-8 rounded-full" variant="circular" />
          <div className="flex-1">
            <Skeleton className="w-32 h-3.5 mb-2" />
            <Skeleton className="w-20 h-2.5" />
          </div>
          <Skeleton className="w-16 h-6 rounded-md" variant="rectangular" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 3, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="w-full">
      {/* 表头 */}
      <div className="flex gap-3 pb-3 border-b border-ink-100 mb-2">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="flex-1 h-3.5" />
        ))}
      </div>
      {/* 行 */}
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-3 py-2.5">
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className="flex-1 h-3" />
          ))}
        </div>
      ))}
    </div>
  );
}
