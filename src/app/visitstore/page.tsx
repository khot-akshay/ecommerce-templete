"use client";
import { MoveRight } from "lucide-react";
import Image from "next/image";

export default function VisitStore() {
  return (
    <section className="w-full py-5 px-5 lg:px-20 bg-primaryForeground">
      {/* Background Image with Overlay */}
      <div className="relative overflow-hidden rounded-lg w-full h-40 md:h-80">
        <img
          src="/visitstore/Frame.png"
          alt="Store 1" 
          className="object-cover"
        />

        {/* Overlay Content */}
        <div className=" absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-transparent flex items-center">
          <div className="max-w-md text-white ml-6 md:ml-18">
            <p className="font-sans text-sm  font-size:2 italic">FRESH DESIGNS</p>
            <h2 className="text-2xl sm:text-5xl font-serif font-bold md:mb-3 font-style: italic">
              Visit Our Stores
            </h2>
            <p className="font-sans text-sm md:text-xl font-medium ">
              Explore our premium collection in person.
            </p>
            <div className="w-[75px] border-t-[2.5px] border-primary my-1 mb-1  md:mb-5"></div>

            <a
              href="https://www.google.com/maps/place/Rathod+Build+Mart+Pvt.+Ltd./@13.0147136,77.5485842,17z/data=!3m2!4b1!5s0x3bae3d79e86c4a97:0x63ade13208558958!4m6!3m5!1s0x3bae3d6b6c5c9e51:0xb3b926f2c11e5439!8m2!3d13.0147136!4d77.5511591!16s%2Fg%2F1tx45gwc?entry=ttu&g_ep=EgoyMDI1MTEwMi4wIKXMDSoASAFQAw%3D%3D"
              target="_blank"
              rel="noopener noreferrer"
            >
              <button className="uppercase cursor-pointer md:mt-3 md:px-5 p-1 md:py-2 bg-primary text-white font-sans rounded text-xs md:text-xl hover:bg-primary/90 transition flex items-center gap-2">
                Locate Store
                <MoveRight className="hidden md:block" />
              </button>
            </a>

          </div>
        </div>
      </div>
    </section>

  );
}
