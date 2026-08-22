"use client";

import React, { useRef, useState, useEffect, useMemo, useCallback } from "react";
import Slider from "react-slick";
import { Star, ChevronLeft, ChevronRight } from "lucide-react";
import * as Avatar from "@radix-ui/react-avatar";
import { Separator } from "@radix-ui/react-dropdown-menu";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import axiosInstance from "@/config/service/axios";

type Review = {
  avatar?: string | null;
  customer_first_name: string;
  customer_last_name?: string;
  location?: string;
  rating: number;
  feedback: string;
};

export default function CustomerReviews() {
  const sliderRef = useRef<Slider | null>(null);

  // sliderKey forces re-mount / re-initialization of Slider after data changes
  const [sliderKey, setSliderKey] = useState(0);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [viewport, setViewport] = useState<"mobile" | "tablet" | "desktop">("mobile");

  useEffect(() => {
    const determineViewport = () => {
      const width = window.innerWidth;
      if (width >= 1024) {
        setViewport("desktop");
      } else if (width >= 640) {
        setViewport("tablet");
      } else {
        setViewport("mobile");
      }
    };

    determineViewport();
    window.addEventListener("resize", determineViewport);
    return () => window.removeEventListener("resize", determineViewport);
  }, []);

  const slidesToShow = useMemo(() => {
    const clamp = (count: number) => Math.max(1, Math.min(count, reviews.length || 1));
    if (viewport === "desktop") return clamp(3);
    if (viewport === "tablet") return clamp(2);
    return clamp(1);
  }, [viewport, reviews.length]);

  const settings = useMemo(
    () => ({
      dots: false,
      arrows: false,
      infinite: reviews.length > slidesToShow,
      speed: 500,
      adaptiveHeight: true,
      slidesToShow,
      slidesToScroll: 1,
      cssEase: "linear",
    }),
    [reviews.length, slidesToShow]
  );


  const fetchData = async () => {
    try {
      const response = await axiosInstance.get("/v1/ratings/latest-reviews");
      if (response?.data?.success) {
        const fetched: Review[] = response.data.data.reviews || [];
        setReviews(fetched);

        // Cause slider to remount and recalc width after data is set
        // using a key based on length (or timestamp)
        setSliderKey((k) => k + 1);

        // small timeout to allow DOM paint, then trigger a window resize and reset to first slide
        setTimeout(() => {
          // force Slick to recalculate sizes
          window.dispatchEvent(new Event("resize"));
          sliderRef.current?.slickGoTo(0);
        }, 50);
      } else {
        setReviews([]);
      }
    } catch (err) {
      console.error(err);
      setReviews([]);
    }
  };

  useEffect(() => {
    fetchData();
    // Recalculate on orientation change (mobile rotate)
    const onOrient = () => {
      setTimeout(() => {
        window.dispatchEvent(new Event("resize"));
      }, 50);
    };
    window.addEventListener("orientationchange", onOrient);
    return () => window.removeEventListener("orientationchange", onOrient);
  }, []);

  const handleSliderRef = useCallback((instance: Slider | null) => {
    sliderRef.current = instance;
  }, []);

  return (
    <section className="mx-4 md:mx-5 lg:mx-20 py-10 bg-destructive-foreground rounded-lg">
      <div className="px-3 md:px-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
          <div>
            <h2 className="md:text-2xl font-serif lg:text-3xl text-xl font-bold">Customer Reviews</h2>
            <p className="text-muted-foreground font-sans text-xs sm:text-md mb-2 mt-2">
              Shop trusted tiles with the best customer reviews.
            </p>
          </div>

          <div className="hidden sm:flex flex-row gap-2">
            <button
              onClick={() => sliderRef.current?.slickPrev()}
              className="bg-white hover:bg-primary text-foreground hover:text-white px-3 py-1 rounded shadow flex items-center gap-1 border border-border hover:border-primary transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-6 text-foreground hover:text-white transition-colors cursor-pointer" />
            </button>

            <button
              onClick={() => sliderRef.current?.slickNext()}
              className="bg-white hover:bg-primary text-foreground hover:text-white px-3 py-1 rounded shadow flex items-center gap-1 border border-border hover:border-primary transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-6 text-foreground hover:text-white transition-colors cursor-pointer" />
            </button>
          </div>
        </div>

        <div className="slider-container">
          {/* key forces re-init after reviews load */}
          <Slider key={sliderKey} ref={handleSliderRef} {...settings} className="w-full">
            {reviews.length === 0 ? (
              // Fallback slide(s) while empty
              <div className="w-full px-2">
                <div className="w-full bg-white border-2 border-primary rounded-lg p-5 shadow">
                  <p className="text-center">No reviews available</p>
                </div>
              </div>
            ) : (
              reviews.map((r, i) => (
                <div key={i} className="w-full px-2">
                  <div className="w-full bg-white border-2 border-primary rounded-lg p-4 md:p-5 lg:p-6 shadow h-full flex flex-col justify-between">
                    <div className="flex items-center mb-3 gap-3">
                      <Avatar.Root className="w-10 h-10 rounded-full overflow-hidden bg-muted">
                        {r.avatar ? (
                          <Avatar.Image src={r.avatar} alt={r.customer_first_name} className="w-full h-full object-cover" />
                        ) : (
                          <Avatar.Fallback className="w-full h-full flex items-center justify-center bg-muted text-muted-foreground">
                            {r.customer_first_name?.charAt(0)?.toUpperCase() ?? "?"}
                          </Avatar.Fallback>
                        )}
                      </Avatar.Root>

                      <div>
                        <p className="font-semibold">
                          {r.customer_first_name} {r.customer_last_name ?? ""}
                        </p>
                        <p className="text-sm text-gray-500">{r.location}</p>
                      </div>
                    </div>

                    <Separator className="bg-[#cdd6ea] h-px w-full mt-auto mb-auto" />

                    <div className="flex items-center mb-3 mt-3">
                      {Array.from({ length: Math.max(0, Math.floor(r.rating || 0)) }).map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-primary text-primary" />
                      ))}
                    </div>

                    <div className="h-[150px] overflow-y-scroll no-scrollbar">
                      <p className="text-foreground font-mono md:text-lg text-sm mb-3">{r.feedback}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </Slider>
        </div>
      </div>
    </section>
  );
}
