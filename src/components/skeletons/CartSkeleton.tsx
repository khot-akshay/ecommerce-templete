"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const CartSkeleton = ({ className }: { className?: string }) => {
  return (
    <div className={cn("w-full bg-gray-50/50 min-h-screen py-10 px-4 md:px-10 lg:px-20", className)}>
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header Skeleton */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-200 pb-6">
          <div className="space-y-2">
            <Skeleton className="h-10 w-64 rounded-lg" />
            <Skeleton className="h-4 w-40 rounded-md" />
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-10 w-28 rounded-lg" />
            <Skeleton className="h-10 w-28 rounded-lg" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Main Content Skeleton (Cart Items/Spaces) */}
          <div className="lg:col-span-8 space-y-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-4">
                {/* Space Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-8 w-8 rounded-lg" />
                    <Skeleton className="h-7 w-48 rounded-md" />
                  </div>
                  <Skeleton className="h-6 w-10 rounded-full" />
                </div>

                {/* Cart Items within Space */}
                <div className="space-y-4 pt-4 border-t border-gray-50">
                  {Array.from({ length: 1 }).map((_, j) => (
                    <div key={j} className="flex gap-4">
                      <Skeleton className="h-24 w-24 rounded-xl flex-shrink-0" />
                      <div className="flex-1 space-y-3 py-1">
                        <Skeleton className="h-5 w-3/4 rounded-md" />
                        <Skeleton className="h-4 w-1/2 rounded-md" />
                        <div className="flex gap-4 pt-2">
                          <Skeleton className="h-10 w-32 rounded-lg" />
                          <Skeleton className="h-10 w-24 rounded-lg" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Sidebar Skeleton (Order Summary) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Coupon Section */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-4">
              <Skeleton className="h-6 w-40 rounded-md" />
              <div className="flex gap-2">
                <Skeleton className="h-11 flex-1 rounded-xl" />
                <Skeleton className="h-11 w-24 rounded-xl" />
              </div>
            </div>

            {/* Price Summary Section */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-6">
              <Skeleton className="h-7 w-48 rounded-md border-b pb-8" />
              
              <div className="space-y-4">
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-20 rounded-md" />
                  <Skeleton className="h-4 w-24 rounded-md" />
                </div>
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-24 rounded-md" />
                  <Skeleton className="h-4 w-16 rounded-md" />
                </div>
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-28 rounded-md" />
                  <Skeleton className="h-4 w-12 rounded-md" />
                </div>
              </div>

              <div className="pt-6 border-t border-gray-100">
                <div className="flex justify-between items-center">
                  <Skeleton className="h-6 w-24 rounded-md" />
                  <Skeleton className="h-8 w-32 rounded-lg" />
                </div>
              </div>

              <Skeleton className="h-14 w-full rounded-2xl" />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default CartSkeleton;
