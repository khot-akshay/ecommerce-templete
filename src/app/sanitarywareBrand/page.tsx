"use client";

import { useRouter } from "next/navigation";
import Slider from "react-slick";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";

type SanitaryBrand = {
  id: string | number;
  primary_photo: string;
  name?: string;
};

type BrandsProps = {
  brands: SanitaryBrand[];
};

type Viewport = "mobile" | "tablet" | "desktop";

const SanitarywareBrands: React.FC<BrandsProps> = ({ brands }) => {
  const { push } = useRouter();
  const sliderRef = useRef<Slider | null>(null);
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

  const handleClickGoSanataryware = (id: SanitaryBrand["id"]) => {
    push(`/ProductList?id=${id}`);
  };

  return (
    <section className="px-5 md:px-5 lg:px-20 py-5">
      <h2 className="text-2xl font-semibold mb-6 text-center">Explore Popular Sanitaryware Brands</h2>

      <Slider ref={sliderRef} {...settings}>
        {brands?.map((logo, i) => (
          <div key={logo.id ?? i} className="px-2 cursor-pointer" onClick={() => handleClickGoSanataryware(logo.id)}>
            <div className="border border-border p-4 rounded-md flex items-center justify-center h-20">
              <img
                src={logo.primary_photo}
                alt={logo.name ?? `Brand ${i}`}
                width={160}
                height={64}
                className="h-auto w-auto max-h-12 md:max-h-16 object-contain"
              />
            </div>
          </div>
        ))}
      </Slider>
    </section>
  );
};

export default SanitarywareBrands;
