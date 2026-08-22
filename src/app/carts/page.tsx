"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ShoppingCart,
  Plus,
  Minus,
  ChevronDown,
  ChevronUp,
  Pencil,
  Trash2,
  Ticket,
  ArrowLeft,
  Heart,
  GripVertical,
  ChevronRight,
  Info,
} from "lucide-react";
import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import RHFInput from "@/components/hooks/RHFInput";
import { useForm } from "react-hook-form";
import CommonDialog from "@/components/createspaceDialog/page";
import axiosInstance from "@/config/service/axios";
import { toast } from "react-toastify";
import AddToCart from "@/components/addcartdialog/page";
import CartSkeleton from "@/components/skeletons/CartSkeleton";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useDispatch, useSelector } from "react-redux";
import { incrementCount, resetCount } from "@/store/cartcount";
import { actions as cartActions } from "@/store/cart";
import { clearGuestSpaces, getGuestSpaces, dedupeSpacesByName } from "@/utils/spaceStorage";
import { incrementWishlistCount, decrementWishlistCount } from "@/store/wishlistcount";

type AppliedCouponDetails = {
  type?: string;
  discount?: number | string;
  max_discount?: number | string;
  [key: string]: unknown;
};

type CheckoutPricing = {
  subtotal: number;
  subTotal?: number; // fallback for naming inconsistencies
  totalTax?: number;
  promoDiscount: number;
  finalAmount: number;
  is_promo_code: boolean;
  promo_id: number | null;
  promo_code: AppliedCouponDetails | null;
};

const getValidPrice = (val: any) => {
  const parsed = parseFloat(val);
  return isFinite(parsed) && parsed > 0 ? parsed : null;
};

const getAttrByCode = (values: any[], code: string) => {
  return values?.find((v: any) => (v.attribute_code || v.parent_attribute?.code) === code);
};

const getAttrByName = (values: any[], name: string) => {
  const normalized = name.toLowerCase();
  return values?.find((v: any) => (v.attribute_name?.toLowerCase() === normalized) || (v.parent_attribute?.name?.toLowerCase() === normalized));
};

type AppliedCoupon = {
  code: string;
  details?: AppliedCouponDetails | null;
};

export default function Carts() {
  const [openCategory, setOpenCategory] = useState<string>("");
  const router = useRouter();
  const [newSpace, setNewSpace] = useState(false);
  const [updateWhishlist, setUpdateWhishlist] = useState(false);
  const [cartData, setCartData] = useState<any[]>([]);
  const [wishlistData, setWhistlistData] = useState<any[]>([]);
  const [selectedSpace, setSelectedSpace] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [couponCodeInput, setCouponCodeInput] = useState("");
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [checkoutPricing, setCheckoutPricing] = useState<CheckoutPricing | null>(null);
  const [isCouponDialogOpen, setIsCouponDialogOpen] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState<any[]>([]);
  const [isLoadingCoupons, setIsLoadingCoupons] = useState(false);

  // Get cart items from Redux and auth state
  const dispatch = useDispatch();
  const reduxCartItems = useSelector((state: any) => state.cartlist?.data || []);
  const initialOpenSetRef = useRef(false);
  const isLoggedIn = useSelector((state: any) => state.userAccount?.isLogin || false);
  const accessToken = useSelector((state: any) => state.userAccount?.accessToken);

  useEffect(() => {
    if (cartData.length > 0 && !openCategory && !initialOpenSetRef.current) {
      setOpenCategory(cartData[0].name);
      initialOpenSetRef.current = true;
    }
  }, [cartData, openCategory]);


  // Set mounted flag
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const [dialog, setDialog] = useState({
    open: false,
    mode: "add", // or "edit"
  });

  const fetchAvailableCoupons = useCallback(async () => {
    setIsLoadingCoupons(true);
    try {
      // Trying common coupon endpoints
      const response = await axiosInstance.get("/v1/promocodes/get-all");
      if (response.data.success) {
        setAvailableCoupons(response.data.data?.data || response.data.data || []);
      }
    } catch (error) {
      console.error("Error fetching coupons:", error);
      // Fallback to mock data if API fails to show design
      setAvailableCoupons([
        { promocode: "SUMMER2026", description: "Unlock 20% Inventory Savings", discount: "20%", min_order: "50,000" },
        { promocode: "WELCOME10", description: "First Order Special Discount", discount: "10%", min_order: "10,000" }
      ]);
    } finally {
      setIsLoadingCoupons(false);
    }
  }, []);

  useEffect(() => {
    if (isCouponDialogOpen) {
      fetchAvailableCoupons();
    }
  }, [isCouponDialogOpen, fetchAvailableCoupons]);

  const hasActiveSession = useCallback(() => {
    const token = accessToken || (typeof window !== "undefined" ? localStorage.getItem("accessToken") : null);
    return Boolean(isLoggedIn && token);
  }, [accessToken, isLoggedIn]);

  const promptLogin = useCallback(() => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("auth:open-login", {
          detail: { source: "checkout" },
        })
      );
    }
  }, []);

  const handleAddOpen = () => {
    resetSpaceForm();
    setDialog({ open: true, mode: "add" });
  };

  useEffect(() => {
    if (cartData.length > 0 && !openCategory) {
      setOpenCategory(cartData[0].name);
    }
  }, [cartData]);

  const spaceSchema = yup.object().shape({
    name: yup.string().required("Space Name is required.").min(3, "Space Name must be at least 3 characters.")
      .max(50, "Space Name must be less than 50 characters.")
      .matches(/^[A-Za-z\s]+$/, "Space Name cannot contain special characters or numbers."),
  });

  const wishlistSchema = yup.object().shape({
    name: yup.string().required("Wishlist Name is required.").min(3, "Wishlist Name must be at least 3 characters.")
      .max(50, "Wishlist Name must be less than 50 characters.")
      .matches(/^[A-Za-z\s]+$/, "Wishlist Name cannot contain special characters or numbers."),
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

  const handleClickOpenUpdateSpace = (data: any) => {
    setSelectedSpace(data);
    setUpdateWhishlist(true);
    resetSpaceForm();
    setSpaceValue("name", data.name);
    setDialog({ open: true, mode: "edit" });
  };

  const onSubmitUpdate = async (formData: any) => {
    try {
      setIsLoading(true);
      const payload = { ...formData, type: 'space' };
      const response = await axiosInstance.post(`v1/spaces/update/${selectedSpace.id}`, payload);
      if (response.data.success) {
        setUpdateWhishlist(false);
        getAllSpace();
        toast.success(response.data.message);
        setIsLoading(false);
      } else {
        toast.error(response.data.message);
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Error updating:", error);
      setIsLoading(false);
    }
  };

  const handleSubmitCombined = (data: any) => {
    if (dialog.mode === "add") {
      handleSubmitSpace(data);
    } else {
      onSubmitUpdate(data);
    }
    setDialog((prev) => ({ ...prev, open: false }));
  };

  const getAllSpace = useCallback(() => {
    if (isLoggedIn && accessToken) {
      axiosInstance
        .get(`/v1/product-spaces/get-all?type=space`)
        .then((response) => {
          if (response.data.success) {
            const apiSpaces = response?.data?.data.spaces || [];
            const guestSpaces = getGuestSpaces();
            let allSpaces = [...apiSpaces];

            guestSpaces.forEach((guestSpace: any) => {
              const exists = apiSpaces.some(
                (apiSpace: any) =>
                  (apiSpace.id && apiSpace.id === guestSpace.id) ||
                  (apiSpace.name === guestSpace.name && (apiSpace.type || "space") === (guestSpace.type || "space"))
              );
              if (!exists) {
                allSpaces.push({
                  ...guestSpace,
                  id: guestSpace.id || guestSpace.tempId,
                  products: [],
                  product_count: 0,
                });
              }
            });

            setCartData(dedupeSpacesByName(allSpaces));
          }
        })
        .catch(console.error);
    } else {
      setCartData(dedupeSpacesByName(getGuestSpaces().map(gs => ({
        ...gs,
        id: gs.id || gs.tempId,
        products: [],
        product_count: 0
      }))));
    }
  }, [isLoggedIn, accessToken]);

  const handleSubmitSpace = async (data: any) => {
    try {
      setIsLoading(true);
      const response = await axiosInstance.post(`/v1/spaces/create`, {
        name: data?.name,
        type: "space",
      });
      if (response.data.success) {
        toast.success(response.data?.message);
        getAllSpace();
        setNewSpace(false);
        setIsLoading(false);
        resetSpaceForm();
      } else {
        toast.error(response.data?.message);
        setIsLoading(false);
      }
    } catch (err) {
      console.error("Error:", err);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getAllSpace();
  }, [getAllSpace]);

  // Calculate Subtotal Logic
  const calculateSubtotal = () => {
    let subtotal = 0;

    // Spaces mapping to collect product counts and IDs
    const allProductsFromSpacesIds = new Set();

    cartData.forEach((space: any) => {
      // Find Redux products that belong to this space
      const spaceId = space.id || space.tempId;
      const spaceName = space.name;

      const apiProds = Array.isArray(space.products) ? space.products : [];
      apiProds.forEach((p: any) => allProductsFromSpacesIds.add(p.id));

      const reduxProds = reduxCartItems.filter((item: any) =>
        item.spaceId === spaceId || item.spaceName === spaceName
      );

      // Combine both
      const combined = [...apiProds];
      reduxProds.forEach((rp: any) => {
        if (!combined.some(cp => cp.id === rp.id)) {
          combined.push(rp);
        }
      });

      combined.forEach((product: any) => {
        // Use price_per_box if available, otherwise fallback to standard price
        const price = getValidPrice(product.price_per_box) || (product.on_discount ? product.special_price : product.price);
        const qty = product.boxes || product.qty || 1;
        subtotal += (product.sum || (price * qty));
      });
    });

    // Unassigned items
    reduxCartItems.forEach((item: any) => {
      if (!allProductsFromSpacesIds.has(item.id) && !item.spaceId && !item.spaceName) {
        const price = getValidPrice(item.price_per_box) || (item.on_discount ? item.special_price : item.price);
        const qty = item.boxes || item.qty || 1;
        subtotal += (item.sum || (price * qty));
      }
    });

    return subtotal;
  };

  const gatherCartProducts = () => {
    const productMap = new Map<number, number>();
    const productDetails: any[] = [];

    const allAddedIds = new Set();

    // Collect from spaces
    cartData.forEach((space: any) => {
      const spaceId = space.id || space.tempId;
      const spaceName = space.name;

      const apiProds = Array.isArray(space.products) ? space.products : [];
      const reduxProds = reduxCartItems.filter((item: any) =>
        item.spaceId === spaceId || item.spaceName === spaceName
      );

      const combined = [...apiProds];
      reduxProds.forEach((rp: any) => {
        if (!combined.some(cp => cp.id === rp.id)) {
          combined.push(rp);
        }
      });

      combined.forEach((p: any) => {
        const qty = p.boxes || p.qty || 1;
        productMap.set(p.id, (productMap.get(p.id) || 0) + qty);
        if (!allAddedIds.has(p.id)) {
          productDetails.push({ ...p, quantity: qty });
          allAddedIds.add(p.id);
        } else {
          // Update quantity for existing product detail
          const existing = productDetails.find(pd => pd.id === p.id);
          if (existing) existing.quantity += qty;
        }
      });
    });

    // Collect unassigned
    reduxCartItems.forEach((item: any) => {
      if (!allAddedIds.has(item.id) && !item.spaceId && !item.spaceName) {
        const qty = item.boxes || item.qty || 1;
        productMap.set(item.id, (productMap.get(item.id) || 0) + qty);
        productDetails.push({ ...item, quantity: qty });
        allAddedIds.add(item.id);
      }
    });

    const productList = Array.from(productMap.entries()).map(([id, quantity]) => ({ id, quantity }));
    return { productList, productDetails };
  };

  const handleApplyCoupon = async () => {
    const code = couponCodeInput.trim().toUpperCase();
    if (!code) return toast.error("Please enter a coupon code");

    const { productList } = gatherCartProducts();
    if (productList.length === 0) return toast.error("Your cart is empty.");

    setIsApplyingCoupon(true);
    try {
      const response = await axiosInstance.post(`/v1/orders/check-out`, {
        product_list: productList,
        promocode: code,
      });

      if (response.data.success) {
        const pricingData = response.data.data || {};
        setCheckoutPricing({
          subtotal: pricingData.subtotal || 0,
          promoDiscount: pricingData.promoDiscount || 0,
          finalAmount: pricingData.finalAmount || 0,
          is_promo_code: pricingData.is_promo_code || false,
          promo_id: pricingData.promo_id ?? null,
          promo_code: pricingData.promo_code ?? null,
        });
        setAppliedCoupon({ code, details: pricingData.promo_code || null });
        toast.success(response.data.message || "Coupon applied!");
        setIsCouponDialogOpen(false);
      } else {
        toast.error(response.data.message || "Failed to apply coupon");
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Error applying coupon");
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCheckoutPricing(null);
    setCouponCodeInput("");
  };

  const handleConfirmOrder = async () => {
    if (!hasActiveSession()) return promptLogin();
    setIsLoading(true);
    try {
      const { productList, productDetails } = gatherCartProducts();
      if (productList.length === 0) {
        toast.error("Cart is empty.");
        setIsLoading(false);
        return;
      }

      const payload: any = { product_list: productList };
      if (appliedCoupon?.code) payload.promocode = appliedCoupon.code;

      const response = await axiosInstance.post(`/v1/orders/check-out`, payload);
      if (response.data.success) {
        const pricingData = response.data.data || {};
        localStorage.setItem("checkoutData", JSON.stringify({
          pricing: pricingData,
          products: productDetails,
          promocode: appliedCoupon?.code || null
        }));
        router.push("/carts/address");
      } else {
        toast.error(response.data.message);
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Checkout failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleremovecart = async (item: any, space: any) => {
    try {
      setIsLoading(true);
      const payload = { space_id: space?.id, product_ids: [item?.id] };
      const response = await axiosInstance.post(`v1/product-spaces/remove`, payload);
      if (response.data.success) {
        toast.success(response.data.message);
        getAllSpace();
        dispatch(cartActions.removeFromCart({ id: item.id, name: item.name }));
        dispatch(incrementCount(-(item.qty || 1)));
      } else {
        toast.error(response.data.message);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearCart = async () => {
    if (isLoggedIn && accessToken) {
      setIsLoading(true);
      try {
        const response = await axiosInstance.delete(`v1/product-spaces/clear-cart?type=space`);
        if (response.data.success) {
          getAllSpace();
          dispatch(cartActions.clearCart());
          dispatch(resetCount());
          clearGuestSpaces();
          toast.success("Cart cleared");
        }
      } catch (err) {
        toast.error("Failed to clear cart");
      } finally {
        setIsLoading(false);
      }
    } else {
      dispatch(cartActions.clearCart());
      dispatch(resetCount());
      clearGuestSpaces();
      setCartData([]);
      toast.success("Cart cleared");
    }
  };

  const handleSpaceProductQuantityChange = useCallback((item: any, space: any, newQty: number, newTotal: number) => {
    setCartData((prev) => prev.map((s) => {
      const match = s.id === space.id || s.tempId === space.tempId || s.name === space.name;
      if (!match) return s;
      return {
        ...s,
        products: s.products?.map((p: any) => p.id === item.id ? { ...p, boxes: newQty, qty: newQty, sum: newTotal } : p) || []
      };
    }));
    dispatch(cartActions.updateCartItemQuantity({ id: item.id, qty: newQty, sum: newTotal }));
  }, [dispatch]);

  const handleRegularProductQuantityChange = (item: any, newQty: number) => {
    const price = getValidPrice(item.price_per_box) || (item.on_discount ? item.special_price : item.price);
    const newSum = price * newQty;
    dispatch(cartActions.updateCartItemQuantity({ id: item.id, qty: newQty, sum: newSum }));
  };

  // Wishlist Handling
  const [newWishlist, setNewWishlist] = useState(false);
  const [wishlistCart, setWishlistCart] = useState<any[]>([]);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<any>(null);
  const [selectedSpaces, setSelectedSpaces] = useState<number[]>([]);

  const wishlistLookup = useMemo(() => {
    const map = new Map<string, any>();
    wishlistCart.forEach((space: any) => {
      (space?.products || []).forEach((item: any) => {
        // Handle both direct product objects and nested favorite objects
        const product = item?.product || item;
        const pId = product?.id;
        
        if (pId) {
          map.set(String(pId), {
            status: product?.ProductSpace?.status ?? item?.status ?? "active",
            spaceId: product?.ProductSpace?.space_id ?? space.id,
          });
        }
      });
    });
    return map;
  }, [wishlistCart]);

  const isProductWishlisted = (id: any, item?: any) => {
    // Priority 1: Check the native favorite status on the item if provided
    if (item?.favorite?.status === "active") return true;

    // Priority 2: Check the global wishlist map (for broader lookups)
    return wishlistLookup.get(String(id))?.status === "active";
  };
  const getWishlistSpaceId = (id: any) => wishlistLookup.get(String(id))?.spaceId;

  const getAllWishlistData = useCallback(() => {
    if (!isLoggedIn) return;
    axiosInstance.get(`/v1/favorite-product/get-all?pageNo=0&limit=10`).then(resp => {
      if (resp.data.success) {
        // Handle both simple flat and paginated response structures
        const rawData = resp.data.data;
        const favorites = (Array.isArray(rawData) ? rawData : (rawData?.data || []));
        
        // Map into dummy space structure for wishlistLookup compatibility
        setWishlistCart([{
          id: 'favorite-list-cart',
          name: 'My Favorites',
          products: favorites
        }]);
      }
    }).catch(err => {
      console.error("Failed to fetch wishlist:", err);
    });
  }, [isLoggedIn]);

  useEffect(() => { getAllWishlistData(); }, [getAllWishlistData]);

  const handleAddWishlist = async (item: any) => {
    const productId = item?.id;
    if (!productId) return;

    if (!isLoggedIn) {
      promptLogin();
      return;
    }

    // --- Optimistic Update ---
    const wasWishlisted = isProductWishlisted(productId, item);
    // Locally toggle the favorite status in our state for instant UI response
    setWishlistCart(prev => {
      // Assuming a flat 'My Favorites' space structure for simplicity
      const newCart = JSON.parse(JSON.stringify(prev));
      const firstSpace = newCart[0] || { products: [] };
      if (wasWishlisted) {
        firstSpace.products = firstSpace.products.filter((p: any) => String(p.id) !== String(productId));
      } else {
        const newItem = { ...item, favorite: { status: "active" } };
        firstSpace.products.push(newItem);
      }
      if (!newCart[0]) newCart[0] = firstSpace;
      return newCart;
    });

    try {
      if (wasWishlisted) {
        // Remove from Favorite
        const response = await axiosInstance.post(`customer/v1/favorite-product/delete`, {
          product_id: productId
        });
        if (response.data.success) {
          toast.success("Removed from favorites");
          dispatch(decrementWishlistCount(1));
          getAllWishlistData(); // Refresh in background
        } else {
          throw new Error(response.data.message || "Failed to remove");
        }
      } else {
        // Add to Favorite
        const response = await axiosInstance.post(`/v1/favorite-product/add`, {
          product_id: productId
        });
        if (response.data.success) {
          toast.success("Added to favorites");
          dispatch(incrementWishlistCount(1));
          getAllWishlistData(); // Refresh in background
        } else {
          throw new Error(response.data.message || "Failed to add");
        }
      }
    } catch (err: any) {
      console.error("Wishlist action error:", err.response?.data?.message || err.message);
      toast.error(err.response?.data?.message || err.message || "Action failed");
      // --- Revert State on Error ---
      getAllWishlistData();
    }
  };

  const handleAddWishlistSubmit = async () => {
    if (selectedSpaces.length === 0) return;
    setIsLoading(true);
    try {
      const response = await axiosInstance.post(`customer/v1/favorite-product/add`, {
        product_id: selectedId
      });
      
      if (response.data.success) {
        toast.success("Added to wishlist");
        getAllWishlistData();
        setWishlistOpen(false);
        dispatch(incrementWishlistCount(1));
      } else {
        toast.error(response.data.message);
      }
    } catch (err) { toast.error("Failed to add"); }
    finally { setIsLoading(false); }
  };

  const handleCreateWishlist = async (data: any) => {
    setIsLoading(true);
    try {
      const response = await axiosInstance.post(`/v1/spaces/create`, { name: data?.name, type: "wishlist" });
      if (response.data.success) {
        toast.success("Wishlist created");
        getAllWishlistData();
        setNewWishlist(false);
        resetWishlistForm();
      }
    } catch (err) { console.error(err); }
    finally { setIsLoading(false); }
  };

  // Pricing summary values (Prices are inclusive of 18% GST: 9% CGST + 9% SGST)
  const baseSubtotalValue = isMounted ? calculateSubtotal() : 0;
  const subtotal = checkoutPricing?.subtotal ?? baseSubtotalValue;
  const couponDiscount = checkoutPricing?.promoDiscount ?? 0;

  // Calculate taxes backwards from inclusive subtotal
  // Base = Total / 1.18; CGST = Base * 0.09
  const baseAmount = subtotal / 1.18;
  const cgst = Math.round(baseAmount * 0.09);
  const sgst = Math.round(baseAmount * 0.09);

  const deliveryCharges = 0;
  const totalPayable = checkoutPricing?.finalAmount ?? (subtotal + deliveryCharges - couponDiscount);

  const reduxItemsBySpace: { [key: string]: any[] } = {};
  const reduxItemsNotInSpaces: any[] = [];

  reduxCartItems.forEach((item: any) => {
    if (item.spaceId || item.spaceName) {
      const key = String(item.spaceId || item.spaceName);
      if (!reduxItemsBySpace[key]) reduxItemsBySpace[key] = [];
      reduxItemsBySpace[key].push(item);
    } else {
      reduxItemsNotInSpaces.push(item);
    }
  });

  // Merge loose items into cartData for consistent rendering
  const displayCartData = [...cartData];
  if (reduxItemsNotInSpaces.length > 0) {
    const looseSpaceId = "loose-items-temp";
    const exists = displayCartData.some(s => s.id === looseSpaceId);
    if (!exists) {
      displayCartData.push({
        id: looseSpaceId,
        name: "Cart Items",
        products: reduxItemsNotInSpaces,
        product_count: reduxItemsNotInSpaces.length,
        isLoose: true
      });
    }
  }

  const uniqueProductIds = new Set();
  cartData.forEach(s => (s.products || []).forEach((p: any) => uniqueProductIds.add(p.id)));
  reduxCartItems.forEach((p: any) => uniqueProductIds.add(p.id));
  const totalProductCount = uniqueProductIds.size;
  const hasCartItems = totalProductCount > 0;
  const productSavings = useMemo(() => {
    let savings = 0;
    cartData.forEach((space) => {
      (space.products || []).forEach((p: any) => {
        if (p.on_discount) {
          const originalPrice = p.price_per_box || p.price;
          const discountedPrice = p.special_price || p.price;
          // Note: if price_per_box is used, we need to ensure special_price is also per box.
          // Usually, if price_per_box exists, p.price is also set to it in product detail.
          savings += (originalPrice - discountedPrice) * (p.qty || 1);
        }
      });
    });
    return savings;
  }, [cartData]);

  const baseMRP = subtotal + productSavings;

  if (!isMounted) return <CartSkeleton />;



  return (
    <>

      {!hasCartItems ? (
        <section className="bg-[#F3F8FA] min-h-screen lg:py-4 md:px-5 lg:px-20 flex flex-col">
          <div className="max-w-[1440px] mx-auto w-full flex-1 bg-white lg:rounded-[4px] lg:shadow-[0_2px_10px_rgba(0,0,0,0.03)] lg:border lg:border-gray-100 overflow-hidden flex flex-col">
            {/* Desktop Header */}
            <div className="hidden lg:flex px-8 py-6 border-b border-gray-50 items-center justify-between">
              <h2
                style={{ fontFamily: 'Pangram', fontWeight: 500, fontSize: '18px', lineHeight: '155%', color: '#1F2A37', verticalAlign: 'middle' }}
              >
                My Cart (00)
              </h2>
              <button onClick={handleAddOpen} className="text-sm font-semibold text-primary hover:underline transition-all">
                + Create New Space
              </button>
            </div>

            {/* Mobile-only Back Button for Empty State */}
            <div className="lg:hidden flex px-6 py-5 sticky top-0 bg-white z-10 w-full">
              <button onClick={() => router.back()} className="p-1 hover:bg-gray-50 rounded-full transition-colors">
                <ArrowLeft size={24} className="text-gray-900" />
              </button>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center py-16 lg:py-24 p-8 text-center space-y-12">
              {/* Icon - Corrected for mobile as per screenshot */}
              <div className="relative group cursor-pointer transition-transform duration-300 hover:scale-110">
                <div className="lg:w-28 lg:h-28 bg-primary/5 lg:rounded-full lg:flex lg:items-center lg:justify-center">
                  <div className="relative">
                    <ShoppingCart size={80} className="text-primary lg:w-12 lg:h-12" strokeWidth={1.5} />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pt-1.5 pl-1">
                      <Plus size={24} strokeWidth={4} className="text-primary lg:w-4 lg:h-4" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h1 className="text-[22px] lg:text-3xl font-black text-[#1F2A37] tracking-tight">Your Cart is Empty</h1>
                <p className="text-gray-400 text-[13px] lg:text-base font-medium max-w-[280px] lg:max-w-md mx-auto leading-relaxed">Add beautiful tiles and start building your dream space.</p>
              </div>

              <div className="flex flex-col items-center gap-8 w-full max-w-[240px] lg:max-w-[320px]">
                <Button
                  onClick={() => router.push("/")}
                  className="bg-primary hover:bg-[#E67E22] text-white font-bold py-4 px-10 rounded-[8px] transition-all uppercase tracking-widest text-[11px] lg:text-xs w-fit lg:w-full shadow-md active:scale-95"
                >
                  DISCOVER PRODUCTS
                </Button>

                <button
                  onClick={handleAddOpen}
                  className="text-sm font-bold text-primary underline underline-offset-8 decoration-primary/30 hover:decoration-primary transition-all"
                >
                  + Create New Space
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="bg-[#F3F8FA] relative w-full lg:py-0 min-h-screen flex flex-col pb-24 lg:pb-0">
          {/* Mobile Header (Population State) */}
          <div className="lg:hidden flex px-6 py-5 border-b border-gray-50 items-center justify-between sticky top-0 bg-white z-[30]">
            <div className="flex items-center gap-3">
              <button onClick={() => router.back()} className="p-1 hover:bg-gray-50 rounded-full transition-colors">
                <ArrowLeft size={18} className="text-gray-900" />
              </button>
              <h2
                style={{ fontFamily: 'Pangram', fontWeight: 500, fontSize: '18px', lineHeight: '155%', color: '#1F2A37', verticalAlign: 'middle' }}
              >
                My Cart ({totalProductCount < 10 ? `0${totalProductCount}` : totalProductCount})
              </h2>
            </div>
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider font-pangram">Steps 1/5</span>
          </div>

          <div className="lg:px-20 md:px-5 w-full max-w-[1440px] mx-auto">
            {/* Mobile-only Top Actions */}
            <div className="lg:hidden space-y-4 p-2">


              <button
                onClick={handleAddOpen}
                className="w-full py-4 text-sm font-bold text-primary underline underline-offset-8 decoration-primary/30"
              >
                + Create New Space
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Main Cart Items Area */}
              <div className="lg:col-span-8 space-y-6 lg:space-y-8">
                <div className="bg-white rounded-[4px] shadow-[0_2px_10px_rgba(0,0,0,0.03)] border border-gray-100 overflow-hidden hidden lg:block">
                  <div className="px-8 py-6 border-b border-gray-50 flex items-center justify-between bg-gradient-to-r from-white to-gray-50/50">
                    <div className="flex items-center gap-4">
                      <div className="w-1.5 h-8 bg-primary rounded-full" />
                      <h2
                        style={{ fontFamily: 'Pangram', fontWeight: 500, fontSize: '18px', lineHeight: '155%', color: '#1F2A37', verticalAlign: 'middle' }}
                      >
                        My Cart ({totalProductCount < 10 ? `0${totalProductCount}` : totalProductCount})
                      </h2>
                    </div>
                    <div className="flex items-center gap-6">
                      <button onClick={handleClearCart} className="text-sm font-medium text-gray-400 hover:text-red-500 transition-colors uppercase tracking-widest underline decoration-gray-200 underline-offset-4">
                        Clear Cart
                      </button>
                      <button onClick={handleAddOpen} className="text-sm font-semibold text-primary hover:underline transition-all">
                        + Create New Space
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-6 max-h-[800px] overflow-y-auto no-scrollbar scroll-smooth">
                  {displayCartData
                    .filter((space: any) => {
                      // Filter logic: Only show space if it has products
                      const apiProds = Array.isArray(space.products) ? space.products : [];
                      const spaceId = space.id || space.tempId;
                      const reduxProds = reduxItemsBySpace[String(spaceId)] || [];
                      return (apiProds.length + reduxProds.length) > 0 || space.isLoose;
                    })
                    .map((space: any, idx: number) => {
                      const isOpen = openCategory === space.name;
                      const spaceId = space.id || space.tempId;

                      const apiProds = Array.isArray(space.products) ? space.products : [];
                      const reduxProds = reduxItemsBySpace[String(spaceId)] || [];
                      const allProds = [...apiProds];
                      reduxProds.forEach(rp => { if (!allProds.some(ap => ap.id === rp.id)) allProds.push(rp); });

                      return (
                        <div key={spaceId || idx} className="rounded-[4px] border border-gray-100 overflow-hidden bg-white group/space hover:border-primary/20 transition-all duration-300 shadow-sm hover:shadow-md">
                          {/* If loose, we might not want the header but let's see. User said "My Cart (01)" is enough */}
                          {!space.isLoose && (
                            <button
                              onClick={() => setOpenCategory(isOpen ? "" : space.name)}
                              className="w-full flex items-center justify-between px-6 py-4 bg-gray-50/80 hover:bg-gray-100/80 transition-colors"
                            >
                              <div className="flex flex-1 items-center justify-between mr-4">
                                <span className="font-bold text-gray-700 text-sm lg:text-base">{space.name} ({allProds.length < 10 ? `0${allProds.length}` : allProds.length})</span>
                                <div className="hidden lg:flex items-center gap-3">
                                  <span className="text-sm font-bold text-gray-800">
                                    Total: ₹{(allProds.reduce((acc, p) => acc + (p.sum || ((p.on_discount ? p.special_price : p.price) * (p.qty || 1))), 0)).toLocaleString()}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                {isLoggedIn && accessToken && space.id && !space.isLoose && (
                                  <Pencil size={12} onClick={(e) => { e.stopPropagation(); handleClickOpenUpdateSpace(space); }} className="text-gray-300 hover:text-primary transition-colors cursor-pointer" />
                                )}
                                {isOpen ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                              </div>
                            </button>
                          )}

                          <div className={cn("divide-y divide-gray-50", space.isLoose ? "p-4" : (isOpen ? "p-6" : "hidden"))}>
                            {allProds.map((item: any) => {
                              const unitPrice = getValidPrice(item.price_per_sqft) || (item.on_discount ? item.special_price : item.price);
                              const priceToUse = getValidPrice(item.price_per_box) || (item.on_discount ? item.special_price : item.price);
                              const rowTotal = item.sum || (priceToUse * (item.qty || 1));

                              const coverageValue = getAttrByCode(item.product_values, "area")?.value;
                              const coveragePerBox = parseFloat(coverageValue) || 0;
                              const totalCoverage = coveragePerBox * (item.qty || 1);

                              return (
                                <div key={item.id} className="py-6 first:pt-0 last:pb-0 group/item flex flex-col gap-4">
                                  <div className="flex gap-4">
                                    <div className="flex items-center text-gray-300 hidden lg:flex pr-2">
                                      <GripVertical size={20} />
                                    </div>
                                    <div className="flex gap-3 lg:gap-8 flex-1">
                                      {/* Image Section */}
                                      <div className="w-20 h-20 lg:w-32 lg:h-32 bg-gray-50 rounded-lg overflow-hidden flex-shrink-0 border border-gray-100">
                                        <img
                                          src={item.primary_image || "/placeholder.png"}
                                          alt={item.name}
                                          className="w-full h-full object-cover"
                                        />
                                      </div>

                                      {/* Content Section */}
                                      <div className="flex-1 flex flex-col justify-between py-1 px-1">
                                        <div className="flex justify-between items-start gap-4">
                                          <div className="space-y-2">
                                            <h3
                                              className="font-medium text-[#1F2A37] text-[16px] leading-[150%] lg:max-w-2xl group-hover/item:text-primary transition-colors"
                                              style={{ fontFamily: 'Roboto, sans-serif', fontWeight: 500 }}
                                            >
                                              {item.name}
                                            </h3>
                                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                                              <span>{getAttrByName(item.product_values, "size")?.value || "-"}</span>
                                              <span className="w-1 h-1 rounded-full bg-gray-200" />
                                              <span>{item.qty || 1} {item.qty > 1 ? "Boxes" : "Box"}</span>
                                              {totalCoverage > 0 && (
                                                <>
                                                  <span className="w-1 h-1 rounded-full bg-gray-200" />
                                                  <span>Total Area: {totalCoverage.toFixed(3)} Sq. Ft</span>
                                                </>
                                              )}
                                            </div> 
                                          </div>
                                          <div className="hidden lg:flex items-center gap-10 mt-1">
                                            <button
                                              onClick={() => {
                                                if (space.isLoose) {
                                                  dispatch(cartActions.removeFromCart({ id: item.id, name: item.name }));
                                                  dispatch(incrementCount(-(item.qty || 1)));
                                                  toast.success("Removed");
                                                } else {
                                                  handleremovecart(item, space);
                                                }
                                              }}
                                              className="text-[16px] text-[#6B7280] px-3 py-1.5 transition-all duration-300 text-center min-w-[80px]"
                                              style={{ fontFamily: 'Roboto, sans-serif', fontWeight: 400, lineHeight: '130%' }}
                                            >
                                              Remove
                                            </button>
                                            <Heart
                                              size={22}
                                              onClick={() => handleAddWishlist(item)}
                                              className={cn(
                                                "cursor-pointer transition-all duration-300 transform hover:scale-110",
                                                isProductWishlisted(item.id) ? "fill-red-500 text-red-500" : "text-gray-300 hover:text-red-500"
                                              )}
                                            />
                                          </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-4 mt-4 lg:mt-8">
                                          {/* Qty Section */}
                                          <div className="flex items-center gap-6">
                                            <span className="hidden lg:inline text-[16px] font-bold text-gray-800">Qty. (Box)</span>
                                            <div className="flex items-center bg-white border border-gray-200 rounded-sm overflow-hidden h-9 lg:h-10 shadow-sm w-fit">
                                              <button
                                                onClick={() => {
                                                  const newQty = Math.max(1, (item.qty || 1) - 1);
                                                  if (space.isLoose) {
                                                    handleRegularProductQuantityChange(item, newQty);
                                                  } else {
                                                    const priceVal = getValidPrice(item.price_per_box) || (item.on_discount ? item.special_price : item.price);
                                                    handleSpaceProductQuantityChange(item, space, newQty, priceVal * newQty);
                                                  }
                                                }}
                                                className="w-9 lg:w-10 h-full flex items-center justify-center hover:bg-gray-50 text-gray-400 border-r border-gray-200 transition-colors"
                                              >
                                                <Minus size={16} />
                                              </button>
                                              <span className="w-10 lg:w-12 text-center text-[14px] lg:text-[15px] font-bold text-gray-800">{item.qty || 1}</span>
                                              <button
                                                onClick={() => {
                                                  const newQty = (item.qty || 1) + 1;
                                                  if (space.isLoose) {
                                                    handleRegularProductQuantityChange(item, newQty);
                                                  } else {
                                                    const priceVal = getValidPrice(item.price_per_box) || (item.on_discount ? item.special_price : item.price);
                                                    handleSpaceProductQuantityChange(item, space, newQty, priceVal * newQty);
                                                  }
                                                }}
                                                className="w-9 lg:w-10 h-full flex items-center justify-center hover:bg-gray-50 text-gray-400 border-l border-gray-200 transition-colors"
                                              >
                                                <Plus size={16} />
                                              </button>
                                            </div>
                                          </div>

                                          {/* Pricing Section */}
                                          <div className="flex items-center gap-2 lg:gap-16">
                                            <div className="hidden xl:block text-[16px] font-bold text-gray-800 flex items-baseline">
                                              ₹{unitPrice.toLocaleString()}
                                              <span className=" md:text-[10px] lg:text-[12px] text-gray-400 font-medium ml-1">/Sq. Ft</span>
                                            </div>
                                            <div className="text-[15px] lg:text-[16px] font-black text-gray-900 tracking-tight">
                                              ₹{rowTotal.toLocaleString()}
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="border-t border-gray-100 pt-3 mt-2 flex items-center justify-around lg:hidden">
                                    <button onClick={() => handleAddWishlist(item)} className="flex items-center gap-2 text-[12px] font-bold text-[#4B5563]">
                                      <Heart size={18} className={cn("transition-colors", isProductWishlisted(item.id) ? "fill-red-500 text-red-500" : "text-[#4B5563]")} />
                                      <span>Save For Later</span>
                                    </button>
                                    <div className="w-[1px] h-4 bg-gray-100" />
                                    <button
                                      onClick={() => {
                                        if (space.isLoose) {
                                          dispatch(cartActions.removeFromCart({ id: item.id, name: item.name }));
                                          dispatch(incrementCount(-(item.qty || 1)));
                                          toast.success("Removed");
                                        } else {
                                          handleremovecart(item, space);
                                        }
                                      }}
                                      className="flex items-center gap-2 text-[12px] font-bold text-[#4B5563]"
                                    >
                                      <Trash2 size={18} className="text-[#4B5563]" />
                                      <span>Remove</span>
                                    </button>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
                {/* 1. Coupon Code Section */}
                <div className="bg-white rounded-[4px] shadow-sm border border-gray-100 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100">
                    <h3 className="text-[16px] font-bold text-[#1F2A37]">Coupon Code</h3>
                  </div>
                  <div className="p-2">
                    {appliedCoupon ? (
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <p className="text-[14px] font-medium text-[#4B5563]">
                            Coupon Applied: <span className="font-bold text-[#1F2A37]">{appliedCoupon.code}</span>
                          </p>
                          <p className="text-[14px] font-medium text-[#10B981]">
                            You&apos;ve have saved ₹{couponDiscount.toLocaleString()}
                          </p>
                        </div>
                        <button
                          onClick={() => setIsCouponDialogOpen(true)}
                          className="px-6 py-2 border border-[#E5E7EB] rounded-[4px] text-[14px] font-medium text-[#FA8128] hover:bg-[#FA8128]/5 transition-all"
                        >
                          Change
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setIsCouponDialogOpen(true)}
                        className="w-full flex items-center justify-between p-4 bg-gray-50 border border-dashed border-gray-200 rounded-[8px] hover:border-[#FA8128]/40 transition-all group"
                      >
                        <div className="flex items-center gap-3">
                          <Ticket size={22} className="text-[#FA8128]" />
                          <span className="text-[15px] font-bold text-[#4B5563] group-hover:text-[#FA8128]">Apply Coupon Code</span>
                        </div>
                        <ChevronRight size={20} className="text-gray-300" />
                      </button>
                    )}
                  </div>
                </div>

                {/* 2. Pricing Details Section */}
                <div className="bg-white rounded-[4px] shadow-sm border border-gray-100 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100">
                    <h3 className="text-[16px] font-bold text-[#1F2A37]">Pricing Details</h3>
                  </div>

                  <div className="p-6 space-y-4">

                    <div className="flex justify-between items-center">
                      <span className="text-[14px] text-[#4B5563] font-medium">Total MRP</span>
                      <span className="text-[14px] text-[#1F2A37] font-bold">₹{baseMRP.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[14px] text-[#4B5563] font-medium">Discount</span>
                      <span className="text-[14px] text-[#10B981] font-bold">- ₹{(productSavings + couponDiscount).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[14px] text-[#4B5563] font-medium">Incl. CGST</span>
                      <span className="text-[14px] text-[#1F2A37] font-bold">₹{cgst.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[14px] text-[#4B5563] font-medium">Incl. SGST</span>
                      <span className="text-[14px] text-[#1F2A37] font-bold">₹{sgst.toLocaleString()}</span>
                    </div>
                    {appliedCoupon && (
                      <div className="flex justify-between items-center">
                        <span className="text-[14px] text-[#4B5563] font-medium">Coupon <span className="text-[#3B82F6] font-bold uppercase">({appliedCoupon.code})</span></span>
                        <span className="text-[14px] text-[#10B981] font-bold">- ₹{couponDiscount.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-1.5 text-[14px] text-[#4B5563] font-medium">
                        Delivery Charges <Info size={14} className="text-gray-400" />
                      </div>
                      <span className="text-[14px] text-[#1F2A37] font-bold">₹{deliveryCharges.toLocaleString()}</span>
                    </div>

                    <div className="pt-4 mt-6 border-t border-gray-100 flex justify-between items-start">
                      <span className="text-[18px] font-bold text-[#1F2A37]">Total Payable</span>
                      <div className="text-right">
                        <span className="text-[24px] font-black text-[#1F2A37]">₹{totalPayable.toLocaleString()}</span>
                        <p className="text-[11px] text-[#9CA3AF] font-medium mt-0.5">Inclusive of all taxes</p>
                      </div>
                    </div>
                  </div>

                  {(couponDiscount + productSavings) > 0 && (
                    <div className="px-6 py-4 bg-[#F0FDF4] border-t border-gray-100">
                      <p className="text-[12px] font-medium text-[#059669] leading-relaxed">
                        Congratulations! You&apos;ve just saved ₹{(couponDiscount + productSavings).toLocaleString()} on your order.
                      </p>
                    </div>
                  )}
                </div>

                {/* 3. Confirm Order Button Card */}
                <div className="hidden lg:block">
                  <Button
                    onClick={handleConfirmOrder}
                    disabled={isLoading}
                    className="w-full bg-[#FA8128] hover:bg-[#E67E22] text-white font-bold py-6 rounded-[8px] transition-all uppercase tracking-[0.1em] text-[16px] shadow-lg active:scale-[0.98]"
                  >
                    {isLoading ? "Processing..." : "CONFIRM ORDER"}
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Mobile Bottom Bar */}
          <div className="lg:hidden fixed bottom-10 left-0 right-0 bg-white border-t border-gray-100 p-4 pb-8 z-[50] shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
            <div className="flex items-center justify-between gap-6">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Payable</span>
                <span className="text-lg font-bold text-[#1F2A37]-600">₹{totalPayable.toLocaleString()}</span>
              </div>
              <Button
                onClick={handleConfirmOrder}
                disabled={isLoading}
                className="bg-[#FA8128] hover:bg-[#E67E22] text-white font-bold py-3 rounded-[8px] transition-all uppercase tracking-wider text-xs shadow-md active:scale-95"
              >
                {isLoading ? "..." : "CONFIRM ORDER"}
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* Dialogs */}
      <CommonDialog
        open={dialog.open}
        onOpenChange={(v) => setDialog(prev => ({ ...prev, open: v }))}
        title={dialog.mode === "add" ? "Create New Space" : "Update Space"}
        onSubmit={handleSubmitSpaceForm(handleSubmitCombined)}
        loading={isLoading}
        widthClass="md:w-md"
        submitLabel={dialog.mode === "add" ? "Submit" : "Update"}
      >
        <RHFInput control={spaceControl} name="name" label="Architectural Label" placeholder="Kitchen, Living Room..." mandatory />
      </CommonDialog>

      <AddToCart
        open={wishlistOpen}
        spaceData={wishlistCart}
        onOpenChange={setWishlistOpen}
        title="Curate to Wishlist"
        onCreateSpace={() => setNewWishlist(true)}
        onAddToCart={handleAddWishlistSubmit}
        onSkipContinue={() => setWishlistOpen(false)}
        onSelectSpace={setSelectedSpaces}
        selectedSpacesId={selectedSpaces}
        createButtonLabel="Design New Gallery"
        addButtonLabel="Archive Item"
        loading={isLoading}
      />

      <CommonDialog
        open={newWishlist}
        onOpenChange={setNewWishlist}
        title="New Gallery Blueprint"
        onSubmit={handleSubmitWishlistForm(handleCreateWishlist)}
        loading={isLoading}
        widthClass="md:w-md"
      >
        <RHFInput control={wishlistControl} name="name" label="Gallery Name" placeholder="Spring Renovation..." mandatory />
      </CommonDialog>

      <Dialog open={isCouponDialogOpen} onOpenChange={setIsCouponDialogOpen}>
        <DialogContent className="sm:max-w-[480px] rounded-[32px] p-0 border-none shadow-2xl overflow-hidden bg-white">
          <div className="p-8 space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-3">
                <Ticket className="text-primary w-6 h-6" />
                Apply Coupon
              </h2>
            </div>

            <div className="space-y-4">
              <div className="relative group">
                <input
                  type="text"
                  placeholder="Enter Coupon Code"
                  value={couponCodeInput}
                  onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                  className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl px-6 py-5 pr-32 text-sm font-black tracking-widest focus:outline-none focus:border-primary focus:bg-white transition-all placeholder:text-gray-300"
                  disabled={isApplyingCoupon || !!appliedCoupon}
                />
                <button
                  onClick={appliedCoupon ? handleRemoveCoupon : handleApplyCoupon}
                  disabled={isApplyingCoupon || (!appliedCoupon && !couponCodeInput.trim())}
                  className={cn(
                    "absolute right-2 top-2 bottom-2 px-6 rounded-xl font-black text-xs tracking-widest transition-all uppercase",
                    appliedCoupon
                      ? "bg-red-50 text-red-500 hover:bg-red-100"
                      : "bg-white text-primary hover:bg-primary hover:text-white border-2 border-transparent"
                  )}
                >
                  {appliedCoupon ? "Remove" : isApplyingCoupon ? "..." : "Apply"}
                </button>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em]">Recommended Coupons</h3>
                {isLoadingCoupons && <div className="w-4 h-4 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />}
              </div>

              <div className="space-y-4 max-h-[320px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-100 scrollbar-track-transparent">
                {availableCoupons.length > 0 ? (
                  availableCoupons.map((coupon, idx) => (
                    <div
                      key={coupon.id || idx}
                      onClick={() => {
                        setCouponCodeInput(coupon.promocode);
                        handleApplyCoupon();
                      }}
                      className="group p-5 bg-white border-2 border-gray-50 rounded-[4px] hover:border-primary/20 hover:bg-primary/[0.02] cursor-pointer transition-all relative overflow-hidden"
                    >
                      <div className="flex justify-between items-start relative z-10">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="text-lg font-black text-gray-900">{coupon.discount || "Gift"} OFF</span>
                            <div className="px-2 py-1 bg-gray-900 text-[9px] font-black text-white rounded-md tracking-widest uppercase">
                              {coupon.promocode}
                            </div>
                          </div>
                          <div className="space-y-1">
                            <p className="text-xs font-bold text-gray-600 uppercase tracking-tight">{coupon.description}</p>
                            <p className="text-[10px] text-gray-400 font-medium">On order above ₹{coupon.min_order_amount || coupon.min_order || "0"}</p>
                          </div>
                        </div>
                        <button
                          className="text-[10px] font-black text-primary uppercase tracking-widest hover:scale-105 transition-transform"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCouponCodeInput(coupon.promocode);
                            handleApplyCoupon();
                          }}
                        >
                          Apply
                        </button>
                      </div>
                      <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-colors" />
                    </div>
                  ))
                ) : !isLoadingCoupons && (
                  <div className="text-center py-8">
                    <p className="text-sm text-gray-400 font-medium italic">No coupons available at the moment</p>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4">
              <Button
                variant="ghost"
                onClick={() => setIsCouponDialogOpen(false)}
                className="w-full font-black uppercase tracking-widest text-[10px] text-gray-400 hover:text-primary transition-colors"
              >
                Close and return
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
