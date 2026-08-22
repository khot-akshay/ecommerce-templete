"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type PageSkeletonProps = {
  className?: string;
};

const PageSkeleton = ({ className }: PageSkeletonProps) => {
  return (
    <div className={cn("w-full bg-primaryForeground px-4 sm:px-6 lg:px-20 py-10 min-h-screen space-y-8", className)}>
      {/* Page Header Skeleton */}
      <div className="space-y-4">
        <Skeleton className="h-10 w-1/3 mx-auto" />
        <Skeleton className="h-4 w-1/2 mx-auto" />
      </div>

      {/* Content Grid Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={`page-block-skeleton-${index}`} className="bg-white p-6 rounded-lg shadow-sm space-y-4">
            <Skeleton className="h-32 w-full rounded-md" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
};

export default PageSkeleton;
