"use client";

import { Button } from "@/components/ui/button";
import {
  ChevronDown,
  ChevronUp,
  Heart,
  Package,
  Pencil,
  Star,
  ShoppingCart,
  ArrowLeft,
  Plus
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import axiosInstance from "@/config/service/axios";
import { toast } from "react-toastify";
import CommonDialog from "@/components/createspaceDialog/page";
import RHFInput from "@/components/hooks/RHFInput";
import { useForm } from "react-hook-form";
import AddToCart from "@/components/addcartdialog/page";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { WishlistSkeleton } from "@/components/skeletons/WishlistSkeleton";
import { useDispatch } from "react-redux";
import { useAppSelector } from "@/store/hooks";
import { fetchWishlistCount } from "@/store/wishlistcount";
import { incrementCount } from "@/store/cartcount";
import { actions as cartActions } from "@/store/cart";
import { useRouter } from "next/navigation";

type ProductValue = {
  parent_attribute?: { name?: string };
  attribute_name?: string;
  attribute_code?: string;
  value?: string;
};

type WishlistProduct = {
  id?: number;
  name?: string;
  primary_image?: string;
  image?: string;
  price?: number;
  price_per_sqft?: number;
  special_price?: number;
  on_discount?: boolean;
  rating?: number;
  reviews?: number;
  product_values?: ProductValue[];
};

type CartProduct = {
  id?: number;
};

export default function MyWishlist() {

  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [wishlistName, setWishlistName] = useState('');
  const [newWishlist, setNewWishlist] = useState(false);
  const [newSpace, setNewSpace] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // Product states
  const [productData, setProductData] = useState<any>(null);
  const [spaceData, setSpaceData] = useState<any[]>([]);
  const [selectedSpaces, setSelectedSpaces] = useState<number[]>([]); // cart spaces to add into
  const [selectedProduct, setSelectedProduct] = useState<WishlistProduct | null>(null);

  const handleSubmitSpace = async (data: any) => {
    try {
      setIsLoading(true)
      const response = await axiosInstance.post(`/v1/spaces/create`, {
        name: data?.name,
        type: "space",
      });

      if (response.data.success) {
        toast.success(response.data?.message);
        getAllSpace();
        setNewSpace(false);
        resetSpaceForm();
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
  const getAllSpace = () => {
    axiosInstance
      .get(`/v1/product-spaces/get-all?type=space`)
      .then((response) => {
        if (response.data.success) {
          const prod = response?.data?.data?.spaces;
          setSpaceData(prod);

        } else {
        }
      })
      .catch((err) => {
        console.error(err);

      });
  };
  const dispatch = useDispatch();
  const cartItems = useAppSelector((state) => state.cartlist?.data || []) as CartProduct[];
  const router = useRouter();

  const handleAddToCart = async () => {
    if (selectedSpaces.length === 0 || !selectedProduct) return;

    try {
      setIsLoading(true)
      // 1) Store on server: add selected product into selected space
      try {
        const response = await axiosInstance.post(`/v1/product-spaces/add`, {
          space_id: selectedSpaces[0],
          product_ids: [selectedProduct.id],
        });
        if (response.data.success) {
          toast.success(response.data?.message);
        } else {
          toast.error(response.data?.message);
        }
      } catch (err) {
        console.error("Wishlist add-to-cart (server) failed:", err);
      }

      // 2) Update local Redux cart (persisted)
      const spaceObj = spaceData.find((s: any) => s.id === selectedSpaces[0]);
      const productForCart = {
        id: selectedProduct.id,
        name: selectedProduct.name,
        price: selectedProduct.price ?? selectedProduct.price_per_sqft ?? 0,
        special_price: selectedProduct.special_price ?? selectedProduct.price ?? selectedProduct.price_per_sqft ?? 0,
        on_discount: !!selectedProduct.on_discount,
        primary_image: selectedProduct.primary_image ?? selectedProduct.image ?? null,
        spaceId: spaceObj ? (spaceObj.id || spaceObj.tempId) : null,
        spaceName: spaceObj ? spaceObj.name : null,
      };
      dispatch(cartActions.addToCart(productForCart, 1));
      dispatch(incrementCount(1));

      // 3) Remove from Wishlist (Move behavior)
      if (selectedProduct) {
        try {
          await axiosInstance.delete(`/v1/favorite-product/delete/${selectedProduct.id}`);
        } catch (e) {
          console.error("Failed to delete from wishlist", e);
        }
        fetchData();
        dispatch(fetchWishlistCount() as any);
      }

      getAllSpace();
      setOpen(false);
    } catch (error: any) {
      console.error("Error adding to cart:", error);
      toast.error(error?.response?.data?.message || "Failed to add to cart");
    } finally {
      setIsLoading(false)
    }
  };


  const handleCreateSpace = () => {
    setNewSpace(true);
  };
  const handleSkip = () => {
    setOpen(false);
    setSelectedSpaces([]);
  };
  useEffect(() => {
    if (!open) setSelectedSpaces([]);
  }, [open]);
  const [editWishlist, setEditWishlist] = useState<any>(null); // null = add mode, object = edit mode

  const handleSubmitWishlist = async (data: any) => {
    setIsLoading(true);
    try {
      const url = editWishlist
        ? `/v1/spaces/update/${editWishlist.id}` // update API
        : `/v1/spaces/create`; // create API

      const payload = {
        name: data?.name,
        type: "wishlist",
      };

      const response = await axiosInstance.post(url, payload);

      if (response.data.success) {
        toast.success(response.data?.message);
        fetchData();
        setNewWishlist(false);
        setEditWishlist(null); // reset edit mode
        setIsLoading(false)
        resetWishlistForm();
      } else {
        toast.error(response.data?.message);
      }
    } catch (err) {
      console.error("Error:", err);
      toast.error("Something went wrong!");
      setIsLoading(false)
    }
  };

  const handleOpenAddCart = (data: WishlistProduct) => {
    setOpen(true);
    setSelectedProduct(data);
    // open dialog expects user to pick a space to add into
    setSelectedSpaces([]);

  }

  const isItemInCart = (productId?: number | string) => {
    if (!productId) return false;
    const targetId = typeof productId === 'string' ? Number(productId) : productId;
    return cartItems?.some((cartItem: any) => Number(cartItem?.id) === targetId);
  };

  const handleWishlistCartAction = (product: WishlistProduct) => {
    if (!product) return;
    const pid = product.id;
    if (isItemInCart(pid)) {
      router.push("/carts");
      return;
    }
    // Set product data FIRST, then open
    setSelectedProduct(product);
    setSelectedSpaces([]);
    setOpen(true);
  };
  useEffect(() => setMounted(true), []);

  const spaceSchema = yup.object().shape({
    name: yup.string().required("Space Name is required.")
      .min(3, "Space Name must be at least 3 characters.")
      .max(50, "Space Name must be less than 50 characters.")
      .matches(/^[A-Za-z]+$/, "Space Name cannot contain special characters or numbers."),

  });

  const wishlistSchema = yup.object().shape({
    name: yup.string().required("Wishlist Name is required.")
      .min(3, "Wishlist Name must be at least 3 characters.")
      .max(50, "Wishlist Name must be less than 50 characters.")
      .matches(/^[A-Za-z]+$/, "Wishlist Name cannot contain special characters or numbers."),

  });

  const {
    control: spaceControl,
    handleSubmit: handleSubmitSpaceForm,
    setValue: setSpaceValue,
    reset: resetSpaceForm,
    formState: { errors: spaceErrors },
  } = useForm({
    resolver: yupResolver(spaceSchema),
    defaultValues: { name: "" },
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


  const [openCategory, setOpenCategory] = useState("");




  const [wishlistData, setWishlistData] = useState<any[]>([]);
  useEffect(() => {
    if (wishlistData.length > 0 && !openCategory) {
      setOpenCategory(wishlistData[0].name); // 👈 Set first category open by default
    }
  }, [wishlistData]);

  const wishlistCount = useAppSelector((state) => state.wishlistcount?.count || 0);

  const fetchData = () => {
    setIsLoading(true);
    axiosInstance
      .get(`/v1/favorite-product/get-all`)
      .then((response) => {
        if (response.data.success) {
          const items = response.data.data?.items || [];
          const favorites = items.map((fav: any) => ({
            ...fav.product,
            favorite_id: fav.favorite_id // keep favorite_id if needed for deletion
          }));

          setWishlistData([{
            id: 'favorite-list',
            name: 'My Favorites',
            products: favorites
          }]);
          setIsLoading(false);
        } else {
          setIsLoading(false);
          setWishlistData([]);
        }
      })
      .catch((error) => {
        setIsLoading(false);
        console.error("Error fetching favorites:", error);
        setWishlistData([]);
      });
  };
  useEffect(() => {
    fetchData();
    getAllSpace();
    // refresh wishlist count badge
    dispatch(fetchWishlistCount() as any);
  }, [])

  const handleremovecart = (item: any) => {
    try {
      setIsLoading(true);
      axiosInstance
        .delete(`/v1/favorite-product/delete/${item.id}`)
        .then((response) => {
          if (response.data.success) {
            toast.success("Removed from favorites");
            fetchData();
            dispatch(fetchWishlistCount() as any);
          } else {
            toast.error(response.data.message || "Failed to remove");
          }
        })
        .catch((error) => {
          console.error(error);
          toast.error("Action failed");
        })
        .finally(() => {
          setIsLoading(false);
        });
    } catch (error) {
      console.error(error);
    }
  };
  useEffect(() => {
    if (editWishlist) {
      setWishlistValue("name", editWishlist.name);
    } else {
      resetWishlistForm(); // clear the form when adding a new wishlist
    }
  }, [editWishlist, setWishlistValue, resetWishlistForm]);

  const handleClearCart = () => {
    try {
      setIsLoading(true);
      axiosInstance
        .delete(`v1/product-spaces/clear-cart?type=wishlist`)
        .then((response) => {
          if (response.data.success) {
            getAllSpace();
            setWishlistData([]);
            toast.success(response?.data?.message);
            setIsLoading(false);
            // update wishlist count after clear
            dispatch(fetchWishlistCount() as any);
          } else {
            setWishlistData([]);
            toast.error(response?.data?.message);
            setIsLoading(false);
          }
        })
        .catch((error) => {
          console.error(error);
        });
    } catch (error) {
      console.error(error);
    }
  };
  // size/options are computed per-item below
  return (
    <>
      {isLoading ? <WishlistSkeleton /> : (
        <section className="bg-white relative w-full h-auto min-h-[481px] rounded-none">
          <div className="flex flex-col p-5 gap-0">
            {/* Header */}
            {(() => {
              const totalProducts = wishlistData?.reduce((sum, cat) => sum + (cat.products?.length || 0), 0) || 0;
              if (totalProducts === 0) return null;
              
              return (
                <>
                  <div className="hidden lg:flex w-full flex-col md:flex-row md:items-center md:justify-between gap-4 mb-2">
                    <div className="flex items-center justify-start mr-4">
                      <h2 className="text-lg font-bold mb-0 font-serif">
                        My Wishlist ({wishlistCount})
                      </h2>
                    </div>
                  </div>
                  <div className="w-full border-t border-gray-100 my-2 lg:block hidden" />
                </>
              );
            })()}

            {/* List Content */}
            {(() => {
              const totalProducts = wishlistData?.reduce((sum, cat) => sum + (cat.products?.length || 0), 0) || 0;
              return totalProducts === 0;
            })() ? (
              <div className="flex flex-col items-center justify-center p-6 lg:p-20 min-h-[60vh] bg-white rounded-none">
                <div className="relative mb-12 flex flex-col items-center group">
                  {/* Decorative background circle */}
                  <div className="w-36 h-36 lg:w-52 lg:h-52 bg-[#F3F8FA]/50 rounded-full flex items-center justify-center transition-transform group-hover:scale-105 duration-500 shadow-inner relative">
                    <div className="relative">
                      <Heart size={80} className="text-primary lg:w-24 lg:h-24" strokeWidth={1.5} />
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pt-2 pl-2">
                        <Plus size={24} strokeWidth={4} className="text-primary lg:w-6 lg:h-6" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 text-center max-w-md">
                  <h1 className="text-[24px] lg:text-3xl font-black text-[#1F2A37] tracking-tight">Your Wishlist is Empty</h1>
                  <p className="text-gray-400 text-[14px] lg:text-base font-medium leading-relaxed">
                    Save the items that inspire you. Explore our premium collections and build your dream gallery.
                  </p>
                </div>

                <div className="mt-12 flex flex-col items-center gap-6 w-full max-w-[240px] lg:max-w-[320px]">
                  <Button
                    onClick={() => router.push("/")}
                    className="bg-primary hover:bg-[#E67E22] text-white font-bold py-5 px-12 rounded-[8px] transition-all uppercase tracking-[2px] text-[11px] lg:text-xs w-full shadow-lg active:scale-95"
                  >
                    DISCOVER PRODUCTS
                  </Button>
                </div>
              </div>
            ) : (
              <div className="w-full space-y-6">
                {wishlistData?.map((category, idx) => {
                  const isOpen = openCategory === category.name;
                  return (
                    <div key={idx} className={cn("rounded-none overflow-hidden bg-white", category.name !== 'My Favorites' ? "border border-gray-100 shadow-sm" : "border-none shadow-none")}>
                      {category.name !== 'My Favorites' && (
                        <div
                          onClick={() => setOpenCategory(isOpen ? null : category.name)}
                          className="w-full flex items-center justify-between bg-gray-50/80 px-5 py-4 transition-colors hover:bg-gray-100 border-b border-gray-100 cursor-pointer"
                        >
                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-gray-900 tracking-tight text-base">
                                {category.name}
                              </span>
                              <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold">
                                {category?.products?.length || 0}
                              </span>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditWishlist(category);
                                setNewWishlist(true);
                              }}
                              className="p-1.5 text-gray-400 hover:text-primary transition-colors rounded-none bg-white border border-gray-100 shadow-sm"
                            >
                              <Pencil size={12} />
                            </button>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="w-5 h-5 text-gray-400" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-gray-400" />
                          )}
                        </div>
                      )}

                      {/* Category Products */}
                      {isOpen && (
                        <div className="p-0 space-y-4 bg-white">
                          {Array.isArray(category?.products) && category.products.map((item: any) => (
                            <div
                              key={item.id}
                              className="flex flex-row items-start gap-3 sm:gap-6 p-3 sm:p-5 border border-gray-100 rounded-none relative transition-all hover:bg-gray-50/10 group bg-white"
                            >
                              {/* Product Image */}
                              <div className="w-20 h-20 sm:w-32 sm:h-32 relative flex-shrink-0 bg-gray-50 rounded-lg sm:rounded-none border border-gray-100 overflow-hidden">
                                <img
                                  src={item.primary_image || "/Logo.png"}
                                  alt={item.name}
                                  className="w-full h-full object-contain mix-blend-multiply"
                                />
                              </div>

                              {/* Product Info (Center) */}
                              <div className="flex-1 flex flex-col min-w-0">
                                <h3 className="font-bold text-gray-800 text-[11px] sm:text-base leading-tight group-hover:text-primary transition-colors truncate">
                                  {item.name}
                                </h3>
                                <p className="text-[9px] sm:text-xs text-gray-500 font-medium mt-0.5">
                                  {(item.product_values || []).find((a: any) => a.parent_attribute?.name === "Size")?.value || "600 × 600 mm"}
                                </p>

                                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-2 sm:mt-4">
                                  <div className="flex items-center">
                                    {[...Array(5)].map((_, i) => (
                                      <Star
                                        key={i}
                                        size={10}
                                        className={cn(i < Math.round(item.rating || 4.5) ? "text-yellow-400 fill-yellow-400" : "text-gray-200")}
                                      />
                                    ))}
                                    <span className="text-[8px] sm:text-[10px] text-gray-400 ml-1 font-medium font-mono">({item.reviews || 132})</span>
                                  </div>

                                  <div className="flex items-center gap-1 bg-gray-50 px-1.5 py-0.5 rounded-full border border-gray-100">
                                    <Package size={8} className="text-orange-400" />
                                    <span className="text-[8px] sm:text-[10px] font-bold text-gray-500">2+ Sizes</span>
                                  </div>

                                  <div className="flex items-center gap-1 bg-gray-50 px-1.5 py-0.5 rounded-full border border-gray-100">
                                    <img src="/coloricon.png" alt="" className="w-2 sm:w-2.5 h-2 sm:h-2.5" />
                                    <span className="text-[8px] sm:text-[10px] font-bold text-gray-500">3+ Options</span>
                                  </div>
                                </div>

                                <div className="mt-2 sm:mt-5 flex items-baseline gap-3 sm:gap-6">
                                  <div className="flex items-baseline gap-0.5">
                                    <span className="text-[10px] sm:text-sm font-bold text-gray-900 leading-none">₹{item.price_per_sqft || (item.price / 15).toFixed(0)}</span>
                                    <span className="text-[8px] sm:text-[10px] text-gray-400 font-medium">/Sq. Ft</span>
                                  </div>
                                  <div className="text-sm sm:text-lg font-black text-gray-900 leading-none">
                                    ₹{item.price?.toLocaleString() || "1,36,075"}
                                  </div>
                                </div>
                              </div>

                              {/* Actions (Right) */}
                              <div className="flex flex-col items-end justify-between self-stretch min-w-[70px] sm:min-w-[130px]">
                                <Button
                                  onClick={() => handleWishlistCartAction(item)}
                                  className="w-full sm:w-auto bg-[#FF8A00] hover:bg-orange-600 text-white font-bold rounded-lg px-2 sm:px-6 py-1.5 sm:py-2.5 h-auto text-[9px] sm:text-sm transition-all shadow-sm active:scale-95"
                                >
                                  {isItemInCart(item?.id) ? "View" : "Add to Cart"}
                                </Button>

                                <button
                                  onClick={() => handleremovecart(item)}
                                  className="text-[9px] sm:text-[11px] font-bold text-gray-400 hover:text-red-500 transition-colors uppercase tracking-wider cursor-pointer p-1"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Global Dialogs */}
      <AddToCart
        open={open}
        spaceData={spaceData}
        onOpenChange={setOpen}
        title="Move product to Cart"
        onCreateSpace={handleCreateSpace}
        onAddToCart={handleAddToCart}
        onSkipContinue={handleSkip}
        onSelectSpace={setSelectedSpaces}
        selectedSpacesId={selectedSpaces}
        loading={isLoading}
      />

      <CommonDialog
        open={newSpace}
        onOpenChange={(open) => {
          setNewSpace(open);
          if (!open) resetSpaceForm();
        }}
        title="Create New Delivery Space"
        onSubmit={handleSubmitSpaceForm(handleSubmitSpace)}
        loading={isLoading}
        widthClass="md:w-md"
      >
        <RHFInput
          control={spaceControl}
          name="name"
          label="Space Name"
          placeholder="e.g. Master Bedroom, Kitchen Renovation"
          mandatory={true}
        />
      </CommonDialog>

      <CommonDialog
        open={newWishlist}
        onOpenChange={(open) => {
          setNewWishlist(open);
          if (!open) setEditWishlist(null)
          resetWishlistForm();
        }}
        title={editWishlist ? "Edit Wishlist Name" : "Create New Collection"}
        onSubmit={handleSubmitWishlistForm(handleSubmitWishlist)}
        loading={isLoading}
        widthClass="md:w-md"
      >
        <RHFInput
          control={wishlistControl}
          name="name"
          label="Wishlist Identifier"
          placeholder="e.g. Dream Home Tiles"
          mandatory={true}
        />
      </CommonDialog>
    </>
  );
}
