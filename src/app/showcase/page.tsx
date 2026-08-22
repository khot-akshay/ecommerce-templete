"use client";
import { useState } from "react";
import Image from "next/image";
import { Move, MoveRight } from "lucide-react";

export default function BathroomShowcase() {
    const [active, setActive] = useState(null);

    // All labels + card data in one place
    const items = [
        {
            id: "toilets",
            title: "Toilets",
            price: "₹3000 onwards",
            image: "/showcase/Frame 46.png",
            position: "left-[10%] bottom-[30%]",
            cardPos: "top-[-120px] left-10",
            labelAlign: "left",

        },
        {
            id: "tiles",
            title: "Ceramic Tiles",
            price: "₹50/Sq. Ft.",
            image: "/showcase/Frame 46.png",
            position: "left-[29%] top-[46%]",
            cardPos: "top-[-150px] left-10",
            labelAlign: "right",
        },
        {
            id: "tubs",
            title: "Bath Tubs",
            price: "₹20,000",
            image: "/showcase/Frame 46.png",
            position: "left-[50%] bottom-[25%]",
            cardPos: "top-[-160px] left-[-40px]",
            labelAlign: "vertical-bottom"         },
        {
            id: "basins",
            title: "Wash Basins",
            price: "₹2,000",
            image: "/showcase/Frame 46.png",
            position: "right-[22%] top-[50%]",
            cardPos: "top-[-150px] right-10",
            labelAlign: "right",

        },
        {
            id: "accessories",
            title: "Bath Accessories",
            price: "₹500",
            image: "/showcase/Frame 46.png",
            position: "right-[15%] top-[25%]",
            cardPos: "top-[-140px] right-10",
            labelAlign: "right",

        },
    ];

    return (
        <section className="hidden xl:block relative w-full py-10 md:px-5 lg:px-20 bg-primaryForeground">
            {/* Background Image Wrapper */}
            <div className="relative w-full">
                <img
                    src="/showcase/showcaseimage.png"
                    alt="Bathroom Showcase"
                    width={1280}
                    height={500}
                    className="w-full h-auto rounded-lg"
                />

                {/* White Gradient Overlay */}
                <div className="absolute inset-0 rounded-lg bg-[linear-gradient(360deg,rgba(255,255,255,0)_84.23%,#ffffff_100%)] pointer-events-none" />

                {/* Labels + Cards */}
                {items.map((item) => (
                    <div
                        key={item.id}
                        className={`absolute ${item.position} group`}
                        onMouseEnter={() => setActive(item.id)}
                        onMouseLeave={() => setActive(null)}
                    >
                        {/* Label */}
                        <div  className={`
                                flex items-center cursor-pointer
                                ${item.labelAlign === "vertical-top" ? "flex-col gap-2" : ""}
                                ${item.labelAlign === "vertical-bottom" ? "flex-col-reverse gap-2" : ""}
                                ${item.labelAlign === "left" ? "flex-row gap-2" : ""}
                                ${item.labelAlign === "right" ? "flex-row-reverse gap-2" : ""}
                            `}>
                            <div  className={`
                                ${item.labelAlign === "vertical-top" || item.labelAlign === "vertical-bottom"
                                    ? "h-8 border-l-2"
                                    : ""}
                                ${item.labelAlign === "left" || item.labelAlign === "right"
                                    ? "w-12 border-t-2"
                                    : ""}
                                border-black
                                `}></div>
                            <span className="text-sm font-medium bg-white px-2 py-1 rounded shadow">
                                {item.title}
                            </span>
                        </div>

                        {/* Hover Card */}
                        {active === item.id && (
                            <div
                                className={`absolute ${item.cardPos} w-56 bg-white rounded-xl shadow-lg p-3 z-50`}
                            >
                                <img
                                    src={item.image}
                                    alt={item.title}
                                    width={200}
                                    height={120}
                                    className="rounded-md"
                                />
                                <h3 className="mt-2 text-sm font-mono font-semibold">{item.title}</h3>
                                <p className="text-xs font-mono text-gray-500">
                                    Starting from <span className="font-bold text-sm text-black"> {item.price}</span>
                                </p>
                                <button className="flex items-center font-mono cursor-pointer gap-2 mt-2 px-2 bg-primary text-white py-1 rounded">
                                    Shop Now
                                    <MoveRight  />
                                </button>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {/* CTA Box */}
            <div className="absolute top-26 left-40 h-[176px] w-[300px]">
                <div className="flex text-center gap-2 bg-primary text-white py-1 px-2 rounded-t-lg shadow-lg">
                    <p className="text-lg p-4 font-semibold font-mono">
                        Easy picks for every space of your home
                    </p>
                </div>
                <button className="w-full px-7 py-2 bg-gray-100 font-semibold rounded-b-lg hover:bg-gray-200">
                    Shop Now
                </button>
            </div>
        </section>

    );
}
