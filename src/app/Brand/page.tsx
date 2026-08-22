"use client";

import React, { useEffect, useMemo, useState } from "react";
import Slider from "react-slick";
import Image from "next/image";

type Viewport = "mobile" | "tablet" | "desktop";

type Brand = {
  primary_photo: string;
  name?: string;
};

const Brands = ({ brands }: { brands: Brand[] }) => {
  const [viewport, setViewport] = useState<Viewport>("desktop");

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
    const clamp = (count: number) => Math.max(1, Math.min(count, brands?.length || 1));
    if (viewport === "desktop") return clamp(6);
    if (viewport === "tablet") return clamp(4);
    return clamp(2);
  }, [viewport, brands?.length]);

  const settings = useMemo(
    () => ({
      dots: false,
      infinite: brands?.length > slidesToShow,
      speed: 3000,
      slidesToShow,
      slidesToScroll: 1,
      arrows: false,
      autoplay: true,
      autoplaySpeed: 2000,
      cssEase: "linear",
      swipeToSlide: true,
    }),
    [brands?.length, slidesToShow]
  );

  return (
    <section id="brands" className="px-5 md:px-5 lg:px-20 py-10 bg-white">
      <div className="text-center mb-10">
        <h2
          className="font-serif text-[#1C1C1C]"
          style={{
            fontSize: '34px',
            fontWeight: 700,
            lineHeight: '125%',
            letterSpacing: '0px',
          }}
        >
          Our Brands
        </h2>
      </div>

      <Slider {...settings} className="brand-slider-container">
        {brands?.map((logo, i) => (
          <div key={i} className="px-3 outline-none">
            <div className="border border-[#E5E7EB] rounded-[15px] flex items-center justify-center h-[90px] md:h-[110px] bg-white transition-all hover:shadow-sm">
              <div className="relative w-full h-full p-4 flex items-center justify-center">
                <img
                  src={logo.primary_photo}
                  alt={logo.name ?? `Brand ${i}`}
                  className="max-h-full max-w-full object-contain"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        ))}
      </Slider>

      <style jsx global>{`
        .brand-slider-container .slick-track {
          display: flex !important;
          align-items: center !important;
        }
      `}</style>
    </section>
  );
};

export default Brands;