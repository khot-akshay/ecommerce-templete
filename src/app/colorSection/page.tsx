"use client";

import { Button } from "@/components/ui/button";
import axiosInstance from "@/config/service/axios";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PageSkeleton from "@/components/skeletons/PageSkeleton";

// kept for initial shape; API-driven rendering below

type ColourItem = { id: number; attribute_id: number; value: string; colour_code: string };
export default function Colors() {
  const [colorToshow, setcolors] = useState<ColourItem[]>([]);
  const [isLoading,setIsLoading]=useState(false);
  const [colorsData,setColorsData]=useState<ColourItem[]>([]);
  const [, setErrorMsg] = useState<string>("");
  const { push } = useRouter();
  const computeVisible = (all: unknown) => {
    const arr: ColourItem[] = Array.isArray(all) ? (all as ColourItem[]) : [];
    const width = typeof window !== "undefined" ? window.innerWidth : 1024;
    return arr;
  };
  useEffect(()=>{
    setIsLoading(true);
    axiosInstance
      .get(`/v1/home-page/get-all-colours`)
      .then((response) => {
        if (response.data.success) {
          // Try common shapes for arrays: data, data.rows, direct
          const raw = response?.data?.data?.data ?? response?.data?.rows ?? response?.data;
          const prod: ColourItem[] = Array.isArray(raw) ? raw : [];
          setColorsData(prod);
          setcolors(computeVisible(prod));
          setIsLoading(false)
          setErrorMsg(prod.length === 0 ? "No colors available." : "");
        } else {
          setIsLoading(false);
          setColorsData([])
          setErrorMsg(response?.data?.message || "Failed to load colors");
        }
      })
      .catch((err) => {
        console.error(err);
        setIsLoading(false);
        setErrorMsg("Failed to load colors. Check network/API.");
      });
  },[])

  useEffect(() => {
    const handleResize = () => {
      setcolors(computeVisible(colorsData));
    };

    handleResize(); // run on mount and when colorsData changes
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [colorsData]);

  return (
    <>
      {isLoading && <PageSkeleton />}
      {!isLoading && (
        <section className="px-5 md:px-5 lg:px-20 py-5">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="md:text-2xl font-serif lg:text-3xl text-xl font-bold">
            Shop By Colors
          </h2>
          <p className="text-muted-foreground font-sans text-md mb-2 mt-2 hidden md:block">
            Choose from a vibrant selection of colors to give every space a
            personalized, stylish look.
          </p>
        </div>
        <Button
          variant="outline"
          className="text-sm mt-2 cursor-pointer hidden md:flex border border-muted-foreground bg-transparent"
          onClick={() => push("/ProductList")}
        >
          <div className="flex items-center gap-2">
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </Button>
      </div>

      {/* Responsive grid layout */}
      {/* {isLoading && (
        <div className="text-sm text-gray-500">Loading colors…</div>
      )} */}
      {/* {!isLoading && errorMsg && (
        <div className="text-sm text-red-600 mb-3">{errorMsg}</div>
      )} */}
      <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-6 xl:grid-cols-9 gap-3 sm:gap-4 lg:gap-6 justify-items-center">
        {colorToshow.map((c: ColourItem, index: number) => (
          <div key={index} className="flex flex-col items-center">
            <div
              className="w-14 h-14 xxs:w-16 xxs:h-16 xs:w-20 xs:h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full border border-gray-200 cursor-pointer transition-transform hover:scale-110 shadow-sm"
              style={{ backgroundColor: c?.colour_code || "#e5e7eb" }}
              title={c?.value}
              onClick={() => {
                try {
                  if (typeof window !== "undefined") {
                    window.localStorage.setItem("preselectedColorId", String(c?.id ?? ""));
                  }
                } catch {}
                push(`/ProductList`);
              }}
            />
          </div>
        ))}
      </div>
    </section>
      )}
    </>
  );
}
