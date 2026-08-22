"use client";

import FilterChips from "@/components/filterChip/page";
import ProductCard from "@/components/productCard/page";
import ProductFilters from "@/components/productFilter/page";
import axiosInstance from "@/config/service/axios";
import { useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, useCallback, useEffect, useState } from "react";
import CategoryCarousel from "../categoryCarousel/page";
import { ShoppingCart, Plus, ChevronDown } from "lucide-react";
import MobileFilterDialog from "@/components/hooks/mobileFilter/page";
import ProductSkeleton from "@/components/skeletons/ProductSkeleton";
import { Button } from "@/components/ui/button";

type SelectedFilterGroup = {
  id: number;
  values: { id: number; value: string }[];
};

type SelectedFiltersMap = Record<string, SelectedFilterGroup>;

type ProductValue = {
  id?: number;
  value?: string;
  attribute_name?: string;
};

type FavoriteInfo = {
  status?: string;
  space_id?: number | string;
};

type ChildProduct = {
  id?: number | string;
  name?: string;
  product_values?: ProductValue[];
  favorite?: FavoriteInfo;
  primary_image?: string | null;
  price?: number | null;
  special_price?: number | null;
  price_per_sqft?: number | null;
  price_per_box?: number | null;
};

type ApiProductItem = {
  id?: number | string;
  name?: string;
  primary_image?: string | null;
  price_per_sqft?: number | null;
  ratings?: number | null;
  total_ratings?: number | null;
  child_product?: ChildProduct[];
  favorite?: FavoriteInfo;
  [key: string]: unknown;
};

type ProductCardData = {
  id: number | string;
  name: string;
  image: string;
  price_sqft: number;
  oldPrice: number;
  discount: number;
  label: string;
  rating: number;
  reviews: number;
  unit: string;
  boxPrice: number;
  product_values: ProductValue[];
  firstChildSize: string | null;
  data?: ChildProduct[];
  status?: string;
  space_id?: number | string;
};

type CategoryMeta = {
  category?: { name?: string | null } | null;
  count?: number;
  [key: string]: unknown;
};



// Component that uses useSearchParams - needs to be wrapped in Suspense
function ProductListWithSearchParams() {
  const searchParams = useSearchParams();
  const serchid = searchParams.get("id");
  const search = searchParams.get("search");
  const tab = searchParams.get("tab");
  const { push } = useRouter()
  const categoryIdNumber = serchid && !Number.isNaN(Number(serchid)) ? Number(serchid) : undefined;

  const [, setError] = useState(false);
  const [colorFilterId, setColorFilterId] = useState<string | null>(null);
  const [homePageData, setHomePageData] = useState<ApiProductItem[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryMeta>({});
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState<SelectedFiltersMap>({});
  const [hasFilters, setHasFilters] = useState(true);

  const getSelectedValueIds = (filters: SelectedFiltersMap) => {
    return Object.values(filters)
      .flatMap((filter) => filter.values.map((v) => v.id)) // Extract all value IDs
      .join(","); // Convert to comma-separated string
  };
  const [sortOption, setSortOption] = useState("recommended");

  // Read preselected color id (saved by color section) once on mount
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const stored = window.localStorage.getItem("preselectedColorId");
        setColorFilterId(stored && stored.trim().length > 0 ? stored : null);
        // Optionally clear it so it doesn't persist for future visits
        // window.localStorage.removeItem("preselectedColorId");
      }
    } catch { }
  }, []);

  const extractProducts = (payload: unknown): ApiProductItem[] => {
    if (!payload || typeof payload !== "object") {
      return [];
    }

    const root = payload as Record<string, unknown>;

    const candidates = [
      root,
      root.data,
      (root.data as Record<string, unknown> | undefined)?.data,
      (root.data as Record<string, unknown> | undefined)?.items,
      root.items,
      root.records,
    ];

    for (const candidate of candidates) {
      if (Array.isArray(candidate)) {
        return candidate as ApiProductItem[];
      }
    }

    if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
      const nested = root.data as Record<string, unknown>;
      if (Array.isArray(nested.data)) {
        return nested.data as ApiProductItem[];
      }
      if (Array.isArray(nested.items)) {
        return nested.items as ApiProductItem[];
      }
      if (Array.isArray(nested.records)) {
        return nested.records as ApiProductItem[];
      }
    }

    return [];
  };

  const fetchData = useCallback(() => {
    const filterIds = getSelectedValueIds(selectedFilters);
    const mergedFilter =
      colorFilterId && colorFilterId.trim().length > 0
        ? (filterIds ? `${filterIds},${colorFilterId.trim()}` : colorFilterId.trim())
        : filterIds;
    setIsLoading(true);
    setError(false);

    const params: Record<string, unknown> = {
      filter: mergedFilter || undefined,
      price: sortOption,
    };

    const trimmedSearch = search?.trim();
    if (trimmedSearch) {
      params.search = trimmedSearch;
    }

    if (tab === "new") {
      params.new = true;
    } else if (serchid) {
      params.category = serchid;
    }

    axiosInstance
      .get(`/v1/product/get-all`, { params })
      .then((response) => {
        if (response.data.success) {
          const products = extractProducts(response.data.data ?? response.data);
          setHomePageData(products);
          setCategoryData((response.data.data as CategoryMeta) ?? {})
          setIsLoading(false);
        } else {
          setHomePageData([]);
          setCategoryData({})
          setIsLoading(false);
          setError(true);
        }
      })
      .catch((error) => {
        console.error(error);
        setIsLoading(false);
        setError(true);
        setHomePageData([]);
        setCategoryData({});
      });
  }, [selectedFilters, sortOption, search, serchid, tab, colorFilterId]);

  // Track previous category ID to detect changes
  const prevSerchidRef = React.useRef<string | null>(null);

  useEffect(() => {
    // Check if category ID actually changed
    const categoryChanged = prevSerchidRef.current !== serchid;

    if (categoryChanged && serchid) {
      // Reset filters when category changes to ensure fresh data
      setSelectedFilters({});
      prevSerchidRef.current = serchid;
    }

    // Always fetch when category ID, search, tab, or preselected color is present
    if ((search && search.trim().length > 0) || serchid || tab === "new" || colorFilterId) {
      fetchData();
    }
  }, [fetchData, search, serchid, tab, colorFilterId]);

  const [simpleData, setSimpleData] = useState<ProductCardData[]>([]);

  useEffect(() => {
    if (homePageData && homePageData.length > 0) {
      const extracted = homePageData
        .map((item) => {
          if (item.id === undefined || item.id === null) {
            return null;
          }

          const childProducts = item.child_product ?? [];
          const allValues = childProducts.flatMap((child) => child.product_values ?? []);

          const firstChildSize = childProducts[0]?.product_values?.find(
            (attr: any) => (attr.attribute_name || attr.parent_attribute?.name)?.toLowerCase() === "size"
          )?.value ?? null;

          const status = item.favorite?.status;
          const spaceId = item.favorite?.space_id;

          const firstChild = (item?.child_product?.[0] || item) as any;
          const basePrice = Number(firstChild?.price ?? 0);
          const priceSqft = Number(firstChild?.price_per_sqft ?? 0) > 0 ? Number(firstChild.price_per_sqft) : basePrice;
          const boxPrice = Number(firstChild?.price_per_box ?? 0) > 0 ? Number(firstChild.price_per_box) : basePrice;

          const rating = Number(firstChild?.average_rating || item.ratings || 0);
          const reviews = Number(item.total_ratings || 0);

          return {
            id: item.id,
            name: typeof firstChild?.name === "string" ? firstChild.name : (item.name || "Unnamed Product"),
            image: typeof firstChild?.primary_image === "string" && firstChild.primary_image.length > 0 ? firstChild.primary_image : (item.primary_image || ""),
            price_sqft: priceSqft,
            oldPrice: Number(firstChild?.price ?? item.price ?? priceSqft),
            discount: Number(firstChild?.discount_percentage ?? item.discount_percentage ?? 0),
            label: firstChild?.new,
            rating,
            reviews,
            unit: "Sq.Ft",
            boxPrice: boxPrice,
            product_values: allValues,
            firstChildSize,
            data: childProducts.length > 0 ? childProducts : [{ ...item, favorite: { status, space_id: spaceId } }],
            status,
            space_id: spaceId,
          } as ProductCardData;


        })
        .filter((item): item is ProductCardData => item !== null);

      setSimpleData(extracted);
    } else {
      setSimpleData([]);
    }
  }, [homePageData]);


  const handlegotoproduct = (id: number | string) => {
    push(`/ProductList/product?id=${id}`)

  }

  const handleFilterChange = useCallback((filters: SelectedFiltersMap) => {
    setSelectedFilters(filters);
  }, []);


  const handleRemoveFilter = useCallback((attrCode: string, valueId: number) => {
    setSelectedFilters((prev) => {
      const updated: SelectedFiltersMap = { ...prev };

      if (!updated[attrCode]) return prev; // no such filter group, nothing to do

      // Remove the value by id
      const filteredValues = updated[attrCode].values.filter((v) => v.id !== valueId);

      if (filteredValues.length > 0) {
        updated[attrCode] = {
          ...updated[attrCode],
          values: filteredValues,
        };
      } else {
        delete updated[attrCode];
      }

      return updated;
    });
  }, []);


  const handleClearAll = useCallback(() => {
    setSelectedFilters({});
  }, []);
  return (
    <>
      {/* {error && (
        <div className="text-center text-sm text-destructive mb-4">
          Unable to load products. Please try again later.
        </div>
      )} */}

      <CategoryCarousel />




      <section className="bg-muted mx-auto px-0 sm:px-0 md:px-5 lg:px-20 py-4">
        <div className="flex flex-col md:flex-row gap-[24px] lg:gap-[30px] xl:gap-[10px] min-h-screen items-start w-full">
          {/* Filters — hidden when no products found or no filters available */}
          {hasFilters && (
            <div className="hidden md:block w-[260px] lg:w-[280px] flex-shrink-0">
              <ProductFilters
                selectedFilters={selectedFilters}
                categoryId={tab === "new" ? undefined : categoryIdNumber}
                onFilterChange={handleFilterChange}
                onFiltersLoaded={(has) => setHasFilters(has)}
              />
            </div>
          )}

          {/* Product Grid */}
          <div className={`${(!isLoading && simpleData.length === 0) || !hasFilters ? "w-full" : "flex-1"} bg-white p-[20px] md:p-[24px] rounded-[8px] border-0 sm:border sm:border-gray-100 shadow-sm min-w-0`}>
            <div className="flex flex-row justify-between md:flex-row md:items-center md:justify-between mb-2">
              {((categoryData as any)?.count ?? 0) > 0 && <div>
                <h2 className="text-xl md:text-[22px] text-[#2C2C2C] font-bold font-sans tracking-tight">{tab === "new" ? "New Arrivals" : categoryData?.category?.name || "Best Sellers"}
                  <span className="text-sm font-normal text-[#9FA3A9] ml-2">({(categoryData as any)?.count ?? homePageData.length} Products)</span>
                </h2>
              </div>
              }
              {/* Mobile filter — hidden when no products */}
              {(!(!isLoading && simpleData.length === 0)) && (
                <div className="md:hidden flex justify-end gap-2">
                  <MobileFilterDialog
                    selectedFilters={selectedFilters}
                    onFilterChange={setSelectedFilters}
                    categoryId={tab === "new" ? undefined : categoryIdNumber}
                  />
                </div>
              )}
              {(!(!isLoading && simpleData.length === 0)) && (
                <div className="hidden md:flex items-center gap-3">
                  <span className="text-[#333333] font-medium text-sm whitespace-nowrap">Short By:</span>
                  <div className="relative group">
                    <select
                      className="appearance-none border border-gray-200 rounded-[4px] px-4 py-2 pr-10 text-gray-500 text-sm bg-white cursor-pointer hover:border-gray-300 transition-all focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                      value={sortOption}
                      onChange={(e) => {
                        setSortOption(e.target.value);
                      }}
                    >
                      <option value="recommended">Recommended</option>
                      <option value="lowToHigh">Price: Low to High</option>
                      <option value="highToLow">Price: High to Low</option>
                      <option value="newest">Newest</option>
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <ChevronDown className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
                    </div>
                  </div>
                </div>
              )}

            </div>



            <FilterChips
              selectedFilters={selectedFilters}
              onRemoveFilter={handleRemoveFilter}
              onClearAll={handleClearAll}
            />

            {/* Grid */}

            {isLoading ? (
              <ProductSkeleton variant="card" count={4} className="mt-6" />
            ) : simpleData.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-6 lg:p-20 min-h-[50vh] w-full">
                <div className="relative mb-12 flex flex-col items-center group">
                  {/* Decorative background circle */}
                  <div className="w-36 h-36 lg:w-48 lg:h-48 bg-[#F3F8FA]/50 rounded-full flex items-center justify-center transition-transform group-hover:scale-105 duration-500 shadow-inner relative">
                    <div className="relative">
                      <ShoppingCart size={80} className="text-primary lg:w-20 lg:h-20" strokeWidth={1.5} />
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pt-2 pl-2">
                        <Plus size={24} strokeWidth={4} className="text-primary lg:w-5 lg:h-5" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 text-center max-w-md">
                  <h1 className="text-[22px] lg:text-3xl font-black text-[#1F2A37] tracking-tight uppercase">No Products Found</h1>
                  <p className="text-gray-400 text-[13px] lg:text-base font-medium leading-relaxed">
                    We couldn&apos;t find any products matching your current filters. Try adjusting your search or explore our popular categories.
                  </p>
                </div>

                <div className="mt-10 flex flex-col items-center gap-6 w-full max-w-[240px] lg:max-w-[320px]">
                  <Button
                    onClick={handleClearAll}
                    className="bg-primary hover:bg-[#E67E22] text-white font-bold py-5 px-12 rounded-[8px] transition-all uppercase tracking-[2px] text-[11px] lg:text-xs w-full shadow-lg active:scale-95"
                  >
                    RESET ALL FILTERS
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 gap-3 md:gap-10">
                {simpleData.map((product) => (
                  <ProductCard
                    handlegotoproduct={handlegotoproduct}
                    key={product.id}
                    {...product}
                    data={product}
                    getAllProductData={fetchData}
                  />
                ))}
              </div>
            )}

          </div>
        </div>
      </section>

    </>
  );
}

// Wrapper component with Suspense boundary
export default function ProductList() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ProductListWithSearchParams />
    </Suspense>
  );
}
