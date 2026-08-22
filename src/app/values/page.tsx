"use client";

import { Truck, ThumbsUp, Store, Award } from "lucide-react";

const stats = [
  {
    icon: Store,
    value: "18000+",
    label: "Tiles, sanitaryware & accessories",
  },
  {
    icon: ThumbsUp,
    value: "10 Lakh+",
    label: "Satisfied Customers Across India",
  },
  {
    icon: Truck,
    value: "350+",
    label: "Delivery Centers For Fast Service",
  },
  {
    icon: Award,
    value: "Low Price",
    label: "Guaranteed Tiles at Lowest Prices",
  },
];

export default function ValueSection({ px = "px-5 md:px-20" }) {
  return (
    <section className={`py-10 ${px} bg-white`}>
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          const isLast = idx === stats.length - 1;
          return (
            <div
              key={idx}
              className={`flex flex-row gap-3 text-center md:text-left ${
                idx % 2 === 0 ? "border-r border-gray-300 pr-4" : ""
              } ${
                !isLast ? "md:border-r md:border-gray-300 md:pr-6" : ""
              }`}
            >
              <div className="text-primary flex justify-center">
                <Icon className="w-10  h-10 stroke-[1.5]" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="font-bold text-sm md:text-2xl font-momo text-foreground">{stat.value}</p>
                <p className="text-muted-foreground text-sm md:text-lg font-sans leading-tight">{stat.label}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
