"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/store/hooks";
import { Category } from "@/store/categories";

const ITEMS_PER_PAGE = 12;

export default function ViewAllTilesAccessories() {
  const categories = useAppSelector((state) => state.categories.categories);
  const { push } = useRouter();

  const [mounted, setMounted] = useState(false);
  const [accessoriesTiles, setAccessoriesTiles] = useState<Category[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!categories?.length) return;

    const accessoriesCategory = categories.find(
      (cat) => cat.name?.toLowerCase() === "accessories"
    );

    if (!accessoriesCategory?.children?.length) {
      setAccessoriesTiles([]);
      return;
    }

    setAccessoriesTiles(accessoriesCategory.children);
  }, [categories]);

  useEffect(() => {
    setCurrentPage(1);
  }, [accessoriesTiles]);

  const totalPages = useMemo(() => {
    const pages = Math.ceil(accessoriesTiles.length / ITEMS_PER_PAGE);
    return pages > 0 ? pages : 1;
  }, [accessoriesTiles.length]);

  const paginatedTiles = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return accessoriesTiles.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [accessoriesTiles, currentPage]);

  if (!mounted) return null;

  const handleProductList = (id: number) => {
    push(`/ProductList?id=${id}`);
  };

  const handlePageChange = (page: number) => {
    if (page === currentPage) return;
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <section className="px-5 md:mx-5 lg:mx-20 py-10 mt-10 md:px-10 bg-background relative rounded-lg">
      <div className="flex justify-center items-center mb-6">
        <div className="text-center">
          <h2 className="md:text-2xl font-serif lg:text-3xl text-xl font-bold">
            Tiles Accessories
          </h2>
          <p className="text-muted-foreground font-sans text-md mb-2 mt-2 hidden md:block">
            Find essential accessories to complete your tiles.
          </p>
        </div>
      </div>

      {paginatedTiles.length ? (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-2 md:gap-4">
          {paginatedTiles.map((tile) => (
            <Card
              key={tile.id}
              className="p-2 cursor-pointer hover:shadow-lg transition"
              onClick={() => handleProductList(tile.id)}
            >
              <div className="relative group rounded-lg overflow-hidden shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tile.primary_photo || "/placeholder.png"}
                  alt={tile.name}
                  className="w-full h-30 sm:h-38 md:h-52 lg:h-56 object-cover rounded-lg"
                />
                <div className="absolute bottom-0 left-0 w-full text-center p-2 rounded-b-lg bg-black/60 text-white text-xs md:text-base">
                  {tile.name}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center text-muted-foreground">
          Accessories not available right now.
        </div>
      )}

      {accessoriesTiles.length > ITEMS_PER_PAGE && (
        <div className="flex flex-wrap justify-center items-center gap-2 mt-8">
          <Button
            variant="outline"
            className="text-sm mt-2 cursor-pointer border border-muted-foreground"
            onClick={handlePreviousPage}
            disabled={currentPage === 1}
          >
            Previous
          </Button>
          {Array.from({ length: totalPages }, (_, index) => {
            const page = index + 1;
            return (
              <Button
                key={page}
                className="text-sm mt-2 cursor-pointer  "
                variant={page === currentPage ? "default" : "outline"}
                onClick={() => handlePageChange(page)}
              >
                {page}
              </Button>
            );
          })}
          <Button
            variant="outline"
            onClick={handleNextPage}
            disabled={currentPage === totalPages}
            className="text-sm mt-2 cursor-pointer "
          >
            Next
          </Button>
        </div>
      )}
    </section>
  );
}