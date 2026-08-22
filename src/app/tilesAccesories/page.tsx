"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRight, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Category } from "@/store/categories";
import { useAppSelector } from "@/store/hooks";

export default function TilesAccessories() {
  const categories = useAppSelector((state) => state.categories.categories);
  const { push } = useRouter();

  const [trendingTiles, setTrendingTiles] = useState<Category[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !categories?.length) return;

    // ✅ Find the "Accessories" category
    const accessoriesCategory = categories.find(
      (cat) => cat.name?.toLowerCase() === "accessories"
    );

    if (!accessoriesCategory || !accessoriesCategory.children) return;

    const accessoriesChildren = accessoriesCategory.children;

    // ✅ Responsive slicing
    const handleResize = () => {
      const width = window.innerWidth;
      if (width < 768) setTrendingTiles(accessoriesChildren.slice(0, 4));
      else if (width >= 768 && width < 1025)
        setTrendingTiles(accessoriesChildren.slice(0, 8));
      else setTrendingTiles(accessoriesChildren.slice(0, 9));
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [categories, mounted]);

  if (!mounted) return null;

  const handleProductList = (id: string) => {
    push(`/ProductList?id=${id}`);
  };

  return (
    <section className="px-5 md:mx-5 lg:mx-20 py-10 md:px-10 bg-background relative rounded-lg">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="md:text-2xl font-serif lg:text-3xl text-xl font-bold">
            Tiles Accessories
          </h2>
          <p className="text-muted-foreground font-sans text-md mb-2 mt-2 hidden md:block">
            Find essential accessories to complete your tiles.
          </p>
        </div>

        {/* View All button (Desktop) */}
        <Button
          variant="outline"
          onClick={() => push("/tilesAccesories/viewAllTilesAccesories")}
          className="text-sm mt-2 cursor-pointer border border-muted-foreground bg-white hidden md:block"
        >
          <div className="flex items-center gap-2">
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </Button>

        {/* Chevron button (Mobile) */}
        <Button
          variant="outline"
          onClick={() => push("/tilesAccesories/viewAllTilesAccesories")}
          className="text-sm mt-2 cursor-pointer block md:hidden border border-muted-foreground bg-white"
        >
          <ChevronRight className="text-black" />
        </Button>
      </div>

      {/* ✅ Accessories Children Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-2 md:gap-4">
        {trendingTiles.map((tile, i) => (
          <Card
            key={i}
            className="p-2 cursor-pointer hover:shadow-lg transition"
            onClick={() => handleProductList(tile.id)}
          >
            <div className="relative group rounded-lg overflow-hidden shadow-md">
              <img
                src={tile.primary_photo || "/placeholder.png"}
                alt={tile.name}
                className="w-full h-30 sm:h-38 md:h-52 lg:h-56 object-cover rounded-lg"
              />
              <div className="absolute bottom-0 left-0 w-full text-center p-2 bg-black/60 text-white text-xs md:text-base">
                {tile.name}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
