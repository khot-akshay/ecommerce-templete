"use client";

import axiosInstance from "@/config/service/axios";
import { useState, useEffect } from "react";
import PageSkeleton from "@/components/skeletons/PageSkeleton";


export default function viewAllReels() {
  const [reels, setReels] = useState<any[]>([]);
      const [isLoading, setIsLoading] = useState(false);
      const [error, setError] = useState(false);
    
       const fetchData = () => {
        setIsLoading(true);
        axiosInstance
          .get(`/v1/home-page/get-all-reels`)
          .then((response) => {
            if (response.data.success) {
              setReels(response.data.data);        
              setIsLoading(false);
            }
          })
          .catch((error) => {
            console.error(error);
            setIsLoading(false);
            setError(true);
          });
      };
    
      useEffect(() => {
        fetchData();
      }, []);
  return (
    <>
      {isLoading && <PageSkeleton />}
      {!isLoading && (
        <section className="px-5 md:mx-5 lg:mx-20 py-10 md:px-10 bg-white relative rounded-lg">
      {/* Header */}
      <div className="flex justify-center items-center mb-6">
        <div className="text-center">
          <h2 className="md:text-2xl font-serif lg:text-3xl text-xl font-bold">
            Shop By Reels
          </h2>
          <p className="text-muted-foreground font-sans text-md mb-2 mt-2 hidden md:block">
            Explore trending tiles featured in popular reels.
          </p>
        </div>

      </div>

      {/* Reels Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {reels.map((reel) => (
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
      )}
    </>
  );
}
