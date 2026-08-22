"use client";

import { useState, useRef, useEffect, Suspense, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/store/hooks";
import { useRouter, useSearchParams } from "next/navigation";
import type { Category as StoreCategory } from "@/store/categories";

interface CategoryCarouselProps {
  setCategoryId?: (id: number) => void;
}

// Component that uses useSearchParams - needs to be wrapped in Suspense
function CategoryCarouselWithSearchParams({ setCategoryId }: CategoryCarouselProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const categories = useAppSelector((state) => state.categories.categories) as StoreCategory[];
  const { push } = useRouter();
  const searchParams = useSearchParams();
  const categoryIdFromUrl = Number(searchParams.get("id")); // 👈 get current category ID from URL

  const [active, setActive] = useState<number | null>(null);
  const [selectedParentId, setSelectedParentId] = useState<number | null>(null); // Track selected parent category
  const [mounted, setMounted] = useState(false);
  const isLoading = false;

  // ✅ Get the selected parent category
  const selectedParent = useMemo(() => {
    if (!selectedParentId) return null;
    return categories.find((cat) => cat.id === selectedParentId);
  }, [categories, selectedParentId]);

  const displayCategories = useMemo(() => {
    if (selectedParent) {
      if (selectedParent.children && Array.isArray(selectedParent.children) && selectedParent.children.length > 0) {
        return [...selectedParent.children].sort((a, b) => {
          const orderA = a.display_order ?? 0;
          const orderB = b.display_order ?? 0;
          return orderA - orderB;
        });
      }
      // If parent has no children, return empty to hide the carousel
      return [];
    }

    return [...categories].sort((a, b) => {
      const orderA = a.display_order ?? 0;
      const orderB = b.display_order ?? 0;
      return orderA - orderB;
    });
  }, [categories, selectedParent]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (categoryIdFromUrl) {
      setActive(categoryIdFromUrl);
      const parentCategory = categories.find((cat) =>
        cat.children && cat.children.some((child) => child.id === categoryIdFromUrl)
      );
      if (parentCategory) {
        setSelectedParentId(parentCategory.id);
      } else {
        const category = categories.find((cat) => cat.id === categoryIdFromUrl);
        if (category) {
          setSelectedParentId(categoryIdFromUrl);
        } else {
          setSelectedParentId(null);
        }
      }
    } else {
      setSelectedParentId(null);
      setActive(null);
    }
  }, [categoryIdFromUrl, categories]);

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return;
    const amount = direction === "left" ? -300 : 300;
    scrollRef.current.scrollBy({ left: amount, behavior: "smooth" });
  };

  // ✅ Handle category click
  const handleCategoryClick = (category: StoreCategory, isChild: boolean = false) => {
    if (isChild) {
      // If it's a child category, navigate to product list
      handleProductList(category.id);
    } else {
      // Always set it as selected parent to restrict the carousel display
      setSelectedParentId(category.id);
      setActive(category.id);

      if (category.children && Array.isArray(category.children) && category.children.length > 0) {
        // If parent has children, it will show children in carousel
        if (scrollRef.current) {
          scrollRef.current.scrollTo({ left: 0, behavior: "smooth" });
        }
      } else {
        // If parent has no children, navigate to product list
        handleProductList(category.id);
      }
    }
  };

  // ✅ Handle back to parents view
  const handleBackToParents = () => {
    setSelectedParentId(null);
    setActive(null);
    // Scroll to start
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
  };

  const handleProductList = (id: number) => {
    if (id) {
      push(`/ProductList?id=${id}`);
      if (setCategoryId) {
        setCategoryId(id);
      }
      setActive(id); // update active state immediately
    }
  };

  // ✅ Check if we're currently showing children
  const isShowingChildren = selectedParentId !== null && selectedParent !== null;

  if (!mounted) return null;

  // Hide the carousel entirely if the selected parent has no children
  // or if there are no categories to display
  if (displayCategories.length === 0) {
    return null;
  }

  return (
    <>
      <section className="w-full pt-4 pb-4 md:px-5 lg:px-20 bg-primaryForeground">
        <div className="relative flex items-center justify-start">

          {/* LEFT SCROLL BUTTON */}
          <button
            onClick={() => scroll("left")}
            className="absolute left-2 z-10 border bg-muted shadow-md rounded-xl cursor-pointer p-2 hover:bg-muted transition hidden sm:flex"
          >
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>

          {/* CATEGORY SCROLLER */}
          <div
            ref={scrollRef}
            className="flex overflow-x-auto scrollbar-hidden no-scrollbar gap-3 sm:gap-3 ml-4 sm:ml-14 mr-4 sm:mr-14 scroll-smooth"
          >
            {displayCategories.map((cat) => {
              const imageSrc =
                typeof cat.primary_photo === "string" && cat.primary_photo.length > 0
                  ? cat.primary_photo
                  : "/festivesale/Frame 53.png";

              const isChild = isShowingChildren;

              return (
                <div
                  key={cat.id}
                  className="flex flex-col items-center justify-center flex-shrink-0"
                >
                  {/* Category Card */}
                  <div
                    onClick={() => handleCategoryClick(cat, isChild)}
                    className={cn(
                      "w-[68px] h-[68px] sm:w-24 sm:h-24 rounded-xl border-2 cursor-pointer overflow-hidden transition-all",
                      active === cat.id
                        ? "border-primary shadow-md"
                        : "border-transparent hover:border-gray-300"
                    )}
                  >
                    <img
                      src={imageSrc}
                      alt={cat.name}
                      width={100}
                      height={100}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  </div>

                  {/* Label */}
                  <p
                    className={cn(
                      "text-[10px] sm:text-xs font-medium text-center mt-1 transition w-[72px] sm:w-24 truncate",
                      active === cat.id ? "text-primary" : "text-gray-600"
                    )}
                  >
                    {cat.name}
                  </p>
                </div>
              );
            })}
          </div>

          {/* RIGHT SCROLL BUTTON */}
          <button
            onClick={() => scroll("right")}
            className="absolute right-2 z-10 border bg-muted shadow-md rounded-xl cursor-pointer p-2 hover:bg-muted transition hidden sm:flex"
          >
            <ChevronRight className="w-5 h-5 text-gray-600" />
          </button>

        </div>
      </section>

    </>
  );
}

// Wrapper component with Suspense boundary
export default function CategoryCarousel({ setCategoryId }: CategoryCarouselProps) {
  return (
    <Suspense fallback={<></>}>
      <CategoryCarouselWithSearchParams setCategoryId={setCategoryId} />
    </Suspense>
  );
}
