"use client";

import Image from "next/image";

const MOBILE_IMAGES = [
    { src: "/shoroom/shoroom1.png", alt: "showroom 1" },
    { src: "/shoroom/shoroom2.png", alt: "showroom 2" },
    { src: "/shoroom/shoroom3.png", alt: "showroom 3" },
    { src: "/shoroom/shoroom4.png", alt: "showroom 4" },
    { src: "/shoroom/shoroom5.png", alt: "showroom 5" },
    { src: "/shoroom/shoroom1.png", alt: "showroom 6" },
    { src: "/shoroom/shoroom2.png", alt: "showroom 7" },
    { src: "/shoroom/shoroom3.png", alt: "showroom 8" },
];

const DESKTOP_ROWS = [
    [
        {
            span: "col-span-12 md:col-span-6",
            height: "h-[200px] lg:h-[350px]",
            src: "/shoroom/shoroom1.png",
            alt: "showroom hero 1",
        },
        {
            span: "col-span-6 md:col-span-3",
            height: "h-[100px] lg:h-[350px]",
            src: "/shoroom/shoroom2.png",
            alt: "showroom detail 1",
        },
        {
            span: "col-span-6 md:col-span-3",
            height: "h-[100px] lg:h-[350px]",
            src: "/shoroom/shoroom3.png",
            alt: "showroom detail 2",
        },
    ],
    [
        {
            span: "col-span-6 md:col-span-3",
            height: "h-[100px] lg:h-[350px]",
            src: "/shoroom/shoroom2.png",
            alt: "showroom detail 3",
        },
        {
            span: "col-span-12 md:col-span-6",
            height: "h-[200px] lg:h-[350px]",
            src: "/shoroom/shoroom1.png",
            alt: "showroom hero 2",
        },
        {
            span: "col-span-6 md:col-span-3",
            height: "h-[100px] lg:h-[350px]",
            src: "/shoroom/shoroom3.png",
            alt: "showroom detail 4",
        },
    ],
    [
        {
            span: "col-span-6 md:col-span-3",
            height: "h-[100px] lg:h-[350px]",
            src: "/shoroom/shoroom2.png",
            alt: "showroom detail 5",
        },
        {
            span: "col-span-6 md:col-span-3",
            height: "h-[100px] lg:h-[350px]",
            src: "/shoroom/shoroom3.png",
            alt: "showroom detail 6",
        },
        {
            span: "col-span-12 md:col-span-6",
            height: "h-[200px] lg:h-[350px]",
            src: "/shoroom/shoroom1.png",
            alt: "showroom hero 3",
        },
    ],
];

export default function ShowroomGallery() {
    return (
        <section className="w-full py-10 px-4 md:px-10 lg:px-20 bg-white">
            <h2 className="text-center text-2xl md:text-3xl font-serif font-bold mb-10 text-[#1F2A37]">
                Inside Our Showroom
            </h2>

            {/* Mobile View - 2 Column Grid Layout */}
            <div className="grid grid-cols-2 gap-3 md:hidden">
                {MOBILE_IMAGES.map((image, idx) => (
                    <div key={idx} className="relative w-full h-[200px] rounded-2xl overflow-hidden shadow-sm">
                        <img
                            src={image.src}
                            alt={image.alt}
                            className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                        />
                    </div>
                ))}
            </div>

            {/* Desktop View - Premium Masonry-like Grid */}
            <div className="hidden md:block">
                {DESKTOP_ROWS.map((row, rowIndex) => (
                    <div key={rowIndex} className="grid grid-cols-12 gap-4 mb-4 last:mb-0">
                        {row.map((column, colIndex) => (
                            <div key={`${column.alt}-${colIndex}`} className={column.span}>
                                <div className={`relative w-full ${column.height} rounded-2xl overflow-hidden shadow-sm group`}>
                                    <img
                                        src={column.src}
                                        alt={column.alt}
                                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                    />
                                    <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors duration-300" />
                                </div>
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        </section>
    );
}
