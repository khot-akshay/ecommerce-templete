"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";

type Reel = {
  id: string;
  media_url: string;
  thumbnail_url: string;
  duration?: string;
  caption?: string;
  permalink?: string;
};

type ReelsProps = {
  reels: Reel[];
};

export default function ReelsSection({ reels }: ReelsProps) {
  const {push}=useRouter()

  return (
    <section className="px-5 md:mx-5 lg:mx-20 py-10 md:px-10 bg-background relative rounded-lg">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="md:text-2xl font-serif lg:text-3xl text-xl font-bold">
            Shop By Reels
          </h2>
          <p className="text-muted-foreground font-sans text-md mb-2 mt-2 hidden md:block">
            Explore trending tiles featured in popular reels.
          </p>
        </div>
       {reels?.length > 4 && (
         <>
          {/* Desktop Button */}
        <Button
        onClick={() => push("/reels/viewAllReels")}
          variant="outline"
          className="text-sm mt-2 cursor-pointer border border-muted-foreground bg-white hidden md:block"
        >
          <div className="flex items-center gap-2">
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </Button>

        {/* Mobile Button */}
        <Button
        onClick={() => push("/reels/viewAllReels")}
          variant="outline"
          className="text-sm mt-2 cursor-pointer block md:hidden border border-muted-foreground bg-white"
        >
          <ChevronRight className="text-black" />
        </Button>
         </>
       )}
       
      </div>

      {/* Reels Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {reels?.slice(0, 4).map((reel) => (
          <div key={reel.id} className="relative group rounded-md overflow-hidden">
            <video
              src={reel.media_url}
              poster={reel.thumbnail_url} // 👈 Thumbnail as poster
              className="w-full h-[471px] object-cover rounded-md"
              controls
            />

            {/* Duration (optional) */}
            {reel.duration && (
              <span className="absolute bottom-2 right-2 bg-black/70 text-white px-2 py-1 text-xs rounded">
                {reel.duration}
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
