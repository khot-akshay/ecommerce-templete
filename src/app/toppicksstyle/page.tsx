"use client"
import { Card } from "@/components/ui/card"
import { useAppSelector } from "@/store/hooks";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function TopPicks() {
  const categories = useAppSelector(state => state.categories.categories);
  const { push } = useRouter()

  // ✅ Client-only state
  const [tilesToShow, setTilesToShow] = useState<Category[]>([]);

  // ✅ Track if mounted to avoid SSR mismatch
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true); // mark as mounted
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const handleResize = () => {
      const width = window.innerWidth;
      if (width < 768) setTilesToShow(categories.slice(0, 8));
      else if (width >= 768 && width < 1025) setTilesToShow(categories.slice(0, 8));
      else setTilesToShow(categories.slice(0, 9));
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [categories, mounted]);
  // ✅ Don't render until client
  if (!mounted) return null;
  const handleproductlist = (id) => {

    push(`/ProductList?id=${id}`)
  }

  return (
    <section id="categories" className="w-full py-                                                                               40 py-2 md:px-5 lg:px-20 bg-primaryForeground">
      <div className="text-center mb-8">
        <h2 className="md:text-2xl font-serif lg:text-3xl text-xl font-bold">Top Picks For You</h2>
        <p className="text-muted-foreground text-md mb-2 mt-2 font-sans">
          Discover our handpicked selection of tiles and sanitaryware.
        </p>
      </div>

      <div className="px-4">
        <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {tilesToShow.map((item, i) => (
            <div key={item.id} className="flex flex-col items-center">
              <Card
                onClick={() => handleproductlist(item?.id)}
                className="overflow-hidden cursor-pointer w-[106px] h-[109px] sm:w-40 sm:h-40 md:w-53 md:h-50 rounded-md sm:w-full md:h-48 md:rounded-xl py-0"
              >
                <img
                  src={item.primary_photo}
                  alt=""
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-120"
                />
              </Card>
              <div className="mt-2 text-center text-sans text-black text-sm md:text-base font-sans truncate w-full">
                {item.name}
              </div>
            </div>
          ))}

          {tilesToShow.length > 7 && (
            <div onClick={() => push("/toppicksstyle/viewtopicksstyle")} className="flex flex-col items-center">
              <Card className="flex items-center justify-center w-[106px] h-[109px] sm:w-full sm:h-40 md:w-53 md:h-50 rounded-md md:rounded-xl cursor-pointer bg-primary text-white font-bold text-sm md:text-lg hover:bg-primary transition shadow-md hover:shadow-lg">
                SHOP ALL
              </Card>
              <div className="mt-2 text-center text-black text-sm md:text-base font-medium  hover:scale-105">
                All Categories
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
