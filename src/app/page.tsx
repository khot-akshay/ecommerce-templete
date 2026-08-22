"use client";
import Blogs from "./blog/page";
import CustomerReviews from "./reviews/page";
import TopPicks from "./toppicksstyle/page";
import FestiveSale from "./festivesale/page";
import ProductTabs from "./products/page";
import ValueSection from "./values/page";
import DesignerTile from "./designerTiles/page";
import Colors from "./colorSection/page";
import TilesAccessories from "./tilesAccesories/page";
import VisitStore from "./visitstore/page";
import Showcase from "./showcase/page";
import { useEffect, useState } from "react";
import axiosInstance from "@/config/service/axios";
import ProductSkeleton from "@/components/skeletons/ProductSkeleton";
import HeroSection from "./herosection/page";
import Brands from "./Brand/page";
import SanitarywareBrands from "./sanitarywareBrand/page";

export default function Home() {
  const [homePageData, setHomePageData] = useState([]);
  const [brands, setBrands] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [reels, setReels] = useState([]);
  const [sanitaryware, setSanitaryware] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchData = () => {
    setIsLoading(true);
    axiosInstance
      .get(`/v1/home-page/get-home-page`)
      .then((response) => {
        if (response.data.success) {
          setHomePageData(response.data.data.banners || []);
          
          // Deduplicate brands to prevent redundant logos
          const rawBrands = response.data.data.brands || [];
          const uniqueBrands = rawBrands.filter((brand: any, index: number, self: any[]) =>
            index === self.findIndex((b) => (
              b.primary_photo === brand.primary_photo || (brand.name && b.name === brand.name)
            ))
          );
          setBrands(uniqueBrands);

          setSanitaryware(response.data.data.Sanitaryware || []);
          setBlogs(response.data.data.blogs || []);
          setReels(response.data.data.reels || []);
          setIsLoading(false);
        }
      })
      .catch((error) => {
        console.error(error);
        setIsLoading(false);
      });
  };
  useEffect(() => {
    if (brands) {
      fetchData();
    }

  }, [])

  return (
    <>
      {isLoading ? (
        <div className="space-y-10 px-4 sm:px-6 lg:px-20 py-10">
          <ProductSkeleton variant="detail" />
          <ProductSkeleton variant="card" count={4} />
          <ProductSkeleton variant="card" count={4} />
        </div>
      ) : (
        <>
          <HeroSection homePageData={homePageData} />
          <TopPicks />
          <FestiveSale />
          <ProductTabs />
          <VisitStore />
          <SanitarywareBrands brands={sanitaryware} />
          <TilesAccessories />
          <ValueSection />
          <Showcase />
          <DesignerTile />
          <Colors />
          {/* <ReelsSection reels={reels} /> */}
          <Blogs blogs={blogs} />
          <CustomerReviews />
          <Brands brands={brands} />
        </>
      )}
    </>
  );
}
