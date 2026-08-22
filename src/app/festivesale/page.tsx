"use client"
import React from "react";
import { MoveRight } from 'lucide-react';
import { ChevronRight } from 'lucide-react';
import Image from 'next/image'

const categories = [
  {
    title: "Marble Finish",
    type: "Tiles",
    discount: "UPTO 16% OFF",
    image: "/festivesale/Frame 53.png",
  },
  {
    title: "Wooden Finish",
    type: "Tiles",
    discount: "UPTO 60% OFF",
    image: "/festivesale/Frame 54.png",
  },
  {
    title: "Outdoor & Parking",
    type: "Tiles",
    discount: "UPTO 32% OFF",
    image: "/festivesale/Frame 56.png",
  },
  {
    title: "Luxury Showers",
    type: "Sanitaryware",
    discount: "UPTO 50% OFF",
    image: "/festivesale/Frame 57.png",
  },
  {
    title: "Wash Basins",
    type: "Sanitaryware",
    discount: "UPTO 20% OFF",
    image: "/festivesale/Frame 58.png",
  },
  {
    title: "Tile Accessories",
    type: "Sanitaryware",
    discount: "UPTO 16% OFF",
    image: "/festivesale/Frame 59.png",
  },
  {
    title: "Premium Faucets",
    type: "Sanitaryware",
    discount: "UPTO 62% OFF",
    image: "/festivesale/Frame 60.png",
  },
  {
    title: "Premium Faucetsssss",
    type: "Sanitarywaresssss",
    discount: "UPTO 62% OFF",
    image: "/festivesale/Frame 60.png",
  },
];

const FestiveSale = () => {
  return (
    <section className="w-full py-0 py-2 md:px-5 lg:px-20 ">

      <div className="bg-destructive-foreground py-10 px-6">
        <div className="flex md:hidden lg:hidden items-center justify-between mb-4 ">
          <p className="text-xl font-bold text-black">The Big Festive Sale</p>
          <span className="ml-2 p-2 bg-white border rounded">
            <ChevronRight className="text-black" />
          </span>
        </div>


        {/* Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {/* Header */}
          <div className=" hidden sm:block md:block  w-full h-[50%]">
            <div className="relative w-[230px] h-[146px]   rounded-[12px] overflow-hidden">
              <img
                src={'/festivesale/festivesale.png'}
                alt="Hero slide"
               
                sizes="100vw"
                className="object-cover"
              />
            </div>
            <p className="text-gray-600 mt-3 mb-3 font-mono">
              Explore stylish tiles crafted for every room in your home.
            </p>
            <div className="w-[75px] border-t-[2.5px] border-grey my-1"></div>

            <button className="mt-3 px-5 py-2 bg-primary text-white font-sans rounded  text-md hover:bg-primary/90 transition flex items-center gap-2">
              SHOP NOW
              <MoveRight />
            </button>

          </div>
          {categories.slice(0, 7).map((item, index) => (
            <div
              key={index}
              className={`relative rounded-[12px] overflow-hidden shadow-lg group cursor-pointer w-full h-[90%]
                ${index === 4
                  ? 'block md:block lg:block'            // 5th item: always visible on mobile + iPad, hide on iPad Pro if needed
                  : index === 5
                    ? 'block md:hidden lg:hidden xl:block' // 6th item: show on mobile + desktop (xl), hide on iPad
                    : index === 6
                      ? 'hidden xl:block'                     // 7th item: only desktop
                      : 'block'                               // first 4 items: always visible
                }
              `}>
              <img
                src={item.image}
                alt={item.title}
                className="w-full h-full object-cover rounded-[8px] sm:rounded-[12px]"

              />
              
              {/* Overlay text at bottom without background */}
              <div className="absolute top-3 left-3 text-white">
                <p className="font-bold lg:text-lg font-sans">{item.title}</p>
                <p className="text-xs font-sans">{item.type}</p>
                <div className="w-[52px] border-t-[2.5px] border-primary my-1"></div>
                <span className="text-sm font-semibold font-mono">{item.discount}</span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};

export default FestiveSale;
