"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const OrderDetailsSkeleton = ({ className }: { className?: string }) => {
  return (
    <div className={cn("bg-[#F9FAFB] min-h-screen px-4 md:px-5 lg:px-20 py-4 lg:py-8 space-y-8", className)}>
      {/* Breadcrumbs Skeleton */}
      <div className="flex items-center gap-2 mb-8">
        <Skeleton className="h-4 w-20 rounded-md" />
        <Skeleton className="h-4 w-4 rounded-md" />
        <Skeleton className="h-4 w-24 rounded-md" />
        <Skeleton className="h-4 w-4 rounded-md" />
        <Skeleton className="h-4 w-32 rounded-md" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left column - Items */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <Skeleton className="h-7 w-32 rounded-md" />
              <Skeleton className="h-5 w-24 rounded-md" />
            </div>
            <div className="divide-y divide-gray-50">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="p-6 flex flex-col sm:flex-row gap-8">
                  <Skeleton className="w-full sm:w-48 h-64 sm:h-48 rounded-2xl flex-shrink-0" />
                  <div className="flex-1 space-y-4">
                    <div className="flex justify-between items-start">
                      <Skeleton className="h-6 w-3/4 rounded-md" />
                      <Skeleton className="h-6 w-20 rounded-md" />
                    </div>
                    <div className="flex gap-4">
                      <Skeleton className="h-4 w-32 rounded-md" />
                      <Skeleton className="h-4 w-24 rounded-md" />
                    </div>
                    <Skeleton className="h-4 w-16 rounded-md" />
                    <Skeleton className="h-6 w-32 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column - Summary */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
            <Skeleton className="h-6 w-40 rounded-md" />
            <div className="flex gap-4">
              <Skeleton className="w-10 h-10 rounded-full flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-20 rounded-md" />
                <Skeleton className="h-10 w-full rounded-md" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-6">
            <Skeleton className="h-6 w-40 rounded-md" />
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex justify-between">
                  <Skeleton className="h-4 w-24 rounded-md" />
                  <Skeleton className="h-4 w-20 rounded-md" />
                </div>
              ))}
            </div>
            <div className="pt-6 border-t border-gray-100 flex justify-between">
              <Skeleton className="h-6 w-24 rounded-md" />
              <Skeleton className="h-8 w-32 rounded-lg" />
            </div>
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailsSkeleton;
