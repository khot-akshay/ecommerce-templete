"use client";
import { MoveRight,PhoneCall  } from "lucide-react";
import Image from "next/image";
import ShowroomInfo from "./showroomInfo";
import WhyChooseBuildmart from "./whychoosebuilmart";
import ShowroomGallery from "./showroomgallary";
import ValueSection from "../values/page";
import CustomerReviews from "../reviews/page";
import { useEffect, useState } from "react";
import axiosInstance from "@/config/service/axios";
import ContactSection from "./contactus/page";
import Brands from "../Brand/page";

export default function VisitStore() {
   const [brands, setBrands] = useState([]);

  const fetchData = (type: string) => {
    axiosInstance
      .get(`/v1/home-page/get-home-page?type=${type}`)
      .then((response) => {
        if (response.data.success) {
         
          setBrands(response.data.data.brands); 
        }
      })
      .catch((error) => {
        console.error(error);
      });
  };

  useEffect (() => {
    fetchData("home");
  }, []);

  return (
    <>
  <section className="w-full bg-primary-foreground">
  {/* Background Image with Overlay */}
  <div className="relative overflow-hidden w-full h-[320px] md:h-[400px] lg:h-[500px]">
    <img
      src="/visitstore/Frame.png"
      alt="Store 1"
      className="absolute inset-0 w-full h-full object-cover"
    />

    {/* Overlay Content */}
    <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent flex items-center">
      <div className="max-w-xl text-white ml-6 md:ml-16 lg:ml-24 px-4">
        <h2 className="text-3xl md:text-5xl lg:text-6xl font-serif font-bold italic leading-tight mb-2 md:mb-4">
          Design Your Space with <span className="text-primary italic">Quality Tiles</span> 
        </h2>
        <p className="max-w-lg font-sans text-sm md:text-lg lg:text-xl font-medium opacity-90 mb-4">
          Discover premium tiles, sanitaryware, and accessories that blend elegance with durability.
        </p>
        <div className="w-16 md:w-24 border-t-2 border-primary mb-6 md:mb-8"></div>
        <div className="flex flex-col sm:flex-row gap-3 md:gap-4 mt-2">
          <a href="tel:+919740992204" className="w-full sm:w-auto">
            <button className="w-full uppercase cursor-pointer px-4 md:px-8 py-2.5 md:py-3 bg-white text-gray-800 font-bold rounded-lg text-xs md:text-sm lg:text-base hover:bg-primary hover:text-white transition-all flex items-center justify-center gap-2 shadow-lg">
              <PhoneCall size={18} className="hidden md:block" />
              +91 9740992204
            </button>
          </a>
          
          <button className="w-full sm:w-auto uppercase cursor-pointer px-4 md:px-8 py-2.5 md:py-3 bg-primary text-white font-bold rounded-lg text-xs md:text-sm lg:text-base hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-lg">
            Request Call Back 
            <MoveRight size={18} className="hidden md:block" />
          </button>
        </div>
      </div>
    </div>
  </div>
</section>
{/* <section > */}
<ShowroomInfo/>
<WhyChooseBuildmart/>
<ShowroomGallery/>
<ValueSection/>
<Brands brands={brands} />
<CustomerReviews/>
<ContactSection/>
{/* </section> */}
</>

  );
}
