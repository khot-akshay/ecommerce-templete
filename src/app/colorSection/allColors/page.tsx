"use client";

import PageSkeleton from "@/components/skeletons/PageSkeleton";
import axiosInstance from "@/config/service/axios";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// kept for initial shape; API-driven rendering below
const colors: string[] = [];

type ColourItem = { id: number; attribute_id: number; value: string; colour_code: string };
export default function Colors() {
  const [colorToshow, setcolors] = useState<ColourItem[]>([]);
  const [isLoading,setIsLoading]=useState(false);
  const [colorsData,setColorsData]=useState<ColourItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>("");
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
  const { push } = useRouter();

  return (
    <>
      {isLoading && <PageSkeleton />}
      {!isLoading && (
        <section className="px-5 md:px-5 lg:px-20 py-5">
       <div className="flex justify-center items-center mb-6">
        <div className="text-center">
          <h2 className="md:text-2xl font-serif lg:text-3xl text-xl font-bold">
            Shop By Colors
          </h2>
          <p className="text-muted-foreground font-sans text-md mb-2 mt-2 hidden md:block">
            Choose from a vibrant selection of colors to give every space a
            personalized, stylish look.
          </p>
        </div>
       
      </div>

      {/* Responsive grid layout */}
      {/* {isLoading && (
        <div className="text-sm text-gray-500">Loading colors…</div>
      )} */}
      {/* {!isLoading && errorMsg && (
        <div className="text-sm text-red-600 mb-3">{errorMsg}</div>
      )} */}
      <div className="grid grid-cols-6 sm:grid-cols-3 md:grid-cols-6 lg:grid-cols-9 gap-4">
        {colorToshow.map((c: ColourItem, index: number) => (
          <div key={index} className="flex flex-col items-center gap-1">
            <div
              className={`w-[70px] h-[70px] sm:w-[85px] sm:h-[85px] md:w-[100px] md:h-[100px] lg:w-[100px] lg:h-[100px] rounded-full border border-border cursor-pointer`}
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
            {/* <span className="text-[10px] sm:text-xs text-gray-700" title={c?.value}>
              {c?.value}
            </span> */}
          </div>
        ))}
      </div>
    </section>
      )}
    </>
  );
}
