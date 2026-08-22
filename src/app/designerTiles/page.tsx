"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRight, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/store/hooks";
import { Category } from "@/store/categories";

export default function DesignerTile() {
  const categories = useAppSelector((state) => state.categories.categories);
  const { push } = useRouter();

  const [tiles, setTiles] = useState<Category[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !categories?.length) return;

    // ✅ Find the "Trending Designer Tiles" category
    const designerCategory = categories.find(
      (cat) => cat.name?.toLowerCase() === "trending designer tiles"
    );

    if (!designerCategory || !designerCategory.children?.length) return;

    const designerChildren = designerCategory.children;

    // ✅ Responsive slicing
    const handleResize = () => {
      const width = window.innerWidth;
      if (width < 768) setTiles(designerChildren.slice(0, 4));
      else if (width >= 768 && width < 1025)
        setTiles(designerChildren.slice(0, 8));
      else setTiles(designerChildren.slice(0, 9));
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [categories, mounted]);

  if (!mounted) return null;

  const handleProductList = (id: number) => {
    push(`/ProductList?id=${id}`);
  };

  return (
    <section className="px-5 md:mx-5 lg:mx-20 py-10 md:px-10 bg-destructive-foreground relative rounded-lg">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="md:text-2xl font-serif lg:text-3xl text-xl font-bold">
            Trending Designer Tiles
          </h2>
          <p className="text-muted-foreground font-sans text-md mb-2 mt-2 hidden md:block">
            Discover trending designer tiles that add beauty, sophistication, and a fresh look to your home interiors.
          </p>
        </div>

        {/* Desktop View All */}
        <Button
          variant="outline"
          onClick={() => push("/designerTiles/viewAllDesignerTiles")}
          className="text-sm mt-2 cursor-pointer border border-muted-foreground bg-white hidden md:block"
        >
          <div className="flex items-center gap-2">
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </Button>

        {/* Mobile Chevron */}
        <Button
          variant="outline"
          onClick={() => push("/designerTiles/viewAllDesignerTiles")}
          className="text-sm mt-2 cursor-pointer block md:hidden border border-muted-foreground bg-white"
        >
          <ChevronRight className="text-black" />
        </Button>
      </div>

      {/* ✅ Corrected grid (no `.children`) */}
      <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 md:gap-4">
        {tiles.map((tile, i) => (
          <Card
            className="p-2 cursor-pointer hover:shadow-lg transition"
            key={i}
            onClick={() => handleProductList(tile.id)}
          >
            <div className="relative group rounded-lg overflow-hidden shadow-md">
              <img
                src={tile.primary_photo || "/tile.png"}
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
    </section>
  );
}
