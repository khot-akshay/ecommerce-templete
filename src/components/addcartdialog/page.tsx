"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useState } from "react";
import CommonCheckbox from "../hooks/RHFChheckbox";
import axiosInstance from "@/config/service/axios";

interface Space {
  id: number;
  name: string;
  product_count?: number; // ✅ new optional field
}

interface AddToCartProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spaceData: Space[];
  title?: string;
  onCreateSpace?: () => void;
  onSkipContinue?: () => void;
  productIds?: number[];
  onAddToCart: any;
  selectedSpacesId: any,
  onSelectSpace?: (ids: number[]) => void;
  createButtonLabel?: string;
  addButtonLabel?: string;
  loading?: boolean
}

export default function AddToCart({
  open,
  onOpenChange,
  title = "Add To Cart",
  onCreateSpace,
  onSkipContinue,
  onAddToCart,
  onSelectSpace,
  selectedSpacesId,
  spaceData = [],
  productIds = [],
  createButtonLabel = "Create New Space",
  addButtonLabel = "Add To Cart",
  loading
}: AddToCartProps) {
  const [showAll, setShowAll] = useState(false);

  const handleCheckboxChange = (checked: boolean, id: number) => {
    const updatedSelection = checked ? [id] : [];
    // setSelectedSpaces(updatedSelection);
    onSelectSpace?.(updatedSelection);
  };

  // ✅ CASE 1: No space data
  if (!spaceData?.length) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="p-6 rounded-2xl border-none bg-white max-w-sm w-full flex flex-col items-center justify-center text-center">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-gray-800">
              {title}
            </DialogTitle>
          </DialogHeader>

          <p className="text-gray-600 my-6">No spaces available yet.</p>

          <Button
            onClick={onCreateSpace}
            className="flex items-center justify-center gap-2 text-white bg-primary hover:bg-primary/90 cursor-pointer w-full py-2 rounded-md font-medium"
          >
            <Plus size={18} />{createButtonLabel || 'Create New Space'}
          </Button>

          <button
            onClick={onSkipContinue}
            className="mt-4 text-blue-600 hover:text-blue-700 font-medium flex items-center justify-center gap-1 cursor-pointer"
          >
            Skip and Continue →
          </button>
        </DialogContent>
      </Dialog>
    );
  }

  // ✅ CASE 2: Spaces available
  const visibleSpaces = showAll ? spaceData : spaceData.slice(0, 3);
  const enableScroll = spaceData.length > 8; // ✅ enable scroll only if more than 8

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-6 rounded-2xl border-none bg-white max-w-sm w-full">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-gray-800 text-center">
            {title}
          </DialogTitle>
        </DialogHeader>

        <div className="border-t my-4" />

        <div
          className={`space-y-2 pr-2 ${enableScroll ? "max-h-64 overflow-y-auto" : ""
            }`}
        >
          {visibleSpaces.map((e) => (
            <div
              key={e.id}
              className="flex items-center justify-between py-1 gap-2  last:border-none"
            >
              <div>
              <CommonCheckbox
                label={e.name}
                checked={selectedSpacesId && selectedSpacesId.includes(e.id)}
                onChange={(checked) => handleCheckboxChange(checked, e.id)}
              />
              </div>
              {/* ✅ Product count on the right */}
              <span className="text-xs text-muted-foreground font-semibold">
                ({e.product_count ?? 0} Products)
              </span>
            </div>
          ))}
        </div>

        {/* ✅ View More / Create New Space Row */}
        <div className="flex justify-between items-center mt-2">
          {spaceData.length > 3 && (
            <button
              onClick={() => setShowAll((prev) => !prev)}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium cursor-pointer"
            >
              {showAll ? "View Less" : "View More"}
            </button>
          )}

          <Button
            onClick={onCreateSpace}
            className="flex items-center justify-center gap-2 text-primary hover:text-primary/90 font-medium text-sm cursor-pointer"
            variant="ghost"
          >
            <Plus size={18} /> {createButtonLabel || 'Create New Space'}
          </Button>
        </div>


        {/* ✅ Add to Cart Button */}
        <Button
          onClick={onAddToCart}
          disabled={selectedSpacesId.length === 0 || loading}
          className={`w-full mt-1 ${selectedSpacesId.length
              ? "bg-primary text-white hover:bg-primary/90"
              : "bg-gray-100 text-gray-400 cursor-not-allowed"
            } font-semibold text-sm py-3 rounded-md cursor-pointer`}
        >
          {loading ? "Adding..." : addButtonLabel || "Add to Cart"}
        </Button>

        {/* ✅ Skip and Continue */}
        <button
          onClick={onSkipContinue}
          className="mt-4 text-blue-600 hover:text-blue-700 font-medium flex items-center justify-center gap-1 cursor-pointer"
        >
          Skip and Continue →
        </button>
      </DialogContent>
    </Dialog>
  );
}
