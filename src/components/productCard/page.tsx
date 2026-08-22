"use client";

import { Badge } from "@/components/ui/badge";
import { Star, Heart, Truck, Package } from "lucide-react";
import AddToCart from "../addcartdialog/page";
import axiosInstance from "@/config/service/axios";
import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useForm } from "react-hook-form";
import CommonDialog from "../createspaceDialog/page";
import RHFInput from "../hooks/RHFInput";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { incrementWishlistCount, decrementWishlistCount } from "@/store/wishlistcount";

interface ProductCardProps {
  id: number | string;
  name: string;
  image: string;
  price_sqft: number;
  oldPrice?: number;
  discount?: number;
  label?: string;
  rating?: number;
  reviews?: number;
  unit?: string; // e.g. "Sq.Ft"
  boxPrice?: number;
  delivery?: string; // e.g. "Ship in 3–5 Days"
  sizes?: number; // e.g. 2
  options?: number; // e.g. 3
  handlegotoproduct: any,
  isSizesAndOptionsVisible?: boolean
  product_values?: any[];
  firstChildSize?: any
  data?: any,
  status?: any,
  getAllProductData?: any
}

type ProductAttribute = {
  attribute_name?: string;
  attribute_code?: string;
  value?: string;
  parent_attribute?: {
    name?: string;
    code?: string;
    id?: number;
    attribute_type?: string;
    swatch_type?: string;
  };
};

type ProductVariant = {
  id?: number | string;
  name?: string;
  label?: string;
  primary_image?: string;
  reviews?: number;
  price?: number;
  oldPrice?: number;
  discount?: number;
  price_per_box?: number;
  product_values?: ProductAttribute[];
  price_per_sqft?: number;
  favorite?: { status?: string; space_id?: number | string };
};

type ProductVariantsPayload = {
  data?: ProductVariant[];
};

export default function ProductCard({
  id,
  name,
  image,
  price_sqft,
  oldPrice,
  discount,
  label = "Best Sellers",
  rating = 4,
  reviews = 321,
  unit = "Sq.Ft",
  boxPrice = 3900,
  delivery = "Ship in 3–5 Days",
  sizes = 2,
  options = 3,
  handlegotoproduct,
  isSizesAndOptionsVisible = true,
  product_values,
  firstChildSize,
  data, status,
  getAllProductData
}: ProductCardProps) {
  const isLoggedIn = useAppSelector((state) => state.userAccount?.isLogin) ?? false;
  const accessToken = useAppSelector((state) => state.userAccount?.accessToken);
  const dispatch = useAppDispatch() as any;
  const hasActiveSession = useCallback(() => {
    const token = accessToken || (typeof window !== "undefined" ? localStorage.getItem("accessToken") : null);
    return Boolean(isLoggedIn && token);
  }, [accessToken, isLoggedIn]);
  const promptLogin = useCallback(() => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("auth:open-login", {
          detail: { source: "wishlist" },
        })
      );
    }
  }, []);
  const [newWishlist, setNewWishlist] = useState(false);
  const [wishlistData, setWishlistData] = useState([]);
  const [open, setOpen] = useState(false);
  const [selectedSpaces, setSelectedSpaces] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<number | string | null>(null);

  const handleCreateWishlist = () => {
    setNewWishlist(true);
  };

  const handleSkip = async () => {
    if (!selectedProductId) {
      setOpen(false);
      return;
    }
    if (!hasActiveSession()) {
      promptLogin();
      return;
    }
    try {
      setIsLoading(true);
      const response = await axiosInstance.post(`/v1/product-spaces/add`, {
        product_ids: [selectedProductId],
        type: "wishlist",
      });
      if (response.data.success) {
        toast.success(response.data?.message || "Added to wishlist!");
        updateLocalFavorite(selectedProductId as number | string, "active", undefined);
        dispatch(incrementWishlistCount(1));
      }
    } catch (err) {
      console.error("Skip wishlist error:", err);
    } finally {
      setIsLoading(false);
      setOpen(false);
      setSelectedSpaces([]);
    }
  };
  useEffect(() => {
    if (!open) setSelectedSpaces([]);
  }, [open]);
  const handleAddToWishlist = async () => {
    if (selectedSpaces.length === 0 || !selectedProductId) return;
    if (!hasActiveSession()) {
      promptLogin();
      return;
    }

    try {
      setIsLoading(true)
      const response = await axiosInstance.post(`/v1/product-spaces/add`, {
        space_id: selectedSpaces[0],
        product_ids: [selectedProductId],
        type: "wishlist",
      });

      if (response.data.success) {
        toast.success(response.data?.message);
        setOpen(false);
        setSelectedProductId(null);
        updateLocalFavorite(selectedProductId as number | string, "active", selectedSpaces[0]);
        setIsLoading(false);
        dispatch(incrementWishlistCount(1));
      } else {
        console.error("Add failed:", response.data.message);
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Error adding to cart:", error);
      setIsLoading(false)
    } finally {
    }
  };


  const wishlistSchema = yup.object().shape({
    name: yup.string().required("Wishlist Name is required.").min(3, "Wishlist Name must be at least 3 characters.")
      .max(50, "Wishlist Name must not exceed 50 characters.")
      .matches(/^[A-Za-z]+$/, "Wishlist Name cannot contain special characters or numbers."),

  });



  const {
    control: wishlistControl,
    handleSubmit: handleSubmitWishlistForm,
    setValue: setWishlistValue,
    reset: resetWishlistForm,
    formState: { errors: wishlistErrors },
  } = useForm({
    resolver: yupResolver(wishlistSchema),
    defaultValues: { name: "" },
  });


  const handleSubmitWishlist = async (data: { name: string }) => {
    try {
      setIsLoading(true)
      const response = await axiosInstance.post(`/v1/spaces/create`, {
        name: data?.name,
        type: "wishlist",
      });

      if (response.data.success) {
        toast.success(response.data?.message);
        resetWishlistForm()
        getAllWishlistData();
        setNewWishlist(false);
        setIsLoading(false)

      } else {
        
        toast.error(response.data?.message);
        setIsLoading(false)

      }
    } catch (err) {
      console.error("Error:", err);
      setIsLoading(false)

    }
  };


  const getAllWishlistData = useCallback(() => {
    if (!hasActiveSession()) {
      setWishlistData([]);
      return;
    }
    axiosInstance
      .get(`/v1/product-spaces/get-all?type=wishlist`)
      .then((response) => {
        if (response.data.success) {
          const prod = response?.data?.data?.spaces;
          setWishlistData(prod);

        } else {
        }
      })
      .catch((err) => {
        console.error(err);
      });
  }, [hasActiveSession]);


  useEffect(() => {
    getAllWishlistData();
  }, [getAllWishlistData]);

  const sizeOptions = Array.from(
    new Set(
      product_values
        ?.filter((a) => {
          const name = (a.attribute_name || a.parent_attribute?.name)?.toLowerCase();
          return name === "size";
        })
        ?.map((a) => a.value)
    )
  );

  const colorOptions = Array.from(
    new Set(
      product_values
        ?.filter((a) => {
          const name = (a.attribute_name || a.parent_attribute?.name)?.toLowerCase();
          return name === "colours" || name === "color";
        })
        ?.map((a) => a.value)
    )
  );
  const handleAddWishlist = async (item: { data?: Array<{ id?: number | string; favorite?: { status?: string; space_id?: number | string } }> }) => {
    // Handles wishlist toggle for the main card's first product
    const first = item?.data?.[0];
    if (!first) return;
    if (!hasActiveSession()) {
      promptLogin();
      return;
    }
    if (first?.favorite?.status === "active") {

      try {
        setIsLoading(true)

        const response = await axiosInstance.post(`/v1/product-spaces/deactivate`, {
          product_ids: [first?.id],
          type: "wishlist",
          space_id: first?.favorite?.space_id,
        });

        if (response.data.success) {
          toast.success(response.data?.message || "Removed from wishlist!");
          setIsLoading(false);
          updateLocalFavorite(first?.id as number | string, "inactive");
          dispatch(decrementWishlistCount(1));
        } else {
          toast.error(response.data?.message || "Removed from wishlist!");
          setIsLoading(false);
        }
      } catch (error) {
        console.error("Error removing from wishlist:", error);
        toast.error("Failed to remove from wishlist");
        setIsLoading(false)

      }
    } else {
      // Not in wishlist → open dialog to add for this specific product id
      setSelectedProductId(first?.id ?? null);
      setOpen(true);
    }

  };

  const handleToggleWishlistForProduct = async (prod: any) => {
    if (!prod) return;
    if (!hasActiveSession()) {
      promptLogin();
      return;
    }
    if (prod?.favorite?.status === "active") {
      try {
        setIsLoading(true);
        const response = await axiosInstance.post(`/v1/product-spaces/deactivate`, {
          product_ids: [prod?.id],
          type: "wishlist",
          space_id: prod?.favorite?.space_id,
        });
        if (response.data.success) {
          toast.success(response.data?.message || "Removed from wishlist!");
          setIsLoading(false);
          updateLocalFavorite(prod?.id as number | string, "inactive");
          dispatch(decrementWishlistCount(1));
        } else {
          toast.error(response.data?.message || "Failed to update wishlist");
          setIsLoading(false);
        }
      } catch (error) {
        console.error("Error removing from wishlist:", error);
        toast.error("Failed to remove from wishlist");
        setIsLoading(false);
      }
    } else {
      // Not active → open selector for this variant id
      setSelectedProductId(prod?.id ?? null);
      setOpen(true);
    }
  };


  const [sizeDialogOpen, setSizeDialogOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [filteredSizeProducts, setFilteredSizeProducts] = useState<ProductVariant[]>([]);
  const handleSizeClick = (data: ProductVariantsPayload) => {
    if (!data?.data) return;

    // Filter variants that have a "size" attribute in product_values
    const sizeProducts = data.data.filter((item: ProductVariant) =>
      item.product_values?.some(
        (val: ProductAttribute) => val.attribute_name?.toLowerCase() === "size"
      )
    );

    // Ensure only one product per unique size value is shown
    const uniqueSizeToProduct = new Map<string, ProductVariant>();
    for (const variant of sizeProducts) {
      const sizeValue = variant.product_values?.find(
        (v) => v.attribute_name?.toLowerCase() === "size"
      )?.value;
      if (!sizeValue) continue;
      if (!uniqueSizeToProduct.has(sizeValue)) {
        uniqueSizeToProduct.set(sizeValue, variant);
      }
    }

    setFilteredSizeProducts(Array.from(uniqueSizeToProduct.values()));
    setSizeDialogOpen(true);
  };

  const [colorDialogOpen, setColorDialogOpen] = useState(false);
  const [filteredColorProducts, setFilteredColorProducts] = useState<ProductVariant[]>([]);
  const handleColorClick = (data: ProductVariantsPayload) => {
    if (!data?.data) return;

    const colorProducts = data.data.filter((item: ProductVariant) =>
      item.product_values?.some(
        (val: ProductAttribute) => {
          const name = (val.attribute_name || val.parent_attribute?.name)?.toLowerCase();
          return name === "colours" || name === "color";
        }
      )
    );

    // Ensure only one product per unique color value is shown
    const uniqueColorToProduct = new Map<string, ProductVariant>();
    for (const variant of colorProducts) {
      const colorValue = variant.product_values?.find(
        (v) => {
          const name = (v.attribute_name || v.parent_attribute?.name)?.toLowerCase();
          return name === "colours" || name === "color";
        }
      )?.value;
      if (!colorValue) continue;
      if (!uniqueColorToProduct.has(colorValue)) {
        uniqueColorToProduct.set(colorValue, variant);
      }
    }

    setFilteredColorProducts(Array.from(uniqueColorToProduct.values()));
    setColorDialogOpen(true);
  };



  const updateLocalFavorite = (
    productId: number | string,
    status: "active" | "inactive",
    spaceId?: number | string
  ) => {
    setFilteredColorProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, favorite: { status, space_id: spaceId } } : p
      )
    );
    setFilteredSizeProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, favorite: { status, space_id: spaceId } } : p
      )
    );
    try {
      const first = (data as any)?.data?.[0];
      if (first && first.id === productId) {
        (first as any).favorite = { status, space_id: spaceId };
      }
    } catch { }
  };
  console.log(label, 'labels')
  return (

    <>
      <div className="flex flex-col w-full max-w-[444px] rounded-[8px] border border-[#E5E7EB] bg-white p-[8px] md:p-[16px] gap-[8px] md:gap-[12px] shadow-sm hover:shadow-md transition-all duration-300">
        <div className="relative w-full aspect-[4/3] rounded-[4px] overflow-hidden bg-[#F8F9FA] flex items-center justify-center">
          {/* Label */}
          {label && (
            <Badge className="absolute top-0 left-0 bg-[#F37021] hover:bg-[#F37021] text-white text-[10px] md:text-[13px] font-medium px-2 py-[2px] md:px-3 md:py-1 rounded-[4px] rounded-br-[4px] rounded-tl-[4px] rounded-tr-[0px] rounded-bl-[0px] z-10 border-none shadow-none">
              {String(label) === "true" ? "New" : String(label)}
            </Badge>
          )}

          {isLoggedIn && (
            <button type="button" onClick={() => handleAddWishlist(data)} className="absolute top-2 right-2 bg-black/40 backdrop-blur-sm hover:bg-black/60 text-white rounded-full p-2 z-10 cursor-pointer transition-all">
              <Heart size={16} className={`transition-colors ${data?.data?.[0]?.favorite?.status === "active"
                ? "text-[#F37021] fill-[#F37021]"
                : "text-white/90"
                }`
              } />
            </button>
          )}

          {/* Image */}
          <img
            src={image || "/Logo.png"}
            alt={name}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105 border-0"
            sizes="(max-width: 768px) 100vw, 33vw"
          />
        </div>

        {/* Content */}
        <div className="flex flex-col">
          <h3
            onClick={() => handlegotoproduct(id)}
            className="text-[12px] md:text-[15px] cursor-pointer font-medium text-[#2C2C2C] leading-snug line-clamp-2 md:min-h-[44px] hover:text-[#F37021] transition-colors"
          >
            {name}
          </h3>

          <p className="text-[10px] md:text-[13px] text-[#7A7E85] mt-[6px] truncate">{firstChildSize || "Size not available"}</p>
<div className="flex flex-col lg:flex-row lg:justify-between lg:items-center border-b border-gray-100 pb-[8px] lg:pb-[10px] mt-[8px] lg:mt-[12px]">            <div className="flex items-center gap-1">
              <div className="flex">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={12}
                    className={`${i < Math.round(rating)
                      ? "fill-[#FFB800] text-[#FFB800]"
                      : "fill-[#E5E7EB] text-[#E5E7EB]"
                      } md:w-[14px] md:h-[14px]`}
                  />
                ))}
              </div>
              <span className="text-[10px] md:text-[13px] text-[#7A7E85] ml-1">({reviews})</span>
            </div>

            {/* Sizes & Options */}
            {isSizesAndOptionsVisible && (
              <div className="flex items-center gap-1 md:gap-2 text-[10px] md:text-[12px] text-[#555555] font-medium">
                {sizeOptions?.length > 0 && (
                  <span
                    onClick={() => handleSizeClick(data)}
                    className="flex cursor-pointer items-center gap-1.5 border border-gray-200 hover:border-[#F37021] hover:text-[#F37021] transition-colors px-[6px] py-[2px] md:px-[8px] md:py-[3px] rounded-full md:mt-4 lg:mt-0">
                    <Package className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#F37021]" />
                    <span className="lg:hidden ">+{sizeOptions.length}</span>
                    <span className="hidden lg:inline">{sizeOptions.length}+ Sizes</span>
                  </span>
                )}

                {colorOptions?.length > 0 && (
                  <span onClick={() => handleColorClick(data)} className="flex cursor-pointer items-center gap-1.5 border border-gray-200 hover:border-[#F37021] hover:text-[#F37021] transition-colors px-[6px] py-[2px] md:px-[8px] md:py-[3px] rounded-full md:mt-4 lg:mt-0">
                    <img src="/coloricon.png" alt="" className="w-3 h-3 md:w-3.5 md:h-3.5 object-contain" />
                    <span className="lg:hidden">+{colorOptions.length}</span>
                    <span className="hidden lg:inline">{colorOptions.length}+ Options</span>
                  </span>
                )}
              </div>
            )}

          </div>
          {/* Price Row */}
          <div className="flex items-end justify-between mt-[10px] md:mt-[16px]">
            <div>
              <div className="flex items-end flex-wrap gap-x-1.5 gap-y-1">
                <span className="text-[14px] md:text-[18px] font-bold text-[#2C2C2C] leading-none">
                  ₹{price_sqft.toLocaleString("en-IN")}<span className="text-[10px] md:text-[12px] font-medium text-[#7A7E85]">/Sq.Ft</span>
                </span>
                {oldPrice && Number(oldPrice) > Number(price_sqft) && (
                  <span className="text-[10px] md:text-[13px] line-through text-[#9FA3A9] leading-none mb-[1px] md:mb-0.5 relative top-[1px]">
                    ₹{oldPrice.toLocaleString("en-IN")}/Sq.Ft
                  </span>
                )}
                {Number(discount) > 0 && (
                  <span className="text-[9px] md:text-[11px] font-bold text-[#14A045] leading-none mb-[1px] md:mb-0.5 relative top-[1px]">
                    {discount}% OFF
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] md:text-[12px] text-[#F37021] mt-[6px] md:mt-[8px] font-medium">
                <Truck className="w-[12px] h-[12px] md:w-[14px] md:h-[14px] stroke-[2.5px]" />
                <span className="truncate">{delivery}</span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[12px] md:text-[15px] font-bold text-[#2C2C2C] block">
                ₹{boxPrice.toLocaleString("en-IN")}
                <span className="text-[9px] md:text-[12px] font-medium text-[#7A7E85] ml-[2px]">/Box</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <AddToCart
        open={open}
        spaceData={wishlistData}
        onOpenChange={setOpen}
        title="Add To Wishlist"
        onCreateSpace={handleCreateWishlist}
        onAddToCart={handleAddToWishlist}
        onSkipContinue={handleSkip}
        onSelectSpace={setSelectedSpaces}
        selectedSpacesId={selectedSpaces}
        createButtonLabel="Create New Wishlist"
        addButtonLabel="Add To Wishlist"
        loading={isLoading}

      />

      <CommonDialog
        open={newWishlist}
        onOpenChange={(open) => {
          setNewWishlist(open);
          if (!open) resetWishlistForm(); // ✅ clear on close
        }}
        title="Create New Wishlist"
        onSubmit={handleSubmitWishlistForm(handleSubmitWishlist)}
        loading={isLoading}
        widthClass="md:w-md"
      >
        <RHFInput
          control={wishlistControl}
          name="name"
          label="Wishlist Name"
          placeholder="Enter Wishlist Name"
          mandatory={true}
        />
      </CommonDialog>

      <CommonDialog
        open={colorDialogOpen}
        onOpenChange={setColorDialogOpen}
        title="Available Colors"
        widthClass="md:w-4xl"
        className="max-h-[85vh] overflow-hidden"
        hideFooter={true}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-4 p-1 overflow-y-auto max-h-[70vh] no-scrollbar">
          {filteredColorProducts.length > 0 ? (
            filteredColorProducts.map((prod, idx) => {
              const colorValue =
                prod.product_values?.find(
                  (v: any) => v.attribute_name?.toLowerCase() === "colours"
                )?.value || "Color variant";

              return (
                <div key={prod.id || idx} className="group relative bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col">
                  {/* Image Section */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden">
                    <img
                      src={prod.primary_image || "/Logo.png"}
                      alt={prod.name || "Product"}
                      className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-110"
                    />

                    {/* Floating Badge */}
                    {prod.label && (
                      <Badge className="absolute top-3 left-3 bg-primary text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full z-10 shadow-sm">
                        {prod.label}
                      </Badge>
                    )}

                    {/* Quick Action Overlay */}
                    <div className="absolute inset-0 bg-black/5 group-hover:bg-black/10 transition-colors duration-300" />

                    {isLoggedIn && (
                      <button
                        type="button"
                        onClick={() => handleToggleWishlistForProduct(prod)}
                        className="absolute top-3 right-3 bg-white/95 hover:bg-white rounded-full p-2 shadow-md z-10 cursor-pointer transition-transform duration-200 hover:scale-110"
                      >
                        <Heart
                          size={18}
                          className={`transition-colors duration-200 ${prod?.favorite?.status === "active" ? "text-red-500 fill-red-500" : "text-gray-400"}`}
                        />
                      </button>
                    )}
                  </div>

                  {/* Content Section */}
                  <div className="p-4 flex flex-col flex-grow">
                    <div className="flex justify-between items-start mb-1">
                      <h4
                        onClick={() => handlegotoproduct(prod.id)}
                        className="text-sm font-semibold text-gray-900 line-clamp-2 h-[2.5rem] overflow-hidden hover:text-primary cursor-pointer transition-colors"
                      >
                        {prod.name}
                      </h4>
                    </div>

                    <div className="flex items-center gap-1.5 mb-3">
                      <div className="w-3 h-3 rounded-full border border-gray-200 bg-gray-50" />
                      <span className="text-xs font-medium text-gray-500 uppercase tracking-tight">{colorValue}</span>
                    </div>

                    {/* Divider */}
                    <div className="h-px bg-gray-100 w-full mb-4" />

                    {/* Pricing Grid */}
                    <div className="mt-auto">
                      <div className="flex justify-between items-end">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5">
                            <span className="text-base font-bold text-gray-900">
                              ₹{Number(prod.price_per_sqft ?? 0).toLocaleString("en-IN")}
                            </span>
                            <span className="text-[10px] text-gray-400 font-medium">/Sq.Ft</span>
                          </div>
                          {prod.oldPrice && (
                            <span className="text-xs line-through text-gray-400">
                              ₹{Number(prod.oldPrice).toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col items-end">
                          <div className="flex items-center gap-1">
                            <span className="text-base font-bold text-gray-900">
                              ₹{Number(prod.price_per_box ?? 0).toLocaleString("en-IN")}
                            </span>
                            <span className="text-[10px] text-gray-400 font-medium">/Box</span>
                          </div>

                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center py-20 col-span-full">
              <p className="text-sm text-gray-500 font-medium italic">
                No alternative colors available for this product.
              </p>
            </div>
          )}
        </div>
      </CommonDialog>

      <CommonDialog
        open={sizeDialogOpen}
        onOpenChange={setSizeDialogOpen}
        title="Available Sizes"
        widthClass="md:w-4xl"
        className="max-h-[85vh] overflow-hidden"
        hideFooter={true}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-1 overflow-y-auto max-h-[70vh] no-scrollbar">
          {filteredSizeProducts.length > 0 ? (
            filteredSizeProducts.map((prod, idx) => {
              const sizeValue =
                prod.product_values?.find(
                  (v: any) => v.attribute_name?.toLowerCase() === "size"
                )?.value || "Variant size";

              return (
                <div key={prod.id || idx} className="group relative bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col">
                  {/* Image Section */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden">
                    <img
                      src={prod.primary_image || "/Logo.png"}
                      alt={prod.name || "Product"}
                      className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-110"
                    />

                    {/* Floating Badge */}
                    {prod.label && (
                      <Badge className="absolute top-3 left-3 bg-primary text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full z-10 shadow-sm">
                        {prod.label}
                      </Badge>
                    )}

                    {/* Floating Heart */}
                    {isLoggedIn && (
                      <button
                        type="button"
                        onClick={() => handleToggleWishlistForProduct(prod)}
                        className="absolute top-3 right-3 bg-white/95 hover:bg-white rounded-full p-2 shadow-md z-10 cursor-pointer transition-transform duration-200 hover:scale-110"
                      >
                        <Heart
                          size={18}
                          className={`transition-colors duration-200 ${prod?.favorite?.status === "active" ? "text-red-500 fill-red-500" : "text-gray-400"}`}
                        />
                      </button>
                    )}
                  </div>

                  {/* Content Section */}
                  <div className="p-4 flex flex-col flex-grow">
                    <h4
                      onClick={() => handlegotoproduct(prod.id)}
                      className="text-sm font-semibold text-gray-900 line-clamp-2 h-[2.5rem] overflow-hidden hover:text-primary cursor-pointer transition-colors mb-1"
                    >
                      {prod.name}
                    </h4>

                    <div className="flex items-center gap-2 mb-3">
                      <Package size={14} className="text-primary/70" />
                      <span className="text-xs font-bold text-gray-600 bg-gray-50 px-2 py-0.5 rounded border border-gray-100 uppercase tracking-wide">
                        {sizeValue}
                      </span>
                    </div>

                    <div className="h-px bg-gray-100 w-full mb-4" />

                    {/* Pricing */}
                    <div className="mt-auto flex justify-between items-end">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="text-base font-bold text-gray-900">
                            ₹{Number(prod.price_per_sqft ?? 0).toLocaleString("en-IN")}
                          </span>
                          <span className="text-[10px] text-gray-400 font-medium">/Sq.Ft</span>
                        </div>
                        {prod.oldPrice && (
                          <span className="text-xs line-through text-gray-400">
                            ₹{Number(prod.oldPrice).toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col items-end">
                        <div className="flex items-center gap-1">
                          <span className="text-base font-bold text-gray-900">
                            ₹{Number(prod.price_per_box ?? 0).toLocaleString("en-IN")}
                          </span>
                          <span className="text-[10px] text-gray-400 font-medium">/Box</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center py-20 col-span-full">
              <p className="text-sm text-gray-500 font-medium italic">
                No alternative sizes available for this product.
              </p>
            </div>
          )}
        </div>
      </CommonDialog>


    </>
  );
}
