"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import axiosInstance from "@/config/service/axios";
import { ChevronDown, ChevronRight, FolderTree } from "lucide-react";
import { useAppSelector } from "@/store/hooks";
import { useRouter } from "next/navigation";

interface AttributeValue {
  id: number;
  value: string;
  colour_code?: string | null;
}

interface Attribute {
  id: number;
  name: string;
  code: string;
  swatch_type: string;
  values: AttributeValue[];
}

interface ProductFiltersProps {
  selectedFilters: Record<
    string,
    { id: number; values: { id: number; value: string }[] }
  >;
  onFilterChange: (
    filters: Record<string, { id: number; values: { id: number; value: string }[] }>
  ) => void;
  categoryId?: number;
  onFiltersLoaded?: (hasFilters: boolean) => void;
  hideHeader?: boolean;
}

export default function ProductFilters({
  selectedFilters,
  onFilterChange,
  categoryId,
  onFiltersLoaded,
  hideHeader = false,
}: ProductFiltersProps) {
  const [filters, setFilters] = useState<Attribute[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [openSections, setOpenSections] = useState<Record<number, boolean>>({
    0: true, 
  });
  const prevCategoryIdRef = useRef<number | undefined>(undefined);
  const router = useRouter();
  const appliedPreselectRef = useRef<boolean>(false);
  const categories = useAppSelector((state) => state.categories.categories);

  const fetchFilters = useCallback(async () => {
    try {
      const url = `/v1/product/attribute/get-all`;
      const response = await axiosInstance.get(url);

      if (response.data?.success && response.data?.data) {
        let rawData = response.data.data;

        if (rawData && typeof rawData === "object" && !Array.isArray(rawData)) {
          rawData = rawData.filterOptions || rawData.data || rawData.attributes || rawData.items || [];
        }

        const dataArray = Array.isArray(rawData) ? rawData : [];

        const validFilters = dataArray.filter(
          (attr: Attribute) => attr && attr.values && attr.values.length > 0
        );

        const initialExpanded: Record<number, boolean> = {};
        const initialOpen: Record<number, boolean> = {};
        validFilters.forEach((attr: Attribute) => {
          initialExpanded[attr.id] = false;
          initialOpen[attr.id] = true;
        });
        setFilters(validFilters);
        setExpanded(initialExpanded);
        setOpenSections(initialOpen);

        if (onFiltersLoaded) onFiltersLoaded(validFilters.length > 0);

        if (!appliedPreselectRef.current) {
          try {
            if (typeof window !== "undefined") {
              const stored = window.localStorage.getItem("preselectedColorId");
              if (stored && stored.trim().length > 0) {
                const preId = Number(stored);
                if (!Number.isNaN(preId)) {
                  const attrWithColor = validFilters.find((attr: Attribute) =>
                    attr.values?.some((v: AttributeValue) => v.id === preId)
                  );
                  if (attrWithColor) {
                    const val = attrWithColor.values.find((v: AttributeValue) => v.id === preId);
                    if (val) {
                      const next = {
                        ...selectedFilters,
                        [attrWithColor.code]: {
                          id: attrWithColor.id,
                          values: [{ id: val.id, value: val.value }],
                        },
                      };
                      onFilterChange(next);
                      // Clear so it doesn't reapply on future navigations
                      window.localStorage.removeItem("preselectedColorId");
                      appliedPreselectRef.current = true;
                    }
                  }
                }
              }
            }
          } catch { }
        }
      } else {
        setFilters([]);
        setExpanded({});
        setOpenSections({});
        if (onFiltersLoaded) onFiltersLoaded(false);
      }
    } catch (error) {
      console.error("Error fetching filters:", error);
      if (onFiltersLoaded) onFiltersLoaded(false);
    } finally {
      setLoading(false);
    }
  }, [categoryId, onFiltersLoaded, onFilterChange, selectedFilters]);

  useEffect(() => {
    if (categoryId && prevCategoryIdRef.current !== categoryId) {
      if (prevCategoryIdRef.current !== undefined) {
        onFilterChange({});
      }
      fetchFilters();
      prevCategoryIdRef.current = categoryId;
      return;
    }

    if (categoryId && prevCategoryIdRef.current === undefined) {
      fetchFilters();
      prevCategoryIdRef.current = categoryId;
      return;
    }

    if (!categoryId && prevCategoryIdRef.current !== undefined) {
      onFilterChange({});
      fetchFilters();
      prevCategoryIdRef.current = undefined;
      return;
    }

    if (!categoryId && prevCategoryIdRef.current === undefined) {
      fetchFilters();
      prevCategoryIdRef.current = undefined;
    }
  }, [categoryId, onFilterChange, fetchFilters]);


  const handleCheckboxChange = (attr: Attribute, val: AttributeValue) => {
    const current = selectedFilters[attr.code]?.values || [];

    const isSelected = current.some((v) => v.id === val.id);

    let updatedValues;
    if (isSelected) {
      updatedValues = current.filter((v) => v.id !== val.id);
    } else {
      updatedValues = [...current, { id: val.id, value: val.value }];
    }

    const updatedFilters = {
      ...selectedFilters,
      [attr.code]:
        updatedValues.length > 0
          ? { id: attr.id, values: updatedValues }
          : undefined,
    };

    // Remove undefined keys
    const cleanedEntries = Object.entries(updatedFilters).filter(([, v]) => v !== undefined) as [
      string,
      { id: number; values: { id: number; value: string }[] }
    ][];
    const cleaned = Object.fromEntries(cleanedEntries) as Record<
      string,
      { id: number; values: { id: number; value: string }[] }
    >;

    onFilterChange(cleaned);
  };

  const handleReset = () => {
    onFilterChange({});
  };

  const toggleViewMore = (attrId: number) => {
    setExpanded((prev) => ({
      ...prev,
      [attrId]: !prev[attrId],
    }));
  };

  const toggleSection = (attrId: number) => {
    setOpenSections((prev) => ({
      ...prev,
      [attrId]: !prev[attrId],
    }));
  };

  if (loading) {
    return (
      <aside className="w-full bg-white border-0 sm:border sm:border-gray-100 rounded-[8px] p-[20px] md:p-[24px] shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div className="h-[20px] w-16 bg-gray-200 rounded-[4px] animate-pulse"></div>
          <div className="h-[14px] w-12 bg-gray-200 rounded-[4px] animate-pulse"></div>
        </div>
        <div className="space-y-6">
          {/* Colours Skeleton */}
          <div className="pb-4 border-b border-gray-100">
            <div className="flex justify-between items-center mb-4">
              <div className="h-[16px] w-20 bg-gray-200 rounded-[4px] animate-pulse"></div>
              <div className="h-3 w-4 bg-gray-200 rounded-[4px] animate-pulse"></div>
            </div>
            <div className="space-y-3">
              {[1, 2, 3, 4].map((idx) => (
                <div key={`sk-col-${idx}`} className="flex gap-3 items-center">
                  <div className="w-4 h-4 bg-gray-200 rounded-[4px] animate-pulse"></div>
                  <div className="w-5 h-5 bg-gray-200 rounded-full animate-pulse"></div>
                  <div className="h-3.5 w-20 bg-gray-200 rounded-[4px] animate-pulse"></div>
                </div>
              ))}
            </div>
          </div>

          {/* Size Skeleton */}
          <div className="pb-2">
            <div className="flex justify-between items-center mb-4">
              <div className="h-[16px] w-12 bg-gray-200 rounded-[4px] animate-pulse"></div>
              <div className="h-3 w-4 bg-gray-200 rounded-[4px] animate-pulse"></div>
            </div>
            <div className="space-y-3">
              {[1, 2, 3].map((idx) => (
                <div key={`sk-sz-${idx}`} className="flex gap-3 items-center">
                  <div className="w-4 h-4 bg-gray-200 rounded-[4px] animate-pulse"></div>
                  <div className="h-3.5 w-28 bg-gray-200 rounded-[4px] animate-pulse"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>
    );
  }

  if (!filters || filters.length === 0) {
    return null;
  }

  return (
    <aside className="w-full bg-white border-0 sm:border sm:border-gray-100 rounded-[8px] p-[20px] md:p-[24px] shadow-sm">
      {!hideHeader && (
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-[17px] font-bold text-[#2C2C2C]">Filters</h3>
          <button
            className="text-[13px] text-[#F37021] hover:underline font-medium cursor-pointer"
            onClick={handleReset}
          >
            Clear All
          </button>
        </div>
      )}

      <div className="space-y-3">
        {/* Category Navigation Section - mobile only */}
        <div className="border-b border-gray-100 pb-4 md:hidden">
          <button
            onClick={() => toggleSection(0)}
            className="flex items-center justify-between w-full text-left"
          >
            <div className="flex items-center gap-2">
              <FolderTree className="w-4 h-4 text-primary" />
              <h4 className="text-[15px] font-semibold text-[#444444]">Categories</h4>
            </div>
            {openSections[0] ? (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-gray-400" />
            )}
          </button>

          {openSections[0] && (
            <div className="space-y-1.5 mt-4 max-h-[300px] overflow-y-auto no-scrollbar">
              {categories?.map((cat) => (
                <div key={cat.id} className="space-y-1">
                  <button
                    onClick={() => router.push(`/ProductList?id=${cat.id}`)}
                    className={`w-full text-left px-2 py-1.5 rounded-md text-[13.5px] transition-colors ${categoryId === cat.id
                        ? "bg-primary/10 text-primary font-semibold"
                        : "text-gray-600 hover:bg-gray-50 hover:text-primary"
                      }`}
                  >
                    {cat.name}
                  </button>
                  {cat.children && cat.children.length > 0 && (
                    <div className="ml-4 border-l border-gray-100 pl-3 space-y-1">
                      {cat.children.map((child) => (
                        <button
                          key={child.id}
                          onClick={() => router.push(`/ProductList?id=${child.id}`)}
                          className={`w-full text-left px-2 py-1 rounded-md text-[12.5px] transition-colors ${categoryId === child.id
                              ? "text-primary font-medium"
                              : "text-gray-500 hover:text-primary"
                            }`}
                        >
                          {child.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {filters.map((attr) => {
          const showAll = expanded[attr.id];
          const isOpen = openSections[attr.id];
          const visibleValues = showAll
            ? attr.values
            : attr.values.slice(0, 4);

          return (
            <div key={attr.id} className="border-b border-gray-100 pb-4 mt-4 first:mt-0">
              <button
                onClick={() => toggleSection(attr.id)}
                className="flex items-center justify-between w-full text-left"
              >
                <h4 className="text-[15px] font-semibold text-[#444444]">{attr.name}</h4>
                {isOpen ? (
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                )}
              </button>

              {isOpen && (
                <div className="space-y-3 mt-4">
                  {visibleValues.map((val) => (
                    <label
                      key={val.id}
                      className="flex items-center justify-between group cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <Checkbox
                          className="cursor-pointer w-[18px] h-[18px] rounded-[3px] border-gray-300 data-[state=checked]:bg-[#F37021] data-[state=checked]:border-[#F37021]"
                          checked={
                            selectedFilters[attr.code]?.values.some((v) => v.id === val.id) || false
                          }
                          onCheckedChange={() => handleCheckboxChange(attr, val)}
                        />
                        {attr.swatch_type === "colour" && val.colour_code && (
                          <span
                            className="w-[18px] h-[18px] rounded-full border border-gray-200"
                            style={{ backgroundColor: val.colour_code }}
                          />
                        )}
                        <span className="text-[14px] text-[#555555] group-hover:text-[#F37021] transition-colors">{val.value}</span>
                      </div>
                      {/* Product count goes here if available from API */}
                      {/* <span className="text-[12px] text-[#A0A0A0]">(1456)</span> */}
                    </label>
                  ))}

                  {attr.values.length > 4 && (
                    <button
                      onClick={() => toggleViewMore(attr.id)}
                      className="text-[13px] font-semibold text-[#F37021] mt-3 hover:underline text-left w-full"
                    >
                      {showAll ? "View Less" : "View More"}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
