"use client";

import { useState, useEffect, useRef } from "react";
import { Plus, Minus } from "lucide-react";

interface QtyCalculatorProps {
  totalCoverage?: number | string;
  pricePerBox: number;
  pricepersqft?: number;
  initialBoxes?: number;
  onQuantityChange?: (boxes: number, total: number) => void;
}

export default function QtyCalculator({ totalCoverage, pricePerBox, pricepersqft, initialBoxes = 1, onQuantityChange }: QtyCalculatorProps) {
  // Use a stable initial value to prevent hydration mismatches
  const stableInitialBoxes = typeof initialBoxes === 'number' && initialBoxes > 0 ? initialBoxes : 1;
  const [boxes, setBoxes] = useState(stableInitialBoxes);
  const [total, setTotal] = useState(() => stableInitialBoxes * pricePerBox);
  const prevInitialBoxes = useRef(stableInitialBoxes);
  const isUserAction = useRef(false);
  const isMounted = useRef(false);

  // Mark as mounted after first render to prevent hydration issues
  useEffect(() => {
    isMounted.current = true;
  }, []);

  // Sync with initialBoxes prop when it changes (e.g., when accordion reopens)
  // Only update if initialBoxes actually changed from outside (not from our own updates)
  useEffect(() => {
    // Only sync after mount to prevent hydration issues
    if (!isMounted.current) return;

    const stableInitialBoxes = typeof initialBoxes === 'number' && initialBoxes > 0 ? initialBoxes : 1;
    // Only sync if initialBoxes changed AND it wasn't a user action
    if (prevInitialBoxes.current !== stableInitialBoxes && stableInitialBoxes !== undefined && !isUserAction.current) {
      setBoxes(stableInitialBoxes);
      const newTotal = stableInitialBoxes * pricePerBox;
      setTotal(newTotal);
      prevInitialBoxes.current = stableInitialBoxes;
    }
    // Reset the flag after sync
    isUserAction.current = false;
  }, [initialBoxes, pricePerBox]);

  // 🧮 Recalculate total whenever box count or price changes
  useEffect(() => {
    const newTotal = boxes * pricePerBox;
    setTotal(newTotal);
  }, [boxes, pricePerBox]);

  // ➕➖ Handlers - call onQuantityChange directly in handlers, not in useEffect
  const handleIncrement = () => {
    isUserAction.current = true; // Mark as user action to prevent sync loop
    const newBoxes = boxes + 1;
    setBoxes(newBoxes);
    const newTotal = newBoxes * pricePerBox;
    setTotal(newTotal);
    // Notify parent immediately
    if (onQuantityChange) {
      onQuantityChange(newBoxes, newTotal);
    }
  };

  const handleDecrement = () => {
    isUserAction.current = true; // Mark as user action to prevent sync loop
    const newBoxes = boxes > 1 ? boxes - 1 : 1;
    setBoxes(newBoxes);
    const newTotal = newBoxes * pricePerBox;
    setTotal(newTotal);
    // Notify parent immediately
    if (onQuantityChange) {
      onQuantityChange(newBoxes, newTotal);
    }
  };

  return (
    <div className=" p-4  bg-white max-w-lg space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-gray-700 font-medium">Total Coverage:
          <span className="font-semibold text-gray-900">{totalCoverage} Sq.Ft</span></div>
      </div>

      <div className="flex items-center gap-6 justify-start">
        {/* Label */}
        <span className="text-gray-700 font-medium">Qty. (Box)</span>

        {/* Qty control */}
        <div className="flex items-center border rounded-md overflow-hidden">
          {/* Minus button */}
          <button
            onClick={handleDecrement}
            disabled={boxes <= 1}
            className="w-8 h-8 flex items-center justify-center border-r hover:bg-gray-100 disabled:opacity-50"
          >
            <Minus className="w-4 h-4" />
          </button>

          {/* Quantity display */}
          <span className="text-lg font-semibold w-12 text-center select-none">
            {boxes}
          </span>

          {/* Plus button */}
          <button
            onClick={handleIncrement}
            className="w-8 h-8 flex items-center justify-center border-l hover:bg-gray-100"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>


        {/* Price per Sq.Ft */}
        <p className="text-gray-700 font-semibold">
          ₹{pricepersqft}
          <span className="text-sm text-gray-500">/Sq. Ft</span>
        </p>

        {/* Total */}
        <p className="text-xl font-semibold text-gray-900">₹{total.toLocaleString()}</p>
      </div>

    </div>
  );
}
