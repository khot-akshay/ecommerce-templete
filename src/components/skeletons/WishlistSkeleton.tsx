"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const WishlistSkeleton = ({ className }: { className?: string }) => {
  return (
    <div className={cn("w-full bg-white p-5 space-y-6", className)}>
      {/* Header Skeleton */}
      <div className="space-y-3">
        <Skeleton className="h-8 w-48 rounded-md" />
        <Skeleton className="h-4 w-64 rounded-sm" />
      </div>

      <div className="w-full border-t border-gray-100 my-4" />

      {/* List Items Skeleton */}
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div 
            key={`wishlist-skeleton-${i}`}
            className="flex flex-row items-start gap-3 sm:gap-6 p-3 sm:p-5 border border-gray-100 rounded-none bg-white shadow-sm"
          >
            {/* Image Skeleton */}
            <Skeleton className="w-20 h-20 sm:w-32 sm:h-32 flex-shrink-0 rounded-lg sm:rounded-none" />

            {/* Info Skeleton */}
            <div className="flex-1 space-y-3 sm:space-y-4 min-w-0">
              <Skeleton className="h-4 sm:h-5 w-3/4 rounded-md" />
              <Skeleton className="h-3 sm:h-4 w-1/4 rounded-sm" />
              
              <div className="flex gap-2 pt-1">
                <Skeleton className="h-4 w-16 rounded-full" />
                <Skeleton className="h-4 w-20 rounded-full" />
                <Skeleton className="h-4 w-20 rounded-full" />
              </div>
              
              <div className="flex items-baseline gap-4 pt-1">
                <Skeleton className="h-4 w-16 rounded-sm" />
                <Skeleton className="h-6 w-24 rounded-sm" />
              </div>
            </div>

            {/* Actions Skeleton */}
            <div className="flex flex-col items-end justify-between self-stretch min-w-[70px] sm:min-w-[130px]">
              <Skeleton className="h-8 sm:h-10 w-full rounded-lg" />
              <Skeleton className="h-3 w-12 rounded-sm" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
