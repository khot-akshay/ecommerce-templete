"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const ProfileSkeleton = ({ className }: { className?: string }) => {
  return (
    <div className={cn("w-full bg-primaryForeground px-4 sm:px-0 lg:px-0 py-0 min-h-screen", className)}>
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-8">

      
        {/* Main Content Skeleton */}
        <div className="flex-1 space-y-6">

          {/* User Info Card Skeleton */}
          <div className="bg-white rounded-xl shadow-xs p-8 flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              {/* Avatar Circle */}
              <Skeleton className="h-20 w-20 rounded-full flex-shrink-0" />

              {/* Profile Details */}
              <div className="space-y-3 flex flex-col items-center sm:items-start mt-2">
                <Skeleton className="h-7 w-48 rounded-md" />
                <div className="space-y-2 mt-2 w-full">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-4 rounded-sm" />
                    <Skeleton className="h-4 w-32 rounded-sm" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-4 rounded-sm" />
                    <Skeleton className="h-4 w-56 rounded-sm" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-4 rounded-sm" />
                    <Skeleton className="h-4 w-24 rounded-sm" />
                  </div>
                </div>
              </div>
            </div>

            {/* Edit Button */}
            <Skeleton className="h-10 w-32 rounded-lg" />
          </div>

          {/* Lower Two Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={`info-card-${i}`} className="bg-white rounded-xl shadow-xs p-8 flex flex-col items-center text-center space-y-4">
                <Skeleton className="h-16 w-20 rounded-lg" />
                <Skeleton className="h-6 w-40 rounded-md" />
                <div className="space-y-2 w-full max-w-[240px]">
                  <Skeleton className="h-3 w-full rounded-sm" />
                  <Skeleton className="h-3 w-3/4 mx-auto rounded-sm" />
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
};
