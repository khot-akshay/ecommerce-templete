"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Star,
  Truck,
  Info,
  PhoneCall,
  MessageCircle,
  ArrowRight,
  ChevronRight,
  Droplets,
  Pencil,
  Leaf,
  ShieldCheck,
  BadgeCheck,
  StarHalf,
  ShoppingCart,
  Heart,
  Search,
  ArrowLeft
} from "lucide-react";

import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import axiosInstance from "@/config/service/axios";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import ValueSection from "@/app/values/page";
import ProductCard from "@/components/productCard/page";
import CommonDialog from "@/components/createspaceDialog/page";
import RHFInput from "@/components/hooks/RHFInput";
import ProductSkeleton from "@/components/skeletons/ProductSkeleton";
import PageSkeleton from "@/components/skeletons/PageSkeleton";
import { useForm } from "react-hook-form";
import AddToCart from "@/components/addcartdialog/page";
import { toast } from "react-toastify";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useDispatch } from "react-redux";
import { useAppSelector } from "@/store/hooks";
import { incrementCount } from "@/store/cartcount";
import { actions as cartActions } from "@/store/cart";
import { addToCartAPI } from "@/services/cartService";
import { createSpaceAPI } from "@/services/spaceService";
import { saveGuestSpace, getGuestSpaces } from "@/utils/spaceStorage";
import { dedupeSpacesByName } from "@/utils/spaceStorage";
import ProductReview from "../productreviews/page";
import ProductFAQPage from "../productfaq/page";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { fetchWishlistCount, incrementWishlistCount, decrementWishlistCount } from "@/store/wishlistcount";

const getAttrByCode = (values: any[], code: string) => {
  return values?.find((v: any) => (v.attribute_code || v.parent_attribute?.code) === code);
};

const getAttrByName = (values: any[], name: string) => {
  const normalized = name.toLowerCase();
  return values?.find((v: any) => (v.attribute_name?.toLowerCase() === normalized) || (v.parent_attribute?.name?.toLowerCase() === normalized));
};

// Component that uses useSearchParams - needs to be wrapped in Suspense
function ProductDetailWithSearchParams() {
  const searchParams = useSearchParams();
  const serchid = searchParams.get("id");
  const [selectedSpaces, setSelectedSpaces] = useState<number[]>([]);

  // UI / form states kept as before
  const [pincode, setPincode] = useState("");
  const [status, setStatus] = useState<null | "success" | "error">(null);
  const [message, setMessage] = useState("");
  const [pincodeMessage, setPincodeMessage] = useState('');
  const [error, setError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [newSpace, setNewSpace] = useState(false);
  const [isProductLoading, setIsProductLoading] = useState(true);

  // Product states
  const [productData, setProductData] = useState<any>(null);
  const [spaceData, setSpaceData] = useState<any[]>([]);

  // Get authentication status
  const dispatch = useDispatch();
  const isLoggedIn = useAppSelector((state) => state.userAccount?.isLogin || false);
  const accessToken = useAppSelector((state) => state.userAccount?.accessToken);
  const cartItems = useAppSelector((state) => state.cartlist?.data || []);
  const wishlistCount = useAppSelector((state) => state.wishlistcount?.count || 0);

  const isCurrentProductWishlisted = useMemo(() => {
    return productData?.favorite?.status === "active";
  }, [productData]);

  const handleWishlistToggle = async () => {
    if (!isLoggedIn) {
      toast.info("Please login to manage wishlist");
      return;
    }

    const productId = productData?.id;
    if (!productId) return;

    // Optimistic Update
    const wasWishlisted = isCurrentProductWishlisted;
    setProductData((prev: any) => ({
      ...prev,
      favorite: { ...prev?.favorite, status: wasWishlisted ? "inactive" : "active" }
    }));

    try {
      if (wasWishlisted) {
        const resp = await axiosInstance.delete(`/v1/favorite-product/delete/${productId}`);
        if (resp.data.success) {
          toast.success("Removed from favorites");
          dispatch(decrementWishlistCount(1));
        } else {
          throw new Error(resp.data.message);
        }
      } else {
        const resp = await axiosInstance.post(`/v1/favorite-product/add`, { product_id: productId });
        if (resp.data.success) {
          toast.success("Added to favorites");
          dispatch(incrementWishlistCount(1));
        } else {
          throw new Error(resp.data.message);
        }
      }
    } catch (err: any) {
      toast.error(err.message || "Action failed");
      // Revert state
      setProductData((prev: any) => ({
        ...prev,
        favorite: { ...prev?.favorite, status: wasWishlisted ? "active" : "inactive" }
      }));
    }
  };

  const handleSubmitSpace = async (data: any) => {
    setIsLoading(true);

    try {
      // Check if user is logged in
      if (isLoggedIn && accessToken) {
        // User is logged in - call API
        const createdSpace = await createSpaceAPI({
          name: data?.name,
          type: "space",
        });

        if (createdSpace) {
          toast.success("Space created successfully!");

          // Save space to localStorage even when logged in
          const cs = createdSpace as any;
          if (cs.id) {
            saveGuestSpace({
              id: cs.id,
              name: data?.name,
              type: "space",
            });
          } else {
            saveGuestSpace({
              name: data?.name,
              type: "space",
            });
          }

          getAllSpace();
          setNewSpace(false);
          setIsLoading(false);
        } else {
          toast.error("Failed to create space");
          setIsLoading(false);
        }
      } else {
        // User is not logged in - store in localStorage
        const savedSpaces = saveGuestSpace({
          name: data?.name,
          type: "space",
        });

        if (savedSpaces.length > 0) {
          toast.success("Space saved! It will be synced when you log in.");
          // Update local space data to include guest spaces
          const guestSpaces = getGuestSpaces();
          const allSpaces = dedupeSpacesByName([...spaceData, ...guestSpaces]);
          setSpaceData(allSpaces);
          setNewSpace(false);
          setIsLoading(false);
        } else {
          toast.error("Failed to save space");
          setIsLoading(false);
        }
      }
    } catch (err) {
      console.error("Error:", err);
      toast.error("Something went wrong");
      setIsLoading(false);
    }
  };


  const getAllSpace = () => {
    setIsLoading(true);

    // If user is logged in, fetch from API
    if (isLoggedIn && accessToken) {
      axiosInstance
        .get(`/v1/product-spaces/get-all?type=space`)
        .then((response) => {
          if (response.data.success) {
            const prod = response?.data?.data?.spaces || [];
            // Merge with guest spaces if any
            const guestSpaces = getGuestSpaces();
            const allSpaces = dedupeSpacesByName([...prod, ...guestSpaces]);
            setSpaceData(allSpaces);
            setIsLoading(false);
          } else {
            // If API fails, still show guest spaces
            const guestSpaces = getGuestSpaces();
            setSpaceData(dedupeSpacesByName(guestSpaces));
            setIsLoading(false);
            setError(true);
          }
        })
        .catch((err) => {
          console.error(err);
          // If API fails, still show guest spaces
          const guestSpaces = getGuestSpaces();
          setSpaceData(dedupeSpacesByName(guestSpaces));
          setIsLoading(false);
          setError(true);
        });
    } else {
      // User is not logged in - only show guest spaces
      const guestSpaces = getGuestSpaces();
      setSpaceData(dedupeSpacesByName(guestSpaces));
      setIsLoading(false);
    }
  };

  const handleAddToCart = async () => {
    if (!selectedChild) {
      toast.error("Please select a product variant first");
      return;
    }
    const spaceIds = selectedSpaces || null;
    try {
      setIsLoading(true);

      const quantity = Number(boxes) > 0 ? Number(boxes) : 1;

      // Determine which spaces to use (default to current selection)
      const effectiveSpaceIds = Array.isArray(spaceIds) ? spaceIds : [];

      // Get space information if a space is selected
      let selectedSpaceInfo = null;

      if (effectiveSpaceIds.length > 0) {
        const spaceId = effectiveSpaceIds[0];
        // Find space in spaceData to get space name
        const space = spaceData.find((s: any) => s.id === spaceId || s.tempId === spaceId);
        if (space) {
          selectedSpaceInfo = {
            spaceId: space.id || space.tempId,
            spaceName: space.name,
          };
        }
      }

      const getCleanPrice = (val: any) => {
        if (!val) return null;
        const parsed = parseFloat(val);
        return isFinite(parsed) && parsed > 0 ? parsed : null;
      };

      const productForCart = {
        id: selectedChild.id || productData?.id,
        name: selectedChild.name || productData?.name,
        price: getCleanPrice(selectedChild.price_per_box) ?? getCleanPrice(selectedChild.price) ?? getCleanPrice(selectedChild.price_per_sqft) ?? getCleanPrice(productData?.price_per_box) ?? getCleanPrice(productData?.price) ?? getCleanPrice(productData?.price_per_sqft) ?? 0,
        special_price: getCleanPrice(selectedChild.special_price) ?? getCleanPrice(selectedChild.price_per_box) ?? getCleanPrice(selectedChild.price) ?? getCleanPrice(selectedChild.price_per_sqft) ?? getCleanPrice(productData?.special_price) ?? getCleanPrice(productData?.price_per_box) ?? getCleanPrice(productData?.price) ?? getCleanPrice(productData?.price_per_sqft) ?? 0,
        on_discount: !!selectedChild.on_discount || !!productData?.on_discount,
        primary_image: selectedChild.primary_image || (selectedChild.images && selectedChild.images[0]?.image) || productData?.primary_image || (productData?.images && productData?.images[0]?.image) || null,
        product_values: selectedChild.product_values || productData?.product_values || [],
        price_per_box: getCleanPrice(selectedChild.price_per_box) ?? getCleanPrice(productData?.price_per_box),
        price_per_sqft: getCleanPrice(selectedChild.price_per_sqft) ?? getCleanPrice(productData?.price_per_sqft),
        spaceId: selectedSpaceInfo?.spaceId || null,
        spaceName: selectedSpaceInfo?.spaceName || null,
      };


      // If user is logged in and space is selected, store on server first
      if (isLoggedIn && accessToken && effectiveSpaceIds.length > 0) {
        try {
          await axiosInstance.post(`/v1/product-spaces/add`, {
            space_id: effectiveSpaceIds[0],
            product_ids: [selectedChild.id],
          });
        } catch (err) {
          // Server store failed – continue to update local cart so UX isn't blocked
          console.error("Server add-to-cart failed:", err);
        }
      }

      // If user is logged in, sync with backend cart
      if (isLoggedIn && accessToken) {
        try {
          const apiSuccess = await addToCartAPI(productForCart, quantity);
          if (!apiSuccess) {
            console.warn("Failed to add to backend cart, but continuing with local cart");
          }
        } catch (err) {
          console.error("Error adding to backend cart:", err);
          // Continue with local cart even if backend fails
        }
      }

      // Always update local Redux cart (persisted to localStorage)
      // This works for both guest and logged-in users
      // The spaceId and spaceName are preserved here
      dispatch(cartActions.addToCart(productForCart, quantity));
      dispatch(incrementCount(quantity));

      // NEW: Move behavior (if wishlisted, remove from favorite)
      if (isCurrentProductWishlisted) {
        axiosInstance.delete(`/v1/favorite-product/delete/${productData?.id}`)
          .then(() => {
            setProductData((prev: any) => ({
              ...prev,
              favorite: { ...prev?.favorite, status: "inactive" }
            }));
            dispatch(decrementWishlistCount(1));
          })
          .catch(err => console.error("Failed to remove from wishlist after adding to cart", err));
      }

      toast.success(selectedSpaceInfo ? `Product added to ${selectedSpaceInfo.spaceName}` : "Product added to cart");
      setOpen(false);
    } catch (error) {
      console.error("Error adding to cart:", error);
      toast.error("Failed to add to cart");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getAllSpace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn, accessToken]);

  const spaceSchema = yup.object().shape({
    name: yup.string().required("Space Name is required.").min(3, "Space Name must be at least 3 characters.")
      .max(50, "Space Name must be less than 50 characters.")
      .matches(/^[A-Za-z]+$/, "Space Name cannot contain special characters or numbers."),

  });
  const { control, setValue, watch, reset, handleSubmit, register, formState: { errors } } = useForm({
    resolver: yupResolver(spaceSchema),
    defaultValues: { name: "" },
  });

  const [selectedChild, setSelectedChild] = useState<any>(null);
  const [mobileActiveTab, setMobileActiveTab] = useState("Specification");
  const isProductInCart = useMemo(() => {
    if (!selectedChild) return false;
    return cartItems?.some((item: any) => item.id === selectedChild.id);
  }, [cartItems, selectedChild]);
  const [mainImage, setMainImage] = useState<string | null>(null);
  const [thumbnailList, setThumbnailList] = useState<string[]>([]);
  const [boxes, setBoxes] = useState("");
  const [totalPrice, setTotalPrice] = useState(0);

  const features = [
    {
      icon: <Droplets className="w-6 h-6 text-orange-500" />,
      title: "Water-Resistant",
    },
    {
      icon: <Pencil className="w-6 h-6 text-orange-500" />,
      title: "Scratch Resistance",
    },
    {
      icon: <Truck className="w-6 h-6 text-orange-500" />,
      title: "Doorstep Delivery",
    },
    {
      icon: <Leaf className="w-6 h-6 text-orange-500" />,
      title: "Eco-Friendly Material",
    },
    {
      icon: <ShieldCheck className="w-6 h-6 text-orange-500" />,
      title: "No Cost EMI",
    },
    {
      icon: <BadgeCheck className="w-6 h-6 text-orange-500" />,
      title: "Warranty Coverage",
    },
  ];

  const staticProducts = [
    {
      id: "s1",
      name: "Static Product 1",
      image: "/toppicstyle/kitchen.jpg",
      price_sqft: 100,
      oldPrice: 120,
      discount: 20,
      label: "Hot",
      rating: 4.5,
      reviews: 10,
      unit: "sqft",
      boxPrice: 500,
    },
    {
      id: "s2",
      name: "Static Product 2",
      image: "/toppicstyle/kitchen.jpg",
      price_sqft: 150,
      oldPrice: 170,
      discount: 20,
      label: "New",
      rating: 4.8,
      reviews: 15,
      unit: "sqft",
      boxPrice: 700,
    },
    {
      id: "s3",
      name: "Static Product 2",
      image: "/toppicstyle/kitchen.jpg",
      price_sqft: 150,
      oldPrice: 170,
      discount: 20,
      label: "New",
      rating: 4.8,
      reviews: 15,
      unit: "sqft",
      boxPrice: 700,
    },
    {
      id: "s4",
      name: "Static Product 2",
      image: "/toppicstyle/kitchen.jpg",
      price_sqft: 150,
      oldPrice: 170,
      discount: 20,
      label: "New",
      rating: 4.8,
      reviews: 15,
      unit: "sqft",
      boxPrice: 700,
    },
    // Add 2–3 more objects similarly
  ];

  const [homePageData, setHomePageData] = useState<any[]>([]);
  const [simpleData, setSimpleData] = useState<any[]>([]);


  const fetchSimilarProductData = () => {
    axiosInstance
      .get(`/v1/product/get-all`)
      .then((response) => {
        if (response.data.success) {
          setHomePageData(response.data.data?.data);
        } else {
          setHomePageData([]);
          setError(true);
        }
      })
      .catch((error) => {
        console.error(error);
        setError(true);
      });
  };

  useEffect(() => {
    fetchSimilarProductData();
  }, []);


  useEffect(() => {
    if (homePageData && homePageData.length > 0) {
      const extracted = homePageData.map((e: any) => {
        // 🟩 FIX: move inside the map so 'e' exists here
        const allValues =
          e.child_product?.flatMap((child: any) => child.product_values || []) || [];
        // ✅ Get first child size value safely
        const firstChildSize =
          e.child_product?.[0]?.product_values?.find(
            (attr: any) => attr.attribute_name?.toLowerCase() === "size"
          )?.value || null;
        const data = e.child_product
        const status = e.favorite?.status
        const space_id = e.favorite?.space_id
        return {
          id: e.id,
          name: e.name,
          image: e.primary_image,
          price_sqft: e.price_per_sqft,
          oldPrice: e.price_per_sqft,
          discount: e.price_per_sqft,
          label: e.price_per_sqft,
          rating: e.ratings,
          reviews: e.total_ratings,
          unit: e.price_per_sqft,
          boxPrice: e.price_per_sqft,
          product_values: allValues,
          firstChildSize,
          data,// ✅ now this works correctly
          status,
          space_id

        };
      });

      setSimpleData(extracted);
    } else {
      // if no dynamic data, just use static
      setSimpleData(staticProducts);
    }
  }, [homePageData]);


  const staticAccessories = [
    {
      id: "s1",
      name: "Static Product 1",
      image: "/toppicstyle/kitchen.jpg",
      price_sqft: 100,
      oldPrice: 120,
      discount: 20,
      label: "Hot",
      rating: 4.5,
      reviews: 10,
      unit: "sqft",
      boxPrice: 500,
    },
    {
      id: "s2",
      name: "Static Product 2",
      image: "/toppicstyle/kitchen.jpg",
      price_sqft: 150,
      oldPrice: 170,
      discount: 20,
      label: "New",
      rating: 4.8,
      reviews: 15,
      unit: "sqft",
      boxPrice: 700,
    },
    {
      id: "s3",
      name: "Static Product 2",
      image: "/toppicstyle/kitchen.jpg",
      price_sqft: 150,
      oldPrice: 170,
      discount: 20,
      label: "New",
      rating: 4.8,
      reviews: 15,
      unit: "sqft",
      boxPrice: 700,
    },
    {
      id: "s4",
      name: "Static Product 2",
      image: "/toppicstyle/kitchen.jpg",
      price_sqft: 150,
      oldPrice: 170,
      discount: 20,
      label: "New",
      rating: 4.8,
      reviews: 15,
      unit: "sqft",
      boxPrice: 700,
    },
    // Add 2–3 more objects similarly
  ];
  const [AccessoriesData, setAccessoriesData] = useState<any[]>([]);
  const [simpleAccessories, setSimpleAccessories] = useState<any[]>([]);

  useEffect(() => {
    if (AccessoriesData && AccessoriesData.length > 0) {
      const extracted = AccessoriesData.map((e: any) => ({
        id: e.id,
        name: e.name,
        image: e.primary_image,
        price_sqft: e.price_per_sqft,
        oldPrice: e.price_per_sqft,
        discount: e.price_per_sqft,
        label: e.price_per_sqft,
        rating: e.price_per_sqft,
        reviews: e.price_per_sqft,
        unit: e.price_per_sqft,
        boxPrice: e.price_per_sqft,
      }));

      // Merge with static Accessories
      setSimpleAccessories([...extracted, ...staticAccessories]);
    } else {
      // if no dynamic data, just use static
      setSimpleAccessories(staticAccessories);
    }
  }, [AccessoriesData]);

  // fetch product and initialize selected child + thumbnails
  const fetchData = () => {
    setIsProductLoading(true);
    axiosInstance
      .get(`/v1/product/get-by-id/${serchid}`)
      .then((response) => {
        if (response.data.success) {
          const prod = response?.data?.data;
          setProductData(prod);

          // pick first child product if exists else parent
          const firstChild =
            Array.isArray(prod?.child_product) && prod.child_product.length > 0
              ? prod.child_product[0]
              : null;

          const initialSelected = firstChild || prod;
          setSelectedChild(initialSelected);

          // initial main image: child.primary_image -> child.images[0] -> parent.primary_image -> parent.images[0]
          const initialMain =
            initialSelected?.primary_image ||
            (initialSelected?.images && initialSelected.images[0]?.image) ||
            prod?.primary_image ||
            (prod?.images && prod.images[0]?.image) ||
            null;
          setMainImage(initialMain);

          // build thumbnails:
          const thumbs: string[] = [];

          // Add selected child's images or primary image first
          if (initialSelected?.images && initialSelected.images.length) {
            initialSelected.images.forEach((imgObj: any) => {
              if (imgObj?.image && !thumbs.includes(imgObj.image))
                thumbs.push(imgObj.image);
            });
          } else if (initialSelected?.primary_image) {
            thumbs.push(initialSelected.primary_image);
          }

          // Always add every child primary_image (so user can click to switch variant)
          if (Array.isArray(prod.child_product)) {
            prod.child_product.forEach((child: any) => {
              if (child.primary_image && !thumbs.includes(child.primary_image))
                thumbs.push(child.primary_image);
            });
          }

          // Add parent images
          if (Array.isArray(prod.images)) {
            prod.images.forEach((imgObj: any) => {
              if (imgObj?.image && !thumbs.includes(imgObj.image))
                thumbs.push(imgObj.image);
            });
          }

          setThumbnailList(thumbs);
          setIsProductLoading(false);
        } else {
          setIsProductLoading(false);
          setError(true);
        }
      })
      .catch((err) => {
        console.error(err);
        setIsProductLoading(false);
        setError(true);
      });
  };

  useEffect(() => {
    if (serchid) fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serchid]);
  const router = useRouter();
  const push = router.push;

  const handlePrimaryCtaClick = () => {
    if (isProductInCart) {
      push("/carts");
      return;
    }
    setOpen(true);
  };



  const handleBuyNow = async () => {
    if (!selectedChild) {
      return;
    }

    try {
      setIsLoading(true);

      const quantity = Number(boxes) > 0 ? Number(boxes) : 1;

      // Get space information if a space is selected (optional for Buy Now)
      const spaceIds = selectedSpaces || [];
      const effectiveSpaceIds = Array.isArray(spaceIds) ? spaceIds : [];

      let selectedSpaceInfo = null;
      if (effectiveSpaceIds.length > 0) {
        const spaceId = effectiveSpaceIds[0];
        const space = spaceData.find((s: any) => s.id === spaceId || s.tempId === spaceId);
        if (space) {
          selectedSpaceInfo = {
            spaceId: space.id || space.tempId,
            spaceName: space.name,
          };
        }
      }

      const getCleanPrice = (val: any) => {
        if (!val) return null;
        const parsed = parseFloat(val);
        return isFinite(parsed) && parsed > 0 ? parsed : null;
      };

      const productForCart = {
        id: selectedChild.id || productData?.id,
        name: selectedChild.name || productData?.name,
        price: getCleanPrice(selectedChild.price_per_box) ?? getCleanPrice(selectedChild.price) ?? getCleanPrice(selectedChild.price_per_sqft) ?? getCleanPrice(productData?.price_per_box) ?? getCleanPrice(productData?.price) ?? getCleanPrice(productData?.price_per_sqft) ?? 0,
        special_price: getCleanPrice(selectedChild.special_price) ?? getCleanPrice(selectedChild.price_per_box) ?? getCleanPrice(selectedChild.price) ?? getCleanPrice(selectedChild.price_per_sqft) ?? getCleanPrice(productData?.special_price) ?? getCleanPrice(productData?.price_per_box) ?? getCleanPrice(productData?.price) ?? getCleanPrice(productData?.price_per_sqft) ?? 0,
        on_discount: !!selectedChild.on_discount || !!productData?.on_discount,
        primary_image: selectedChild.primary_image || (selectedChild.images && selectedChild.images[0]?.image) || productData?.primary_image || (productData?.images && productData?.images[0]?.image) || null,
        product_values: selectedChild.product_values || productData?.product_values || [],
        price_per_box: getCleanPrice(selectedChild.price_per_box) ?? getCleanPrice(productData?.price_per_box),
        price_per_sqft: getCleanPrice(selectedChild.price_per_sqft) ?? getCleanPrice(productData?.price_per_sqft),
        spaceId: selectedSpaceInfo?.spaceId || null,
        spaceName: selectedSpaceInfo?.spaceName || null,
      };

      // If user is logged in and space is selected, store on server first
      if (isLoggedIn && accessToken && effectiveSpaceIds.length > 0) {
        try {
          await axiosInstance.post(`/v1/product-spaces/add`, {
            space_id: effectiveSpaceIds[0],
            product_ids: [selectedChild.id],
          });
        } catch (err) {
          console.error("Server add-to-cart failed:", err);
        }
      }

      // If user is logged in, sync with backend cart
      if (isLoggedIn && accessToken) {
        try {
          const apiSuccess = await addToCartAPI(productForCart, quantity);
          if (!apiSuccess) {
            console.warn("Failed to add to backend cart, but continuing with local cart");
          }
        } catch (err) {
          console.error("Error adding to backend cart:", err);
        }
      }

      // Always update local Redux cart (persisted to localStorage)
      dispatch(cartActions.addToCart(productForCart, quantity));
      dispatch(incrementCount(quantity));

      toast.success("Product added to cart");

      // Clear buy now intent if it exists
      localStorage.removeItem("buyNowIntent");

      // Navigate to cart page immediately
      push("/carts");
    } catch (error) {
      console.error("Error in Buy Now:", error);
      toast.error("Failed to add product to cart");
    } finally {
      setIsLoading(false);
    }
  };

  // Check for pending buy now intent after login
  useEffect(() => {
    if (isLoggedIn && accessToken && selectedChild) {
      const buyNowIntentStr = localStorage.getItem("buyNowIntent");
      if (buyNowIntentStr) {
        try {
          const buyNowIntent = JSON.parse(buyNowIntentStr);
          // Check if intent is for current product and not too old (5 minutes)
          const intentAge = Date.now() - buyNowIntent.timestamp;
          if (buyNowIntent.productId === selectedChild.id && intentAge < 5 * 60 * 1000) {
            // Execute buy now automatically
            setTimeout(() => {
              handleBuyNow();
            }, 500); // Small delay to ensure state is updated
          } else {
            // Clear old intent
            localStorage.removeItem("buyNowIntent");
          }
        } catch (err) {
          console.error("Error parsing buy now intent:", err);
          localStorage.removeItem("buyNowIntent");
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn, accessToken, selectedChild?.id]);

  const handlegotoproduct = (id: any) => {
    push(`/ProductList/product?id=${id}`)

  }
  const handleThumbnailClick = (input: any) => {
    let matchedChild = null;

    // Case 1: input is a string (image URL)
    if (typeof input === "string") {
      matchedChild =
        productData?.child_product?.find((c: any) => c.primary_image === input) ||
        null;
    }

    // Case 2: input is a child object
    else if (typeof input === "object" && input !== null) {
      matchedChild = input;
    }

    if (matchedChild) {
      setSelectedChild(matchedChild);

      const newMain =
        matchedChild.primary_image ||
        matchedChild.images?.[0]?.image ||
        (typeof input === "string" ? input : productData?.primary_image);
      setMainImage(newMain);

      const newThumbs: any[] = [];

      // collect child’s own images
      if (matchedChild.images?.length) {
        matchedChild.images.forEach((i: any) => {
          if (i?.image && !newThumbs.includes(i.image)) newThumbs.push(i.image);
        });
      } else if (matchedChild.primary_image) {
        newThumbs.push(matchedChild.primary_image);
      }

      // include siblings’ images (for other color variants)
      productData?.child_product?.forEach((child: any) => {
        if (child.primary_image && !newThumbs.includes(child.primary_image)) {
          newThumbs.push(child.primary_image);
        }
      });

      // fallback: parent images
      productData?.images?.forEach((i: any) => {
        if (i?.image && !newThumbs.includes(i.image)) newThumbs.push(i.image);
      });

      setThumbnailList(newThumbs);
    }
  };

  const handleCheck = async () => {
    if (!pincode) {
      setStatus("error");
      setPincodeMessage("Please enter a valid pincode.");
      return;
    }

    try {
      const response = await axiosInstance.post(`/v1/pincodes/pin-code`, {
        pincode: `${pincode}`,
      });

      if (response.data.success) {
        setStatus("success");
        setPincodeMessage("Delivery available for this location!");
      } else {
        setStatus("error");
        setPincodeMessage(response.data?.message);
      }
    } catch (err) {
      setStatus("error");
      setPincodeMessage("Something went wrong. Please try again.");
    }
  };

  // sqft / calculate states (unchanged)
  const [sqft, setSqft] = useState("");
  const [unit, setUnit] = useState("shoe");

  const handleCalculate = () => {
    if (!sqft || isNaN(Number(sqft))) {
      setMessage("Please enter a valid sqft value.");
      return;
    }

    let result = 0;
    if (unit === "shoe") {
      result = Number(sqft) * 1;
    } else if (unit === "box") {
      result = Number(sqft) * 0.5;
    }

    setMessage(`You need approximately ${result} ${unit}(s) for ${sqft} sqft.`);
  };

  // offers (unchanged)

  const offers = [
    {
      title: "First Order Offer",
      description: (
        <>
          Get <span className="text-orange-500 font-semibold">10% OFF</span> on
          your very first purchase above ₹25,000.
        </>
      ),
    },
    {
      title: "Mega Saver Deal",
      description: (
        <>
          Save <span className="text-orange-500 font-semibold">15% OFF</span>{" "}
          extra instantly on bulk orders above ₹75,000.
        </>
      ),
    },
    {
      title: "Free Delivery",
      description: (
        <>
          Enjoy absolutely{" "}
          <span className="text-orange-500 font-semibold">free shipping</span>{" "}
          on all product orders above ₹50,000.
        </>
      ),
    },
  ];

  // ✅ Get per-box coverage area from selected child

  const coverageArea =
    parseFloat(
      selectedChild?.product_values?.find((v: any) => v.attribute_code === "area")
        ?.value
    ) || 0;

  // ✅ Get per-box price
  const pricePerBox = parseFloat(
    selectedChild?.price_per_box ||
    productData?.price_per_box ||
    selectedChild?.price ||
    productData?.price ||
    0
  );

  // Sync totalPrice when selection or quantity changes
  useEffect(() => {
    const boxCount = parseFloat(boxes) || 0;
    const currentPrice = pricePerBox || 0;
    if (boxCount > 0 && currentPrice > 0) {
      setTotalPrice(boxCount * currentPrice);
    } else {
      setTotalPrice(0);
    }
  }, [boxes, pricePerBox]);

  const handleSqftChange = (e: any) => {
    const rawValue = e.target.value;
    setSqft(rawValue);
    setMessage("");

    if (rawValue === "") {
      setBoxes("");
      setTotalPrice(0);
      return;
    }

    const value = parseFloat(rawValue);
    if (!value || isNaN(value) || !coverageArea) {
      setBoxes("");
      setTotalPrice(0);
      return;
    }

    const rawBoxCount = value / coverageArea;
    const boxCount = Math.ceil(rawBoxCount);
    setBoxes(String(boxCount));

    if (!Number.isInteger(rawBoxCount)) {
      const correctedArea = boxCount * coverageArea;
      setMessage(
        `⚠️ Quantity to be ordered in full boxes. Please enter ${correctedArea.toFixed(2)} SqFt (≈ ${boxCount} boxes).`
      );
    } else {
      setMessage("");
    }

    setTotalPrice(boxCount * pricePerBox);
  };

  const handleBoxesChange = (e: any) => {
    const rawValue = e.target.value;
    setBoxes(rawValue);
    setMessage("");

    if (rawValue === "") {
      setSqft("");
      setTotalPrice(0);
      return;
    }

    const value = parseFloat(rawValue);
    if (isNaN(value) || value <= 0 || !coverageArea) {
      // Don't clear SQFT immediately if they are just middle of typing
      // But if it's clearly invalid/zero, we can clear or do nothing
      if (value === 0) setSqft("");
      setTotalPrice(0);
      return;
    }

    const totalSqft = value * coverageArea;
    setSqft(totalSqft.toFixed(2));
    setTotalPrice(value * pricePerBox);
  };

  const [open, setOpen] = useState(false);

  const handleCreateSpace = () => {
    setNewSpace(true);
  };

  const handleSkip = () => {
    void handleAddToCart();
  };
  useEffect(() => {
    if (!open) setSelectedSpaces([]);
  }, [open]);


  if (isProductLoading) {
    return (
      <section className="w-full bg-primaryForeground px-4 sm:px-6 lg:px-20 py-10">
        <div className="w-full mx-auto">
          <ProductSkeleton variant="detail" />
        </div>
      </section>
    );
  }

  if (!productData) {
    return (
      <>
        {isLoading && <PageSkeleton />}
        <section className="w-full bg-primaryForeground px-4 sm:px-6 lg:px-20 py-10">
          <div className="w-full mx-auto text-center">
            <p className="text-lg font-medium text-muted-foreground">
              Unable to load product details. Please try again later.
            </p>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      {isLoading && !isProductLoading && <PageSkeleton />}

      {/* Mobile Design Header (Target Screenshot Style) */}
      <div className="lg:hidden sticky top-0 z-[100] bg-white border-b border-gray-100 flex items-center justify-between px-4 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="p-1 hover:bg-gray-50 rounded-full transition-colors">
            <ArrowLeft size={18} className="text-gray-900" />
          </button>
          <a href="/">
            <img src="/Logo.png" alt="BuildMart" className="h-6 object-contain" />
          </a>
        </div>
        <div className="flex items-center gap-4 text-gray-700">
          {isLoggedIn && (
            <button
              onClick={() => router.push("/profile/mywhishlist")}
              className="relative p-1 hover:text-primary transition-colors"
            >
              <Heart size={20} className="fill-red-500 text-red-500" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center border border-white">
                  {wishlistCount}
                </span>
              )}
            </button>
          )}
          <a href="/carts" className="relative p-1 hover:text-primary transition-colors">
            <ShoppingCart size={20} />
            {cartItems?.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center border border-white">
                {cartItems.length}
              </span>
            )}
          </a>
        </div>
      </div>

      <section className="w-full bg-white min-h-screen sm:px-6 lg:px-20 lg:py-10 overflow-x-hidden p-0">
        <div className="w-full  mx-auto">
          {/* Mobile Product Gallery (Target Screenshot Style) */}
          <div className="lg:hidden bg-white relative">
            {isLoggedIn && (
              <button
                onClick={handleWishlistToggle}
                className="absolute top-12 right-3 z-20 p-2 bg-black/40 backdrop-blur-sm rounded-full shadow-lg transition-all hover:scale-110 active:scale-95 cursor-pointer border border-white/20 group"
                title={isCurrentProductWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
              >
                <Heart
                  size={20}
                  className={cn(
                    "transition-all duration-300",
                    isCurrentProductWishlisted ? "fill-red-500 text-red-500" : "text-white"
                  )}
                />
              </button>
            )}
            <Swiper
              modules={[Pagination, Navigation]}
              pagination={{
                clickable: true,
                dynamicBullets: true
              }}
              navigation={true}
              style={{
                '--swiper-navigation-color': '#FA8128',
                '--swiper-pagination-color': '#FA8128',
                '--swiper-navigation-size': '25px',
              } as any}
              className="w-full h-[450px] product-swiper"
            >
              {thumbnailList.length > 0 ? (
                thumbnailList.map((img, idx) => (
                  <SwiperSlide key={idx} className="flex items-center justify-center p-0">
                    <img
                      src={img}
                      alt={`Product Image ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </SwiperSlide>
                ))
              ) : (
                <SwiperSlide className="flex items-center justify-center p-8">
                  <img src="/Logo.png" alt="Logo" className="w-32 opacity-20" />
                </SwiperSlide>
              )}
            </Swiper>
          </div>

          <div className="hidden lg:block">
            {/* Top Section */}
            <div className="grid grid-cols-1 gap-10 pb-6 lg:grid-cols-2 items-start">
              <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
                {/* Main image area (keeps same layout as your previous Swiper area) */}
                <div className="overflow-hidden rounded-none border shadow-sm relative group">
                  {isLoggedIn && (
                    <button
                      onClick={handleWishlistToggle}
                      className="absolute top-4 right-4 z-20 p-1 bg-black/20 backdrop-blur-md rounded-full shadow-2xl transition-all hover:scale-110 active:scale-95 cursor-pointer border border-white/10"
                      title={isCurrentProductWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
                    >
                      <Heart
                        size={26}
                        className={cn(
                          "transition-all duration-300",
                          isCurrentProductWishlisted ? "fill-red-500 text-red-500" : "text-white"
                        )}
                      />
                    </button>
                  )}

                  <div className="relative w-full h-[450px] md:h-[500px] flex items-center justify-center bg-white">
                    {mainImage ? (
                      // show mainImage (uses natural aspect fit)
                      <img
                        src={mainImage}
                        alt={selectedChild?.name || productData?.name || "Product"}
                        style={{
                          maxWidth: "100%",
                          maxHeight: "100%",
                          objectFit: "contain",
                        }}
                      />
                    ) : (
                      <div className="text-center p-6 text-gray-400">Image not available</div>
                    )}
                  </div>
                </div>

                {/* Thumbnails (Swiper) */}
              </div>

              {/* Right Column: Product Info (use selectedChild when available) */}
              <div className="no-scrollbar  ">
                {/* <Badge className="bg-primary-500 text-white text-xs mb-2">
                  Best Seller
                </Badge> */}

                <h1 className="text-xl md:text-2xl font-semibold text-popover-foreground mt-0">
                  {selectedChild?.name || productData?.name}
                </h1>

                {/* Rating */}
                <div className="flex flex-row items-center gap-1 mt-2 pb-3">
                  <p className="text-sm text-muted-foreground mr-2">
                    {(() => {
                      const sizeFromSelected = selectedChild?.product_values?.find(
                        (v: any) => v.attribute_code === "size"
                      )?.value;
                      const sizeFromFirstChild = productData?.child_product?.[0]?.product_values?.find(
                        (v: any) => v.attribute_code === "size"
                      )?.value;
                      return sizeFromSelected ?? sizeFromFirstChild ?? "-";
                    })()}
                  </p>

                  {[...Array(5)].map((_, i) => {
                    const rating = productData?.average_rating || 0; // Default to 0 if undefined
                    const filled = i + 1 <= Math.floor(rating);
                    const half = rating - i >= 0.5 && rating - i < 1;

                    return (
                      <span key={i}>
                        {filled ? (
                          <Star className="fill-yellow-400 text-yellow-400" size={14} />
                        ) : half ? (
                          <StarHalf className="fill-yellow-400 text-yellow-400" size={14} />
                        ) : (
                          <Star className="text-gray-300" size={14} />
                        )}
                      </span>
                    );
                  })}
                  <span className="text-sm text-gray-500 ml-1">({productData?.total_ratings || 0})</span>
                </div>

                {/* Price Section */}
                {(() => {
                  const getSafePrice = (val: any) => {
                    const pValue = parseFloat(val);
                    return isFinite(pValue) && pValue > 0 ? val : null;
                  };
                  const displayedSqftPrice = getSafePrice(selectedChild?.price_per_sqft) ?? getSafePrice(productData?.price_per_sqft) ?? (selectedChild?.price || productData?.price || "0");
                  const displayedBoxPrice = getSafePrice(selectedChild?.price_per_box) ?? getSafePrice(productData?.price_per_box) ?? (selectedChild?.price || productData?.price || "0");

                  return (
                    <div className="flex flex-wrap md:flex-row flex-col items-start md:items-end justify-between gap-2 border-t pt-0">
                      <div className="mt-3 flex items-center gap-4">
                        <div className="flex items-center gap-10">
                          <p className="text-lg font-semibold text-popover-foreground flex items-baseline">
                            ₹{displayedSqftPrice}
                            <span className="text-sm text-muted-foreground font-medium ml-1">
                              /Sq.Ft
                            </span>
                          </p>
                          {/* <p className="text-sm text-popover-foreground line-through">
                            ₹210/Sq.Ft
                          </p> */}
                        </div>

                        {Number(selectedChild?.discount_percentage ?? productData?.discount_percentage ?? 0) > 0 && (
                          <Badge className=" text-xs px-2 py-1 rounded-md text-secondary-foreground bg-secondary-foreground/10">
                            {selectedChild?.discount_percentage ?? productData?.discount_percentage ?? 0}% OFF
                          </Badge>
                        )}
                      </div>

                      <div className="text-lg font-semibold text-popover-foreground mt-1">
                        ₹{displayedBoxPrice}
                        <span className="text-sm font-medium">/Box</span>
                      </div>
                    </div>
                  );
                })()}

                {/* Colors & Sizes Selection BEFORE Calculator */}
                <div className="mt-6 space-y-6">
                  {/* Colors */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Available Colors</h3>
                    <Swiper
                      modules={[Navigation]}
                      navigation
                      slidesPerView={4}
                      spaceBetween={10}
                      className="rounded-md"
                    >
                      {(() => {
                        const colorToChild = new Map<string, any>();
                        (productData?.child_product || []).forEach((child: any) => {
                          const colorVal = child?.product_values?.find(
                            (attr: any) => attr.attribute_code === "color"
                          )?.value;
                          if (!colorVal) return;
                          if (!colorToChild.has(colorVal)) colorToChild.set(colorVal, child);
                        });

                        const uniqueColorChildren = Array.from(colorToChild.values());

                        return uniqueColorChildren.map((child: any, index: number) => {
                          const imgUrl = child?.primary_image;
                          const colorData = child?.product_values?.find(
                            (attr: any) => attr.attribute_code === "color"
                          );

                          const isActive = getAttrByCode(selectedChild?.product_values, "color")?.value === colorData?.value;

                          return (
                            <SwiperSlide key={`${colorData?.value ?? "color"}-${index}`}>
                              <div className="flex flex-col items-center">
                                <button
                                  onClick={() => handleThumbnailClick(child)}
                                  className={`relative aspect-square rounded-md overflow-hidden border cursor-pointer w-full h-full ${isActive
                                    ? "ring-2 ring-orange-400 border-transparent shadow-sm"
                                    : "border-gray-200 hover:border-gray-300"
                                    }`}
                                >
                                  <img
                                    src={imgUrl}
                                    alt={`thumb-${index}`}
                                    className="w-full h-full object-cover"
                                  />
                                </button>

                                {colorData && (
                                  <span className={`text-xs mt-2 font-medium ${isActive ? 'text-primary font-bold' : 'text-gray-600'}`}>
                                    {colorData.value}
                                  </span>
                                )}
                              </div>
                            </SwiperSlide>
                          );
                        });
                      })()}
                    </Swiper>
                  </div>

                  {/* Sizes */}
                  <div className="border-t pt-4">
                    <h3 className="text-lg font-semibold mb-3">Available Sizes</h3>
                    <div className="flex flex-wrap gap-2">
                      {Array.from(
                        new Set(
                          productData?.child_product
                            ?.filter((c: any) => {
                              const selectedColor = getAttrByCode(selectedChild?.product_values, "color")?.value;
                              const thisColor = getAttrByCode(c.product_values, "color")?.value;
                              return selectedColor ? thisColor === selectedColor : true;
                            })
                            ?.map((c: any) => getAttrByCode(c.product_values, "size")?.value)
                            .filter(Boolean)
                        )
                      ).map((sizeVal: any) => {
                        const matchingChild = productData.child_product.find((c: any) => {
                          const colorMatch = getAttrByCode(c.product_values, "color")?.value === getAttrByCode(selectedChild?.product_values, "color")?.value;
                          return colorMatch && getAttrByCode(c.product_values, "size")?.value === sizeVal;
                        });
                        const isActive = getAttrByCode(selectedChild?.product_values, "size")?.value === sizeVal;
                        return (
                          <Button
                            key={sizeVal}
                            variant={isActive ? "default" : "outline"}
                            className={`rounded-md px-4 py-2 h-auto text-sm font-medium transition-all ${isActive
                              ? "bg-primary text-white shadow-md border-primary"
                              : "border-gray-200 text-gray-600 hover:border-primary hover:text-primary"
                              }`}
                            onClick={() => handleThumbnailClick(matchingChild)}
                          >
                            {sizeVal}
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                </div>


                <div className="mt-4 w-full bg-gradient-to-br from-gray-50 to-white rounded-xl shadow-sm border border-gray-100 p-3">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="bg-primary/10 p-1.5 rounded-md">
                      <Star className="w-4 h-4 text-primary fill-primary" />
                    </div>
                    <p className="text-base font-bold text-gray-900 tracking-tight">
                      Coverage Calculator
                    </p>
                  </div>

                  {/* Inputs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center mb-3">
                    {/* SqFt Input */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                        Required Area (Sq. Ft)
                      </label>
                      <div className="relative group">
                        <input
                          type="number"
                          value={sqft}
                          onChange={handleSqftChange}
                          placeholder="0.00"
                          className="w-full border bg-white border-gray-200 rounded-lg px-3 py-2 text-base font-bold focus:border-primary transition-all outline-none 
                        [&::-webkit-outer-spin-button]:appearance-none 
                        [&::-webkit-inner-spin-button]:appearance-none 
                        [appearance:textfield]"
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-medium">Sq.Ft</div>
                      </div>
                    </div>

                    {/* Boxes Input */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                        Quantity (Boxes)
                      </label>
                      <div className="relative group">
                        <input
                          type="number"
                          value={boxes}
                          onChange={handleBoxesChange}
                          placeholder="0"
                          step="1"
                          onKeyDown={(e: any) => {
                            if (e.key === "." || e.key === "e" || e.key === "-") {
                              e.preventDefault();
                            }
                          }}
                          className="w-full border bg-white border-gray-200 rounded-lg px-3 py-2 text-base font-bold focus:border-primary transition-all outline-none 
                        [&::-webkit-outer-spin-button]:appearance-none 
                        [&::-webkit-inner-spin-button]:appearance-none 
                        [appearance:textfield]"
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-medium whitespace-nowrap">Boxes</div>
                      </div>
                    </div>
                  </div>

                  {/* Message */}
                  {message && (
                    <div className="mb-6 p-4 bg-orange-50 border border-orange-100 rounded-xl flex items-start gap-3 text-orange-700 text-sm font-medium animate-in fade-in slide-in-from-top-2">
                      <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
                      <span>{message}</span>
                    </div>
                  )}

                  {/* Results Section */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2 border-t border-gray-50">
                    <div className="space-y-0.5">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        Total Selling Price
                      </p>
                      <h2 className="text-2xl font-black text-primary tracking-tight">
                        ₹{totalPrice.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </h2>
                    </div>

                    <div className="bg-gray-50/80 px-3 py-2 rounded-lg border border-gray-100 flex flex-col items-end">
                      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">Coverage Details</p>
                      <p className="text-xs font-bold text-gray-700">
                        {coverageArea.toFixed(2)} <span className="text-[10px] text-gray-400 font-medium">Sq.Ft/box</span>
                      </p>
                    </div>
                  </div>
                </div>
                {/* Actions row */}
                <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {isProductInCart ? (
                    <Button
                      className="w-full bg-[#333333] hover:bg-black text-white h-[48px] rounded-lg shadow-md transition-all text-base font-bold uppercase tracking-widest flex items-center justify-center gap-2 border-none"
                      onClick={handlePrimaryCtaClick}
                    >
                      <ShoppingCart size={20} strokeWidth={2.5} />
                      VIEW IN CART
                    </Button>
                  ) : (
                    <Button
                      className="w-full bg-[#FA8128] hover:bg-[#E67623] text-white h-[48px] rounded-lg shadow-md transition-all text-base font-bold uppercase tracking-widest flex items-center justify-center gap-2 border-none"
                      onClick={handlePrimaryCtaClick}
                    >
                      <ShoppingCart size={20} strokeWidth={2.5} />
                      ADD TO CART
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    className="w-full border-2 border-[#FA8128] text-[#FA8128] bg-transparent hover:bg-[#FA8128]/5 h-[48px] rounded-lg transition-all text-base font-bold uppercase tracking-widest"
                    onClick={handleBuyNow}
                  >
                    BUY NOW
                  </Button>
                </div>
            

                <div className="mt-8 w-full  bg-muted/70 rounded-xl shadow-sm p-4">
                  <p className="text-base font-semibold text-popover-foreground/90 mb-4">
                    Check Delivery Location
                  </p>

                  <div className="relative w-full">
                    <input
                      type="text"
                      value={pincode}
                      onChange={(e: any) => setPincode(e.target.value)}
                      placeholder="Enter your pincode"
                      className="w-full border border-border bg-white  focus:ring  rounded-lg px-4 py-2 text-sm outline-none pr-20"
                    />
                    <span
                      onClick={handleCheck}
                      className="absolute right-1 top-1/2 -translate-y-1/2 text-primary cursor-pointer text-sm font-medium px-3 py-1 "
                    >
                      Apply
                    </span>
                  </div>

                  <p className="text-muted-foreground text-xs whitespace-nowrap overflow-hidden text-ellipsis mt-2">
                    Enter your pincode to check delivery availability & additional
                    details.
                  </p>

                  {pincodeMessage && (
                    <p
                      className={`text-xs mt-2 ${status === "success" ? "text-green-600" : "text-red-600"
                        }`}
                    >
                      {pincodeMessage}
                    </p>
                  )}
                </div>

                {/* Delivery Info */}
                <div className="mt-6 flex items-center gap-2 text-sm text-gray-600">
                  <Truck size={16} />
                  <span>Ship in 3–5 Days</span>
                </div>

                <div className="w-full border-t border-border-border mb-4 mt-4" />

                <div>
                  <p className="text-lg font-semibold text-popover-foreground/80 mb-5 ">
                    Save extra with below offers
                  </p>
                  <div className="grid md:grid-cols-3 gap-6">
                    {offers.map((offer, index) => (
                      <div
                        key={index}
                        className="border border-orange-300 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200 bg-white"
                      >
                        <div className="bg-white border-b border-gray-100 flex items-center justify-between p-4 rounded-t-xl">
                          <h3 className="font-semibold text-gray-800">
                            {offer.title}
                          </h3>
                          <Info size={18} className="text-gray-500" />
                        </div>
                        <div className="p-4 text-gray-600 text-[15px] leading-relaxed">
                          {offer.description}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="w-full border-t border-border-border mb-4 mt-4" />

                {/* for features */}
                <div className="bg-white border border-gray-100 rounded-xl p-8">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 text-center">
                    {features.map((feature, index) => (
                      <div key={index} className="flex flex-col items-center gap-2">
                        <div className="bg-white rounded-full p-3 shadow-sm">
                          {feature.icon}
                        </div>
                        <p className="text-gray-800 font-medium">{feature.title}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="w-full border-t border-border-border mb-4 mt-4" />

             
                {/* Product Information Accordion */}
                <section className="bg-white rounded-xl shadow-sm mt-4 border border-gray-100 p-4">
                  {(() => {
                    const hasVisibleText = (html?: string | null) => {
                      if (!html) return false;
                      const text = html.replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").trim();
                      return text.length > 0;
                    };

                    const infoItems = [
                      { key: "product_details", content: productData?.product_details },
                      { key: "care_instructions", content: productData?.care_instructions },
                      { key: "delivery_installation", content: productData?.delivery_installation },
                      { key: "warranty", content: productData?.warranty },
                    ].filter((it) => hasVisibleText(it.content));

                    if (infoItems.length === 0) return null;

                    return (
                      <Accordion type="single" collapsible className="w-full">
                        {infoItems.map((item, index) => (
                          <AccordionItem key={item.key} value={`info-${index}`}>
                            <AccordionTrigger className="text-left text-base cursor-pointer font-semibold text-serif text-gray-800 hover:text-primary transition-colors">
                              <h3 className="text-lg font-semibold">{({
                                product_details: "Product Details",
                                care_instructions: "Care Instructions",
                                delivery_installation: "Delivery & Installation",
                                warranty: "Warranty",
                              } as Record<string, string>)[item.key] ?? item.key}</h3>
                            </AccordionTrigger>
                            <AccordionContent>
                              <div
                                className="prose prose-sm max-w-none text-sm text-gray-600 leading-relaxed pt-2 whitespace-pre-line"
                                dangerouslySetInnerHTML={{
                                  __html: (item.content as string ?? "").replace(/\s*style="[^"]*"/gi, ""),
                                }}
                              />
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    );
                  })()}
                </section>
                <div className="w-full border-t border-border-border mb-4 mt-4" />
                <ProductFAQPage />
              </div>
            </div>
          </div>

          {/* MOBILE CONTENT (Target Screenshot Style) */}
          <div className="lg:hidden mt-2 pb-0 space-y-6 bg-white -mx-4 px-4 pt-3">
            {/* 1. Product Information Card */}
            <div className="bg-white rounded-xl shadow-sm p-6 space-y-5 border border-gray-100">
              <div className="space-y-1">
                <h1 className="text-[18px] font-bold text-[#1F2A37] leading-[140%]">
                  {selectedChild?.name || productData?.name}
                </h1>
                <p className="text-gray-400 text-xs font-bold uppercase tracking-widest pt-1">
                  {getAttrByCode(selectedChild?.product_values, "size")?.value || "-"}
                </p>
              </div>

              <div className="w-full border-t border-gray-100 pt-5">
                <div className="flex items-end justify-between w-full">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-black text-[#1F2A37]">₹{
                        (parseFloat(selectedChild?.price_per_sqft) > 0 ? selectedChild.price_per_sqft : null) ??
                        (parseFloat(productData?.price_per_sqft) > 0 ? productData.price_per_sqft : null) ??
                        (selectedChild?.price || productData?.price || "0")
                      }</span>
                      <span className="text-xs font-bold text-gray-400">/Sq.Ft</span>
                    </div>

                    {/* Discount row if applicable */}
                    <div className="flex items-center gap-3">
                      {Number(selectedChild?.discount_percentage ?? productData?.discount_percentage ?? 0) > 0 && (
                        <>
                          <span className="text-sm font-bold text-gray-400 line-through">
                            ₹{Math.ceil(parseFloat(selectedChild?.price_per_sqft || productData?.price_per_sqft || "0") * 1.25)}/Sq.Ft
                          </span>
                          <span className="text-[11px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded">
                            {selectedChild?.discount_percentage ?? productData?.discount_percentage ?? 0}% OFF
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="flex items-baseline gap-1 justify-end">
                      <span className="text-xl font-black text-[#1F2A37]">₹{
                        (parseFloat(selectedChild?.price_per_box) > 0 ? selectedChild.price_per_box : null) ??
                        (parseFloat(productData?.price_per_box) > 0 ? productData.price_per_box : null) ??
                        (selectedChild?.price || productData?.price || "0")
                      }</span>
                      <span className="text-xs font-bold text-gray-400">/Box</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 text-[#FA8128]">
                <Truck size={16} strokeWidth={2.5} />
                <span className="text-[11px] font-bold uppercase tracking-widest">Ship in 3–5 Days</span>
              </div>
            </div>

            {/* 2. Variant Selections Card (Moved here to be directly before calculator) */}
            <div className="bg-white rounded-xl shadow-sm p-6 space-y-8 border border-gray-100">
              {/* Color Swatches */}
              <div className="space-y-4">
                <h3 className="text-[14px] font-bold text-[#1F2A37] tracking-tight">Available Colors</h3>
                <div className="flex gap-4 overflow-x-auto no-scrollbar py-1">
                  {(() => {
                    const colorToChild = new Map<string, any>();
                    (productData?.child_product || []).forEach((child: any) => {
                      const colorVal = getAttrByCode(child?.product_values, "color")?.value;
                      if (colorVal && !colorToChild.has(colorVal)) colorToChild.set(colorVal, child);
                    });
                    return Array.from(colorToChild.values()).map((child, idx) => {
                      const colorVal = getAttrByCode(child?.product_values, "color")?.value;
                      const isActive = getAttrByCode(selectedChild?.product_values, "color")?.value === colorVal;
                      return (
                        <div key={idx} className="flex flex-col items-center flex-shrink-0 gap-2 min-w-[70px]">
                          <button
                            onClick={() => handleThumbnailClick(child)}
                            className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${isActive ? 'border-[#FA8128] shadow-md scale-105' : 'border-gray-100'}`}
                          >
                            <img src={child?.primary_image || "/Logo.png"} className="w-full h-full object-cover" alt={colorVal} />
                          </button>
                          <span className={`text-[11px] font-bold leading-none ${isActive ? 'text-[#FA8128]' : 'text-gray-500'}`}>{colorVal}</span>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              {/* Size Selector */}
              <div className="space-y-4">
                <h3 className="text-[14px] font-bold text-[#1F2A37] tracking-tight">Available Sizes</h3>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set(productData?.child_product?.map((c: any) => getAttrByCode(c.product_values, "size")?.value).filter(Boolean))).map((sizeVal: any) => {
                    const isActive = getAttrByCode(selectedChild?.product_values, "size")?.value === sizeVal;
                    const matchingChild = productData.child_product.find((c: any) => {
                      const colorMatch = getAttrByCode(c.product_values, "color")?.value === getAttrByCode(selectedChild?.product_values, "color")?.value;
                      return colorMatch && getAttrByCode(c.product_values, "size")?.value === sizeVal;
                    });
                    return (
                      <button
                        key={sizeVal}
                        onClick={() => handleThumbnailClick(matchingChild)}
                        className={`px-6 py-2.5 text-[11px] font-bold rounded-full border-2 transition-all ${isActive ? 'border-[#FA8128] bg-white text-[#FA8128] shadow-sm' : 'border-gray-100 bg-white text-gray-500'}`}
                      >
                        {sizeVal}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Coverage Calculator Integrated */}
            <div className="bg-white rounded-xl shadow-sm p-6 space-y-6">
              <h3 className="text-sm font-black text-[#1F2A37] uppercase tracking-[0.1em] text-primary">Calculate How Much You Want?</h3>

              <div className="flex items-center gap-4">
                <div className="flex-1 space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Sq. Ft</label>
                  <input
                    type="number"
                    value={sqft}
                    onChange={handleSqftChange}
                    placeholder="31.008"
                    className="w-full bg-[#FAFAFA] border border-gray-100 rounded-lg px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <span className="text-gray-300 font-bold mt-6">or</span>
                <div className="flex-1 space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Boxes</label>
                  <input
                    type="number"
                    value={boxes}
                    onChange={handleBoxesChange}
                    placeholder="04"
                    className="w-full bg-[#FAFAFA] border border-gray-100 rounded-lg px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                <span className="text-xs font-bold text-gray-400">Total Coverage Area</span>
                <span className="text-xs font-bold text-gray-700">{coverageArea.toFixed(2)} Sq. Ft</span>
              </div>

              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-black text-primary">₹{totalPrice.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</h2>
              </div>

              {/* Mobile CTA Sticky Bar (Target Screenshot Style) */}
              <div className="lg:hidden fixed bottom-10 left-0 right-0 z-[100] bg-white border-t border-gray-100 p-3 pb-8 flex flex-row gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
                <Button
                  className={cn(
                    "flex-1 font-bold h-[45px] rounded-lg transition-all uppercase tracking-widest text-[10px] shadow-md active:scale-95",
                    isProductInCart
                      ? "bg-[#333] hover:bg-black text-white"
                      : "bg-[#FA8128] hover:bg-[#E67219] text-white"
                  )}
                  onClick={handlePrimaryCtaClick}
                >
                  {isProductInCart ? "View Cart" : "Add to Cart"}
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 border-2 border-[#FA8128] text-[#FA8128] bg-white hover:bg-[#FA8128]/5 font-bold h-[45px] rounded-lg transition-all uppercase tracking-widest text-[10px] active:scale-95"
                  onClick={handleBuyNow}
                >
                  Buy Now
                </Button>
              </div>

              {/* Extra spacing to allow for sticky bar */}
              {/* <div className="lg:hidden h-32" /> */}

            </div>
          </div>

          {/* Confused? Talk to Our Expert Now */}
          <section className="bg-[#FFF8EE] rounded-none md:rounded-2xl p-6 flex flex-col md:flex-row items-center justify-center md:justify-between text-center md:text-left gap-6 mt-4 -mx-4 md:mx-0">
            {/* Left Text */}
            <h2 className="text-xl md:text-2xl font-serif font-bold text-gray-900 leading-tight md:pr-8 md:border-r md:border-gray-300">
              {/* Added border-r for vertical separator on web */}
              Confused? Talk to Our Expert Now
            </h2>

            {/* Buttons Row */}
            <div className="flex flex-row items-center gap-4 w-full md:w-auto justify-center md:justify-end">
              {/* WhatsApp Button */}
              <a
                href="https://wa.me/919740992204"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 border border-green-500 text-gray-800 bg-white px-5 py-3 rounded-xl hover:bg-green-50 transition-all shadow-sm flex-1 md:flex-none"
              >
                <div className="bg-green-500 rounded-full p-0.5">
                  <MessageCircle size={16} className="text-white fill-white" />
                </div>
                <span className="font-bold text-xs sm:text-sm whitespace-nowrap">
                  Order On Whats App
                </span>
              </a>

              {/* Call Button */}
              <a
                href="tel:+919740992204"
                className="flex items-center justify-center gap-2 border border-blue-500 text-gray-800 bg-white px-5 py-3 rounded-xl hover:bg-blue-50 transition-all shadow-sm flex-1 md:flex-none"
              >
                <PhoneCall size={18} className="text-blue-500" />
                <span className="font-bold text-xs sm:text-sm whitespace-nowrap">
                  Order On Call
                </span>
              </a>
            </div>
          </section>

          {/* Grid Explore Similar Products */}
          <section className="bg-white p-8 md:p-0 rounded-none md:rounded-xl shadow-sm mt-4 -mx-4 md:mx-0">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="md:text-2xl font-serif lg:text-3xl  text-xl font-bold">
                  Explore Similar Products
                </h2>{" "}
              </div>
              <Button
                variant="outline"
                className="text-sm mt-2 cursor-pointer  border border-muted-foreground bg-white hidden md:block"
              >
                <div className="flex items-center gap-2 ">
                  <span>View All</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </Button>
              <Button
                variant="outline"
                className="text-sm mt-2 cursor-pointer block md:hidden  border border-muted-foreground bg-white"
              >
                <ChevronRight className="text-black" />
              </Button>
            </div>
            <div className="flex gap-4 overflow-x-auto scrollbar-hide md:grid no-scrollbar md:grid-cols-3">
              {simpleData.slice(0, 3).map((product) => (
                <div className="min-w-[240px]" key={product.id}>
                  <ProductCard
                    handlegotoproduct={handlegotoproduct}
                    {...product}
                    data={product}
                    getAllProductData={fetchData}
                  />
                </div>
              ))}
            </div>
          </section>


          {/*Recommended Tiles Accessories */}
          <section className="bg-white p-8 md:p-0 rounded-none md:rounded-xl shadow-sm mt-2 -mx-4 md:mx-0">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="md:text-2xl font-serif lg:text-3xl  text-lg font-bold">
                  Recommended Tiles Accessories
                </h2>{" "}
                <p className="text-muted-foreground font-sans text-md  mb-2 mt-2 hidden md:block">
                  Find essential accessories to complete your tiles.{" "}
                </p>
              </div>
              <Button
                variant="outline"
                className="text-sm mt-2 cursor-pointer  border border-muted-foreground bg-white hidden md:block"
              >
                <div className="flex items-center gap-2 ">
                  <span>View All</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </Button>
              <Button
                variant="outline"
                className="text-sm mt-2 cursor-pointer block md:hidden  border border-muted-foreground bg-white"
              >
                <ChevronRight className="text-black" />
              </Button>
            </div>
            <div className="md:hidden flex gap-4 overflow-x-auto scrollbar-thin no-scrollbar pb-2">
              {simpleAccessories.slice(0, 3).map((product) => (
                <div key={product.id} className="min-w-[250px] flex-shrink-0">
                  <ProductCard {...product} isSizesAndOptionsVisible={false} />
                </div>
              ))}
            </div>

            <div className="hidden md:grid md:grid-cols-2 xl:grid-cols-3 gap-10">
              {simpleAccessories.slice(0, 3).map((product) => (
                <ProductCard key={product.id} {...product} isSizesAndOptionsVisible={false} />
              ))}
            </div>

          </section>
          {/* custome reviews section */}

          <ProductReview productId={serchid || undefined} />
          {/* value section */}
          {/* <ValueSection px="px-0" /> */}
          <AddToCart
            open={open}
            spaceData={spaceData}
            onOpenChange={setOpen}
            title="Add To Cart"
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
              if (!open) reset(); // ✅ clear on close
            }}
            title="Create New Space"
            onSubmit={handleSubmit(handleSubmitSpace)}
            loading={isLoading}
            widthClass="md:w-md"
          >
            <RHFInput
              control={control}
              name="name"
              label="Space Name"
              placeholder="Enter Space Name"
              mandatory={true}
            />
          </CommonDialog>

        </div>
      </section>
    </>
  );
}

// Wrapper component with Suspense boundary
export default function ProductDetail() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ProductDetailWithSearchParams />
    </Suspense>
  );
}
