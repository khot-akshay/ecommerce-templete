"use client";

import { ShoppingBag, Package, Headphones, Truck, ShieldCheck, MessageSquare, Home, BadgePercent } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: ShoppingBag,
    title: "Hassle-Free Shopping",
    desc: "Smooth online and in-store purchasing for your convenience.",
  },
  {
    icon: Package,
    title: "Best Quality Products",
    desc: "Premium tiles and sanitaryware crafted for durability and style.",
  },
  {
    icon: Headphones,
    title: "Excellence Customer Support",
    desc: "Friendly and reliable assistance at every step of your purchase.",
  },
  {
    icon: Truck,
    title: "Pan India Delivery",
    desc: "Get your products delivered anywhere across the country easily.",
  },
  {
    icon: ShieldCheck,
    title: "Trusted Warranty For All",
    desc: "Peace of mind with guaranteed coverage on select items.",
  },
  {
    icon: MessageSquare,
    title: "Expert Guidance Every Step",
    desc: "Professional advice to help you choose the perfect solutions.",
  },
  {
    icon: Home,
    title: "Stylish Designs For You",
    desc: "Modern and timeless collections that suit any interior.",
  },
  {
    icon: BadgePercent,
    title: "Affordable Luxury For Everyone",
    desc: "High-end designs at prices that fit every budget.",
  },
];

export default function WhyChooseBuildmart() {
  return (
    <section className="w-full py-0 py-2 md:px-5 lg:px-20">
      <div className=" mx-auto bg-destructive-foreground px-5 md:px-10 lg:px-10 pb-10 rounded-lg">
        <div className="text-start pt-10 pl-5">
          <h2 className="text-2xl md:text-3xl font-semibold mb-2 text-sans">
            Why Choose <span className="text-primary">Buildmart?</span>
          </h2>
          <p className="text-gray-600  text-serif">
            Explore trending tiles featured in popular reels.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {features.map((item, index) => (
            <div key={index} className="shadow-sm bg-destructive-foreground transition-all  border-none duration-200">
              <div className="p-2 flex flex-col items-start text-left">
                <div className="bg-white p-3 rounded-xl mb-4">
                  <item.icon className="w-8 h-8 text-primary" />
                </div>
                <h3 className="font-semibold text-base text-mono mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-snug text-serif">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
