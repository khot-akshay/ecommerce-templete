"use client";

import { Dialog, DialogContent, DialogHeader, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SlidersHorizontal } from "lucide-react";
import ProductFilters from "@/components/productFilter/page";

interface MobileFilterDialogProps {
  selectedFilters: Record<string, { id: number; values: { id: number; value: string }[] }>;
  onFilterChange: (
    filters: Record<string, { id: number; values: { id: number; value: string }[] }>
  ) => void;
  categoryId?: number;
}

export default function MobileFilterDialog({
  selectedFilters,
  onFilterChange,
  categoryId,
}: MobileFilterDialogProps) {
  return (
    <Dialog>
      {/* Mobile Filter Button */}
      <div className="md:hidden flex justify-end mb-4">
        <DialogTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </Button>
        </DialogTrigger>
      </div>

      {/* Centered Bottom Sheet Dialog for Mobile */}
      <DialogContent className="p-0 w-[92vw] max-w-md max-h-[85dvh] rounded-[12px] bg-white overflow-hidden flex flex-col [&>button]:hidden">
        {/* Header */}
        <div className="flex-shrink-0 bg-white border-b border-gray-100 px-5 py-[14px] flex flex-row items-center justify-between">
          <span className="text-[17px] font-bold text-[#2C2C2C]">Filters</span>
          <DialogClose asChild>
            <button className="text-[13px] text-[#F37021] font-medium hover:underline cursor-pointer">
              Close
            </button>
          </DialogClose>
        </div>

        {/* Scrollable Filter Area */}
        <div className="flex-1 overflow-y-auto">
          <ProductFilters
            selectedFilters={selectedFilters}
            onFilterChange={onFilterChange}
            categoryId={categoryId}
            hideHeader={true}
          />
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 bg-white border-t border-gray-100 p-4 flex gap-3">
          <DialogClose asChild className="flex-1">
            <Button variant="outline" className="flex-1 border-gray-200 text-[#2C2C2C] rounded-[8px]">
              Reset
            </Button>
          </DialogClose>
          <DialogClose asChild className="flex-1">
            <Button className="flex-1 bg-[#F37021] hover:bg-[#E06010] text-white rounded-[8px] font-semibold">
              Apply Filters
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
