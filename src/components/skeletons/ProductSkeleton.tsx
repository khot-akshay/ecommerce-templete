"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type ProductSkeletonProps = {
  variant?: "card" | "detail";
  count?: number;
  className?: string;
};

const ProductSkeleton = ({
  variant = "card",
  count = 6,
  className,
}: ProductSkeletonProps) => {
  if (variant === "detail") {
    return (
      <div className={cn("grid gap-10 lg:grid-cols-[1.15fr_1fr]", className)}>
        <div className="space-y-5">
          <Skeleton className="h-[420px] w-full rounded-2xl" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={`detail-thumb-${index}`} className="h-20 rounded-xl" />
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-5 w-32" />

          <div className="space-y-3">
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-6 w-1/3" />
          </div>

          <div className="space-y-3 rounded-2xl border border-border/80 p-5">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <div className="flex gap-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>

          <div className="space-y-3">
            <Skeleton className="h-5 w-32" />
            <div className="flex flex-wrap gap-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={`detail-chip-${index}`} className="h-8 w-20 rounded-full" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const items = Math.max(1, count);

  return (
    <div
      className={cn(
        "grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 gap-3 md:gap-10",
        className
      )}
    >
      {Array.from({ length: items }).map((_, index) => (
        <div
          key={`product-card-skeleton-${index}`}
          className="flex flex-col w-full max-w-[444px] min-h-[504px] rounded-[8px] border border-[#E5E7EB] bg-white p-[16px] gap-[12px] shadow-sm"
        >
          {/* Image skeleton matching aspect ratio */}
          <Skeleton className="w-full aspect-[4/3] rounded-[4px]" />
          
          <div className="flex flex-col flex-1">
            {/* Title skeleton */}
            <Skeleton className="h-5 w-full mt-1 mb-1" />
            <Skeleton className="h-5 w-3/4" />
            
            {/* Sub-text skeleton */}
            <Skeleton className="h-4 w-1/3 mt-[10px]" />
            
            {/* Rating & Options skeleton row */}
            <div className="flex flex-row justify-between items-center border-b border-gray-100 pb-[16px] mt-[12px]">
              <Skeleton className="h-5 w-20" />
              <div className="flex gap-2">
                 <Skeleton className="h-6 w-16 rounded-full" />
                 <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            </div>
            
            {/* Price section skeleton */}
            <div className="flex items-end justify-between mt-[16px]">
              <div className="flex flex-col gap-2">
                <Skeleton className="h-7 w-28" />
                <Skeleton className="h-4 w-24" />
              </div>
              <Skeleton className="h-6 w-20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ProductSkeleton;
