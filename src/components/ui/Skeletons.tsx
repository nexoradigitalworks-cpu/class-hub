import React from 'react';
import { SurfaceCard } from './DesignSystem';

const ShimmerBlock: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`animate-pulse bg-slate-200/75 rounded-lg ${className}`} />
);

export const ListSkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="space-y-3" aria-hidden="true">
    {Array.from({ length: rows }).map((_, idx) => (
      <SurfaceCard key={idx} padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1">
            <ShimmerBlock className="w-9 h-9 rounded-xl shrink-0" />
            <div className="space-y-1.5 flex-1 max-w-xs">
              <ShimmerBlock className="h-3.5 w-3/4" />
              <ShimmerBlock className="h-2.5 w-1/2" />
            </div>
          </div>
          <ShimmerBlock className="h-7 w-20 rounded-xl shrink-0" />
        </div>
        <ShimmerBlock className="h-3 w-full" />
        <ShimmerBlock className="h-3 w-5/6" />
      </SurfaceCard>
    ))}
  </div>
);

export const CardGridSkeleton: React.FC<{ cards?: number; columnsClass?: string }> = ({
  cards = 6,
  columnsClass = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
}) => (
  <div className={`grid ${columnsClass} gap-4`} aria-hidden="true">
    {Array.from({ length: cards }).map((_, idx) => (
      <SurfaceCard key={idx} padding="md" className="space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <ShimmerBlock className="w-10 h-10 rounded-xl shrink-0" />
          <ShimmerBlock className="h-5 w-16 rounded-md" />
        </div>
        <div className="space-y-2">
          <ShimmerBlock className="h-4 w-4/5" />
          <ShimmerBlock className="h-3 w-full" />
          <ShimmerBlock className="h-3 w-2/3" />
        </div>
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
          <ShimmerBlock className="h-3 w-24" />
          <ShimmerBlock className="h-7 w-20 rounded-xl" />
        </div>
      </SurfaceCard>
    ))}
  </div>
);

export const TimetableSkeleton: React.FC = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" aria-hidden="true">
    {Array.from({ length: 6 }).map((_, idx) => (
      <SurfaceCard key={idx} padding="md" className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <ShimmerBlock className="h-4 w-24" />
          <ShimmerBlock className="h-3 w-14" />
        </div>
        {Array.from({ length: 4 }).map((__, rIdx) => (
          <div key={rIdx} className="flex items-center gap-3 py-1.5">
            <ShimmerBlock className="h-8 w-12 rounded-lg shrink-0" />
            <div className="space-y-1.5 flex-1">
              <ShimmerBlock className="h-3.5 w-3/4" />
              <ShimmerBlock className="h-2.5 w-1/2" />
            </div>
          </div>
        ))}
      </SurfaceCard>
    ))}
  </div>
);

export const ProfileSkeleton: React.FC = () => (
  <div className="space-y-5" aria-hidden="true">
    <SurfaceCard padding="lg" className="space-y-4">
      <div className="flex items-center gap-4">
        <ShimmerBlock className="w-14 h-14 rounded-2xl shrink-0" />
        <div className="space-y-2 flex-1">
          <ShimmerBlock className="h-5 w-48" />
          <ShimmerBlock className="h-3 w-64 max-w-full" />
        </div>
      </div>
      <ShimmerBlock className="h-2.5 w-full rounded-full" />
    </SurfaceCard>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <SurfaceCard padding="md" className="space-y-3">
        <ShimmerBlock className="h-4 w-36" />
        <ShimmerBlock className="h-10 w-full rounded-xl" />
        <ShimmerBlock className="h-10 w-full rounded-xl" />
      </SurfaceCard>
      <SurfaceCard padding="md" className="space-y-3">
        <ShimmerBlock className="h-4 w-40" />
        <ShimmerBlock className="h-10 w-full rounded-xl" />
        <ShimmerBlock className="h-10 w-full rounded-xl" />
      </SurfaceCard>
    </div>
  </div>
);

export const CalendarSkeleton: React.FC = () => (
  <div className="space-y-4" aria-hidden="true">
    <div className="hidden lg:grid lg:grid-cols-5 gap-3.5 min-h-[420px]">
      {Array.from({ length: 5 }).map((_, idx) => (
        <div key={idx} className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
          <div className="px-3.5 py-3 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2.5">
            <ShimmerBlock className="w-8 h-8 rounded-full shrink-0" />
            <div className="space-y-1.5 flex-1">
              <ShimmerBlock className="h-3 w-20" />
              <ShimmerBlock className="h-2.5 w-12" />
            </div>
          </div>
          <div className="p-2.5 space-y-2.5">
            <ShimmerBlock className="h-20 w-full rounded-xl" />
            <ShimmerBlock className="h-16 w-full rounded-xl" />
          </div>
        </div>
      ))}
    </div>
    <div className="lg:hidden space-y-3">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-2 grid grid-cols-5 gap-1.5">
        {Array.from({ length: 5 }).map((_, idx) => (
          <ShimmerBlock key={idx} className="h-14 rounded-xl" />
        ))}
      </div>
      <ListSkeleton rows={3} />
    </div>
  </div>
);
