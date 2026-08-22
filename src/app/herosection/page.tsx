"use client";
import React, { useState, useEffect } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination, Autoplay } from "swiper/modules";
import Image from "next/image";
import Link from "next/link";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { Package } from "lucide-react";
// removed unused axios and Button imports
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MakeToOrderForm } from "./makeorder";

type HeroSlide = {
  id: string | number;
  image: string;
  title?: string;
  sub_title?: string;
  button_url?: string;
  type?: string;
};

type HeroSectionProps = {
  homePageData: HeroSlide[];
};
const HeroSection: React.FC<HeroSectionProps> = ({
  homePageData,
}) => {
  const [open, setOpen] = useState(false);
  const [deviceType, setDeviceType] = useState<"desktop" | "mobile">("desktop");
  const [filteredBanners, setFilteredBanners] = useState<HeroSlide[]>([]);

  // Detect device type and filter banners
  useEffect(() => {
    const detectDeviceType = () => {
      if (typeof window !== "undefined") {
        // Check window width for responsive detection
        const isMobile = window.innerWidth < 768; // md breakpoint
        setDeviceType(isMobile ? "mobile" : "desktop");
      }
    };

    // Initial detection
    detectDeviceType();

    // Listen for window resize
    window.addEventListener("resize", detectDeviceType);

    return () => {
      window.removeEventListener("resize", detectDeviceType);
    };
  }, []);

  // Filter banners based on device type
  useEffect(() => {
    if (homePageData && homePageData.length > 0) {

      setFilteredBanners(homePageData);
    }
  }, [homePageData, deviceType]);

  return (
    <>
      <div className="w-full overflow-hidden">
        {/** Filtered banners based on device type (desktop/mobile) */}
        {filteredBanners && filteredBanners.length > 0 ? (
          <Swiper
            key={`filtered-${filteredBanners?.length}-${deviceType}`}
            modules={[Navigation, Pagination, Autoplay]}
            spaceBetween={0}
            slidesPerView={1}
            navigation
            pagination={{ clickable: true }}
            autoplay={{ delay: 3000, disableOnInteraction: false, pauseOnMouseEnter: true }}
            loop={filteredBanners.length > 1}
            className="w-full"
          >
            {filteredBanners.map((src: HeroSlide) => (
              <SwiperSlide key={src.id}>
                <div className="relative w-full aspect-[16/10] md:h-[484px]">
                  {src.button_url && src.button_url !== "undefined" ? (
                    <Link href={src.button_url}>
                      <img
                        src={src.image}
                        loading="lazy"
                        alt={src.title || src.sub_title || "Hero slide"}
                        className="w-full h-full object-cover md:object-cover cursor-pointer"
                      />
                    </Link>
                  ) : (
                    <img
                      src={src.image}

                      alt={src.title || src.sub_title || "Hero slide"}
                      className="w-full h-full object-fill md:object-cover pointer-events-none"
                    />
                  )}
                  <button onClick={() => setOpen(true)}
                    className="hidden md:flex uppercase px-7 py-3 bg-primary text-primary-foreground rounded-3xl font-medium text-md hover:bg-primary/90 transition absolute z-20 items-center gap-2 cursor-pointer"
                    style={{ right: "5%", bottom: "10%" }}
                  >
                    <Package />
                    Make Order
                  </button>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        ) : (
          // Fallback: show all banners if no filtered banners found
          homePageData && homePageData.length > 0 && (
            <Swiper
              key={`fallback-${homePageData?.length}-${deviceType}`}
              modules={[Navigation, Pagination, Autoplay]}
              spaceBetween={0}
              slidesPerView={1}
              navigation
              pagination={{ clickable: true }}
              autoplay={{ delay: 3000, disableOnInteraction: false, pauseOnMouseEnter: true }}
              loop={homePageData.length > 1}
              className="w-full"
            >
              {homePageData.map((src: HeroSlide) => (
                <SwiperSlide key={src.id}>
                  <div className="relative w-full aspect-[16/10] md:h-[484px]">
                    {src.button_url && src.button_url !== "undefined" ? (
                      <Link href={src.button_url}>
                        <img
                          src={src.image}
                          alt={src.title || src.sub_title || "Hero slide"}
                          className="w-full h-full object-cover md:object-contain bg-gray-50 cursor-pointer"
                        />
                      </Link>
                    ) : (
                      <img
                        src={src.image}
                        alt={src.title || src.sub_title || "Hero slide"}
                        className="w-full h-full object-cover md:object-contain bg-gray-50 pointer-events-none"
                      />
                    )}
                    <button onClick={() => setOpen(true)}
                      className="hidden md:flex uppercase px-7 py-3 bg-primary text-primary-foreground rounded-3xl font-medium text-md hover:bg-primary/90 transition absolute z-20 items-center gap-2 cursor-pointer"
                      style={{ right: "5%", bottom: "10%" }}
                    >
                      <Package />
                      Make Order
                    </button>
                  </div>
                </SwiperSlide>
              ))}
            </Swiper>
          )
        )}

        <style jsx global>{`
          .swiper-button-next,
          .swiper-button-prev {
            width: 52px;
            height: 52px;
            border-radius: 6px;
            border: 2px solid #d2d7db;
            background: #fff;
            color: #000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 12px;
            opacity: 1;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
            z-index: 10;
            cursor: pointer;
          }
          /* Hide pagination bullets by default (desktop) */
          .swiper-pagination {
            display: none !important;
          }
          /* Hide navigation arrows on small screens; keep dots */
          @media (max-width: 767px) {
            .swiper-button-next,
            .swiper-button-prev {
              display: none !important;
            }
            .swiper-pagination {
              display: block !important;
              bottom: 0px !important;
            }
          }
          /* Pagination dot styles */
          .swiper-pagination-bullet {
            background: #9aa3ab;
            opacity: 1;
          }
          .swiper-pagination-bullet-active {
            background: #111827;
          }
          /* Force next button inside */
          .swiper-button-next {
            right: 3% !important;
            left: auto !important; /* reset Swiper default */
          }

          /* Force prev button inside */
          .swiper-button-prev {
            left: 3% !important;
            right: auto !important; /* reset Swiper default */
          }
          .swiper-button-next:after,
          .swiper-button-prev:after {
            color: #000;
            font-size: 14px;
            font-weight: bold;
          }
        `}</style>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>


        {/* Popup content */}
        <DialogContent className="max-w-3xl sm:max-w-3xl w-full p-0 bg-white rounded-xl shadow-lg h-[500px] overflow-hidden overflow-y-auto no-scrollbar">
          <DialogHeader className="p-5 border-b">
            <DialogTitle className="text-lg font-semibold">Make To Order</DialogTitle>
          </DialogHeader>

          {/* Form Component */}
          <div className="">
            <MakeToOrderForm openDialog={() => setOpen(false)} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default HeroSection;