"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { Card } from "@/components/ui/card";
import ProductSkeleton from "@/components/skeletons/ProductSkeleton";
import axiosInstance from "@/config/service/axios";
import { useAppSelector } from "@/store/hooks";
import { ShoppingCart } from "lucide-react";

type ApiCategory = {
  id: number | string;
  name?: string | null;
};

type ApiProduct = {
  id: number | string;
  name?: string | null;
  primary_image?: string | null;
  image?: string | null;
  price?: number | string | null;
  price_per_sqft?: number | string | null;
  price_per_box?: number | string | null;
  special_price?: number | string | null;
  category_id?: number | string | null;
  category?: {
    id?: number | string | null;
    name?: string | null;
    slug?: string | null;
  } | null;
  new_tag?: boolean | number | string | null;
  is_new?: boolean | number | string | null;
  is_new_tag?: boolean | number | string | null;
  tag?: string | null;
  tags?: Array<string | null> | null;
  label?: string | null;
  child_product?: Array<{ new?: boolean | number | string | null }> | null;
};

type Tab = {
  id: string;
  label: string;
  type: "new" | "category";
};

const DEFAULT_PRODUCT_IMAGE = "/festivesale/Frame 53.png";
const PRODUCTS_PER_PAGE = 8;

const toBoolean = (value: unknown): boolean => {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "true" || normalized === "1" || normalized === "yes";
  }
  return false;
};

const isNewProduct = (product: ApiProduct): boolean => {
  if (toBoolean(product.new_tag)) return true;
  if (toBoolean(product.is_new)) return true;
  if (toBoolean(product.is_new_tag)) return true;
  if (Array.isArray(product.child_product) && toBoolean(product.child_product[0]?.new)) return true;

  const possibleTags: string[] = [];

  if (typeof product.tag === "string" && product.tag.trim()) {
    possibleTags.push(product.tag.trim());
  }

  if (Array.isArray(product.tags)) {
    product.tags.forEach((tag) => {
      if (typeof tag === "string" && tag.trim()) {
        possibleTags.push(tag.trim());
      }
    });
  }

  if (typeof product.label === "string" && product.label.trim()) {
    possibleTags.push(product.label.trim());
  }

  return possibleTags.some((tag) => tag.toLowerCase() === "new");
};

const resolvePriceLabel = (product: ApiProduct): string => {
  const candidates = [
    product.price,
    product.special_price,
    product.price_per_sqft,
    product.price_per_box,
  ];

  for (const candidate of candidates) {
    if (candidate === null || candidate === undefined) continue;

    if (typeof candidate === "number") {
      return `₹${candidate.toLocaleString("en-IN")}`;
    }

    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }

  return "Price on Request";
};

const resolveImageUrl = (product: ApiProduct): string => {
  const imageCandidates = [product.primary_image, product.image];

  for (const candidate of imageCandidates) {
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate;
    }
  }

  return DEFAULT_PRODUCT_IMAGE;
};

const extractProducts = (payload: unknown): ApiProduct[] => {
  if (!payload || typeof payload !== "object") {
    return [];
  }

  const root = payload as Record<string, unknown>;

  const directCandidates = [
    root,
    root.data,
    (root.data as Record<string, unknown> | undefined)?.data,
    (root.data as Record<string, unknown> | undefined)?.items,
    root.items,
    root.records,
  ];

  for (const candidate of directCandidates) {
    if (Array.isArray(candidate)) {
      return candidate as ApiProduct[];
    }
  }

  if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
    const nested = root.data as Record<string, unknown>;
    if (Array.isArray(nested.data)) {
      return nested.data as ApiProduct[];
    }
    if (Array.isArray(nested.items)) {
      return nested.items as ApiProduct[];
    }
    if (Array.isArray(nested.records)) {
      return nested.records as ApiProduct[];
    }
  }

  return [];
};

export default function ViewProductTabs() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const categoriesFromStore = useAppSelector((state) => state.categories.categories as ApiCategory[] | undefined);
  const categoryList = useMemo(() => categoriesFromStore ?? [], [categoriesFromStore]);

  const [activeTab, setActiveTab] = useState<string>("new");
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    const categoryIdParam = searchParams.get("id");

    if (tabParam === "new") {
      setActiveTab("new");
      return;
    }

    if (categoryIdParam) {
      setActiveTab(categoryIdParam);
      return;
    }

    if (!tabParam && !categoryIdParam) {
      setActiveTab((prev) => prev ?? "new");
    }
  }, [searchParams]);

  useEffect(() => {
    let isMounted = true;

    const fetchProducts = async () => {
      setIsLoading(true);
      setHasError(false);
      setProducts([]);

      const params: Record<string, unknown> = {};

      if (activeTab === "new") {
        params.new = true;
      } else if (activeTab) {
        params.category = activeTab;
      }

      try {
        const response = await axiosInstance.get(`/v1/product/get-all`, {
          params,
        });

        const apiData = extractProducts(response?.data);

        if (!Array.isArray(apiData)) {
          throw new Error("Unexpected product response shape");
        }

        if (isMounted) {
          setProducts(apiData);
        }
      } catch (error) {
        console.error("Failed to load products", error);
        if (isMounted) {
          setHasError(true);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchProducts();

    return () => {
      isMounted = false;
    };
  }, [activeTab]);

  const tabs: Tab[] = useMemo(() => {
    const mappedCategories = (categoryList ?? [])
      .filter((cat) => cat && cat.id !== undefined && cat.id !== null)
      .map<Tab>((cat) => ({
        id: String(cat.id),
        label: cat.name?.trim() || "All Products",
        type: "category",
      }));

    return [
      {
        id: "new",
        label: "New",
        type: "new",
      },
      ...mappedCategories,
    ];
  }, [categoryList]);

  useEffect(() => {
    if (tabs.length === 0) {
      return;
    }

    const tabExists = tabs.some((tab) => tab.id === activeTab);
    if (!tabExists) {
      setActiveTab(tabs[0].id);
    }
  }, [tabs, activeTab]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab]);

  const onTabChange = (tabId: string, tabType: Tab["type"]) => {
    setActiveTab(tabId);

    if (tabType === "new") {
      router.push(`/products/viewproducts?tab=new`);
      return;
    }

    router.push(`/products/viewproducts?id=${encodeURIComponent(tabId)}`);
  };

  const filteredProducts = useMemo(() => {
    if (activeTab === "new") {
      const strictlyNewProducts = products.filter((product) => isNewProduct(product));

      if (strictlyNewProducts.length > 0) {
        return strictlyNewProducts;
      }

      return products;
    }

    return products;
  }, [products, activeTab]);
  const { push } = useRouter();
  const handlegotoproduct = (id: number | string) => {
    push(`/ProductList/product?id=${id}`);
  };

  const shouldShowSkeletons = isLoading && filteredProducts.length === 0;
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE));
  const currentPageSafe = Math.min(Math.max(1, currentPage), totalPages);
  const pageStartIndex = (currentPageSafe - 1) * PRODUCTS_PER_PAGE;
  const paginatedProducts = filteredProducts.slice(pageStartIndex, pageStartIndex + PRODUCTS_PER_PAGE);

  const handleGoToPage = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <section className="px-5 md:px-5 lg:px-20 py-2 bg-primaryForeground relative w-full">

      <h2 className="md:text-2xl font-serif lg:text-3xl text-xl font-bold md:text-center lg:text-center mb-6">
        Shop Products By Room
      </h2>

      <div className=" flex justify-center mb-8">
        <nav
          className="md:w-[50%] w-full no-scrollbar flex flex-nowrap overflow-x-auto scrollbar-hide rounded-lg border border-gray-200"
          aria-label="Product categories"
        >
          {tabs.map((tab, index) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id, tab.type)}
              className={`whitespace-nowrap cursor-pointer px-6 py-3 text-sm font-medium transition border-r border-gray-200 ${
                activeTab === tab.id
                  ? "bg-primary text-white"
                  : "bg-white text-gray-700 hover:bg-gray-50"
              } ${index === 0 ? "rounded-l-lg" : ""} ${index === tabs.length - 1 ? "rounded-r-lg border-r-0" : ""}`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {hasError && (
        <div className="text-center text-sm text-destructive mb-6">
          Unable to load products right now. Please try again later.
        </div>
      )}

      {!hasError && filteredProducts.length === 0 && !isLoading && (
        <div className="flex flex-col items-center text-center mt-8">
                       <ShoppingCart size={100} className="text-primary text-6xl mb-4" />
                       <h3 className="text-lg font-serif font-semibold mb-2">No product found.</h3>
                       <p className="text-muted-foreground font-serif text-md max-w-md mb-6">
                         It seems there are no products available matching your search. Try adjusting your filters or explore our full range.
                       </p>
                     </div>
      )}

      {shouldShowSkeletons ? (
        <ProductSkeleton count={8} className="grid-cols-2 md:grid-cols-4 gap-6" />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {paginatedProducts.map((item) => {
            const priceLabel = resolvePriceLabel(item);
            const imageUrl = resolveImageUrl(item);

            return (
              <div key={item.id} className="flex flex-col">
                <Card
                  onClick={() => handlegotoproduct(item.id)}
                  className="relative overflow-hidden group cursor-pointer w-full h-40 sm:h-48 md:h-55 lg:h-70 rounded-lg hover:shadow-lg transition"
                  style={{
                    backgroundImage: `url("${encodeURI(imageUrl)}")`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                >
                  {isNewProduct(item) && (
                    <span className="absolute top-0 left-0 bg-primary text-white text-[10px] sm:text-xs px-2 py-1 rounded-tl-md shadow">
                      New
                    </span>
                  )}
                </Card>

                <div className="mt-2">
                  <h3 className="text-xs sm:text-sm font-mono font-bold truncate">
                    {item.name ?? "Unnamed Product"}
                  </h3>
                  <p className="text-[10px] font-sans sm:text-xs text-muted-foreground">
                    Starting From {priceLabel}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => handleGoToPage(currentPageSafe - 1)}
            className="px-3 py-1 text-sm cursor-pointer border rounded disabled:opacity-50"
            disabled={currentPageSafe === 1}
          >
            Prev
          </button>
          {Array.from({ length: totalPages }).map((_, i) => {
            const page = i + 1;
            const isActive = page === currentPageSafe;
            return (
              <button
                key={page}
                type="button"
                onClick={() => handleGoToPage(page)}
                className={`px-3 py-1 text-sm border rounded ${
                  isActive ? "bg-primary cursor-pointer text-white border-primary" : ""
                }`}
              >
                {page}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleGoToPage(currentPageSafe + 1)}
            className="px-3 py-1 text-sm border rounded disabled:opacity-50"
            disabled={currentPageSafe === totalPages}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
