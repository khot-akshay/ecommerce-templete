"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import axiosInstance from "@/config/service/axios";
import { MapPin, Phone, WalletMinimal, Info, ArrowLeft } from "lucide-react";
import Image from "next/image";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { actions as cartActions } from "@/store/cart";
import { resetCount } from "@/store/cartcount";
import { incrementOrderCount } from "@/store/ordercount";
import { clearGuestSpaces } from "@/utils/spaceStorage";

type StoredAddress = {
  id: number;
  name: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  district: string;
  taluka: string;
  state: string;
  pincode: string;
  gst: string;
  label: string;
  type: string;
  default: boolean;
};

type StoredOrderSummary = {
  id: number;
  name: string;
  qty: number;
  image: string;
};

type StoredPricing = {
  totalWeight: string | number;
  totalMRP: number;
  discount: number;
  cgst: number;
  sgst: number;
  promoDiscount: number;
  shipping: number;
  subtotal: number;
  totalTax: number;
  finalAmount: number;
};

type StoredPaymentDetails = {
  paymentGateway?: string;
  mid?: string;
  system_order_id?: number | string;
  paymentGatewayOrderId?: string;
  [key: string]: unknown;
} | null;

type StoredOrderConfirmation = {
  orderSummary?: StoredOrderSummary[];
  addresses?: {
    delivery?: StoredAddress | null;
    billing?: StoredAddress | null;
    billingSame?: boolean;
  };
  pricing?: StoredPricing;
  paymentDetails?: StoredPaymentDetails;
  raw?: Record<string, unknown>;
};

type RazorpayHandlerResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
  order_id: string;
  handler: (response: RazorpayHandlerResponse) => void;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
};

type RazorpayInstance = {
  open: () => void;
};

type RootState = {
  userAccount?: {
    isLogin?: boolean;
    accessToken?: string | null;
  };
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

export default function PaymentPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const isLoggedIn = useSelector((state: RootState) => state.userAccount?.isLogin ?? false);
  const accessToken = useSelector((state: RootState) => state.userAccount?.accessToken ?? null);

  const [orderConfirmation, setOrderConfirmation] = useState<StoredOrderConfirmation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [isRazorpayLoaded, setIsRazorpayLoaded] = useState(false);

  const clearLocalStorageCart = () => {
    try {
      const persistRoot = localStorage.getItem("persist:root");
      if (persistRoot) {
        const parsed = JSON.parse(persistRoot);
        if (parsed.cartlist) {
          parsed.cartlist = JSON.stringify({ data: [] });
          localStorage.setItem("persist:root", JSON.stringify(parsed));
        }
      }
      localStorage.removeItem("molla-cart");
    } catch (error) {
      console.error("Error clearing localStorage cart:", error);
    }
  };

  const clearReduxCart = () => {
    try {
      dispatch(cartActions.clearCart());
      dispatch(resetCount());
    } catch (error) {
      console.error("Error clearing Redux cart:", error);
    }
  };

  const clearSpaces = () => {
    try {
      clearGuestSpaces();
    } catch (error) {
      console.error("Error clearing guest spaces:", error);
    }
  };

  const clearServerCart = async () => {
    if (!isLoggedIn || !accessToken) {
      return;
    }
    try {
      await axiosInstance.delete(`v1/product-spaces/clear-cart?type=space`);
    } catch (error) {
      console.error("Error clearing cart via API:", error);
    }
  };

  const clearCartAfterOrder = async () => {
    await clearServerCart();
    clearReduxCart();
    clearLocalStorageCart();
    clearSpaces();
  };

  useEffect(() => {
    // Check if Razorpay is already loaded in the window
    if (typeof window !== "undefined" && window.Razorpay) {
      setIsRazorpayLoaded(true);
    }

    try {
      const stored = typeof window !== "undefined" ? localStorage.getItem("orderConfirmationData") : null;
      if (stored) {
        const parsed: StoredOrderConfirmation = JSON.parse(stored);
        setOrderConfirmation(parsed);
      } else {
        setLoadError("Order details not found. Please go back to the cart and place the order again.");
      }
    } catch (error) {
      console.error("Failed to load order confirmation data:", error);
      setLoadError("Something went wrong while loading your payment details. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const orderSummary = orderConfirmation?.orderSummary ?? [];
  const pricing = orderConfirmation?.pricing;
  const paymentDetails = orderConfirmation?.paymentDetails;
  const deliveryAddress = orderConfirmation?.addresses?.delivery;
  const billingAddress = orderConfirmation?.addresses?.billing;
  const billingSame = orderConfirmation?.addresses?.billingSame;

  const currencyFormatter = useMemo(
    () =>
      new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    []
  );

  const formatCurrency = (value?: number) => {
    if (typeof value !== "number" || Number.isNaN(value)) {
      return currencyFormatter.format(0);
    }
    return currencyFormatter.format(value);
  };

  const resolveSystemOrderId = (): number | string | null => {
    if (paymentDetails && typeof paymentDetails.system_order_id !== "undefined" && paymentDetails.system_order_id !== null) {
      return paymentDetails.system_order_id;
    }
    if (orderConfirmation?.raw) {
      const raw = orderConfirmation.raw as Record<string, unknown>;
      const internalId = raw.system_order_id ?? raw.id;
      if (typeof internalId === "number" || typeof internalId === "string") {
        return internalId;
      }
    }
    return null;
  };

  const resolveOrderId = (): string | null => {
    if (paymentDetails) {
      if (typeof paymentDetails.system_order_id !== "undefined" && paymentDetails.system_order_id !== null) {
        return String(paymentDetails.system_order_id);
      }
      if (typeof (paymentDetails as Record<string, unknown>).order_id !== "undefined") {
        const value = (paymentDetails as Record<string, unknown>).order_id;
        if (typeof value === "string" || typeof value === "number") {
          return String(value);
        }
      }
      if (typeof paymentDetails.paymentGatewayOrderId === "string" && paymentDetails.paymentGatewayOrderId.trim()) {
        return paymentDetails.paymentGatewayOrderId;
      }
    }

    if (orderConfirmation?.raw) {
      const raw = orderConfirmation.raw as Record<string, unknown>;
      const rawOrderId = raw.order_id ?? raw.id;
      if (typeof rawOrderId === "string" || typeof rawOrderId === "number") {
        return String(rawOrderId);
      }
    }

    return null;
  };

  const handlePayOnline = async () => {
    if (!pricing || !paymentDetails) {
      toast.error("Payment details are unavailable. Please refresh the page or place the order again.");
      return;
    }

    if (!isRazorpayLoaded || typeof window === "undefined" || !window.Razorpay) {
      toast.error("Payment gateway is not ready. Please wait and try again.");
      return;
    }

    const orderId = resolveOrderId();
    if (!orderId) {
      toast.error("Unable to determine the order ID for payment. Please contact support.");
      return;
    }

    const systemOrderId = resolveSystemOrderId();
    if (!systemOrderId) {
      toast.error("Order reference not found. Please contact support.");
      return;
    }

    const amountValue = typeof pricing.finalAmount === "number" ? pricing.finalAmount : Number(pricing.finalAmount);
    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      toast.error("Invalid order amount. Please contact support.");
      return;
    }

    const normalizedAmount = Number(amountValue.toFixed(2));
    const name = deliveryAddress?.name || "";
    const email = deliveryAddress?.email || "";
    const phone = deliveryAddress?.phone || "";

    if (!name || !email || !phone) {
      toast.error("Incomplete customer details. Please verify your address information.");
      return;
    }

    try {
      setIsPaying(true);

      const sessionPayload = {
        order_id: orderId,
        amount: normalizedAmount,
        name,
        email,
        phone,
      };

      const response = await axiosInstance.post(`/v1/orders/createPaymentSession`, sessionPayload);

      if (!response.data?.success) {
        toast.error(response.data?.message || "Failed to create payment session. Please try again.");
        setIsPaying(false);
        return;
      }

      const data = response.data.data ?? {};
      const razorpayOrderId =
        (data && (data.paymentGatewayOrderId || data.order_id || data.razorpay_order_id)) || paymentDetails?.paymentGatewayOrderId;
      const razorpayKey = data?.razorpay_key || process.env.NEXT_PUBLIC_R_API_KEY || paymentDetails?.mid;
      const rawAmount = typeof data?.amount === "number" ? data.amount : normalizedAmount;
      const amountInPaise = Math.round(Number(rawAmount) * 100);

      if (!razorpayOrderId || !razorpayKey) {
        toast.error("Payment gateway configuration missing. Please contact support.");
        setIsPaying(false);
        return;
      }

      const options: RazorpayOptions = {
        key: razorpayKey,
        amount: amountInPaise,
        currency: "INR",
        name: "Rathore Buildmart",
        order_id: String(razorpayOrderId),
        prefill: {
          name,
          email,
          contact: phone,
        },
        handler: async ({ razorpay_payment_id, razorpay_order_id, razorpay_signature }) => {
          try {
            setIsPaying(true);
            const verificationResponse = await axiosInstance.post(`/v1/orders/check-out/verify-razorpay`, {
              system_order_id: systemOrderId,
              payment_gateway_id: razorpay_order_id,
              razorpay_payment_id,
              razorpay_signature,
            });
            await clearCartAfterOrder();
            dispatch(incrementOrderCount(1));
            toast.success("Payment verified successfully.");
            const orderPlacedPayload = {
              ...(orderConfirmation || {}),
              paymentDetails: {
                ...(orderConfirmation?.paymentDetails || {}),
                razorpay_payment_id,
                razorpay_signature,
                paymentGatewayOrderId: razorpay_order_id,
              },
              verification: verificationResponse.data?.data ?? null,
            };

            try {
              localStorage.setItem("orderPlacedData", JSON.stringify(orderPlacedPayload));
            } catch (storageError) {
              console.error("Failed to store order placed data:", storageError);
            }

            localStorage.removeItem("orderConfirmationData");
            router.push("/carts/order-placed");
          } catch (verificationError) {
            console.error("Payment verification failed:", verificationError);
            const message =
              typeof verificationError === "object" &&
              verificationError !== null &&
              "response" in verificationError &&
              (verificationError as { response?: { data?: { message?: string } } }).response?.data?.message;
            toast.error(message || "Payment verification failed. Please contact support.");
          } finally {
            setIsPaying(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsPaying(false);
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error: unknown) {
      console.error("Failed to create payment session:", error);
      const message =
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(message || "Failed to initiate payment. Please try again.");
    } finally {
      setIsPaying(false);
    }
  };

  const renderAddress = (title: string, address?: StoredAddress | null) => {
    if (!address) return null;

    const addressLines = [
      address.addressLine1,
      address.addressLine2,
      [address.taluka, address.district].filter(Boolean).join(", "),
      [address.state, address.pincode].filter(Boolean).join(" - "),
    ]
      .filter((line) => line && line.trim().length > 0)
      .join(", ");

    return (
      <div className="border border-gray-200 rounded-lg p-4 bg-white" key={title}>
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-base">{title}</h3>
          {address.default && <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-lg text-xs">Default</span>}
        </div>
        <p className="text-sm text-gray-700 mt-2 font-medium">{address.name}</p>
        <div className="flex items-center gap-2 text-gray-600 text-sm mt-2">
          <MapPin className="w-4 h-4 text-gray-500" />
          <p>{addressLines}</p>
        </div>
        {address.phone && (
          <div className="flex items-center gap-2 text-gray-600 text-sm mt-1">
            <Phone className="w-4 h-4 text-gray-500" />
            <p>{address.phone}</p>
          </div>
        )}
        {address.email && <p className="text-sm text-gray-600 mt-1">Email: {address.email}</p>}
        {address.gst && <p className="text-sm text-gray-600 mt-1">GST: {address.gst}</p>}
      </div>
    );
  };

  if (isLoading) {
    return (
      <section className="w-full bg-gray-50 flex items-center justify-center min-h-[60vh]">
        <p className="text-sm text-gray-600">Loading payment details...</p>
      </section>
    );
  }

  if (loadError || !orderConfirmation) {
    return (
      <section className="w-full bg-gray-50 flex flex-col items-center justify-center min-h-[60vh] space-y-4 text-center px-4">
        <p className="text-base text-gray-700">{loadError}</p>
        <Button onClick={() => router.push("/carts")} className="bg-primary cursor-pointer text-white hover:bg-primary/90">
          Go to Cart
        </Button>
      </section>
    );
  }

  return (
    <section className="w-full bg-gray-50 relative pb-48 md:pb-0 lg:py-4 md:px-5 lg:px-20">
      {/* Mobile Header */}
      <div className="lg:hidden flex px-6 py-5 border-b border-gray-50 items-center justify-between sticky top-0 bg-white z-[30]">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
            <ArrowLeft size={18} className="text-gray-900" />
          </button>
          <h2
            style={{ fontFamily: 'Pangram', fontWeight: 500, fontSize: '18px', lineHeight: '155%', color: '#1F2A37', verticalAlign: 'middle' }}
          >
            Payment
          </h2>
        </div>
        <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Steps 3/5</span>
      </div>

      <div className="lg:max-w-[1440px] mx-auto p-4 md:p-0">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onLoad={() => setIsRazorpayLoaded(true)}
        onError={() => {
          setIsRazorpayLoaded(false);
          toast.error("Failed to load payment gateway. Please refresh the page.");
        }}
      />
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* LEFT SIDE */}
        <div className="col-span-12 md:col-span-8 rounded-lg space-y-6">
          {/* Address Section */}
          <section className="bg-white p-2 shadow-sm rounded-lg space-y-4">
            <h2 className="text-lg font-semibold">Address Details</h2>
            <div className="border-b border-gray-200"></div>
            <div className="space-y-4">
              {renderAddress("Delivery Address", deliveryAddress)}
              {billingSame
                ? null
                : billingAddress && (
                    <>
                      <div className="border-b border-dashed border-gray-200" />
                      {renderAddress("Billing Address", billingAddress)}
                    </>
                  )}
            </div>
          </section>

          {/* Order Summary */}
          <Card className="p-4 bg-white shadow-sm border-none">
            <h3 className="font-semibold text-base">Order Summary</h3>
            <div className="border-t border-gray-200 my-3"></div>
            <div className="space-y-3">
              {orderSummary.map((item) => (
                <div key={item.id} className="flex gap-3">
                  <Image
                    src={item.image || "/placeholder.png"}
                    alt={item.name}
                    width={56}
                    height={56}
                    className="w-14 h-14 rounded-md object-cover"
                    unoptimized
                  />
                  <div>
                    <p className="text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-gray-500">Qty: {item.qty}</p>
                  </div>
                </div>
              ))}
              {orderSummary.length === 0 && <p className="text-sm text-gray-500">Order summary is unavailable.</p>}
            </div>
          </Card>

          
        </div>

        {/* RIGHT SIDE */}
        <div className="col-span-12 md:col-span-4 space-y-4">
          

          {/* Pricing Details */}
          <Card className="p-2 bg-white shadow-sm rounded-lg border-none">
            <h3 className="font-semibold text-gray-800 mb-2">Pricing Details</h3>
            <div className="border-t border-gray-200 mb-3"></div>
            <CardContent className="p-0 space-y-2 text-sm text-gray-700">
              <div className="flex justify-between">
                <span>Total Weight</span>
                <span className="font-medium">
                  {typeof pricing?.totalWeight === "number" ? `${pricing.totalWeight} kg` : pricing?.totalWeight || "-"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-medium">{formatCurrency(pricing?.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Total MRP</span>
                <span className="font-medium">{formatCurrency(pricing?.totalMRP)}</span>
              </div>
              {pricing && pricing.discount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Discount</span>
                  <span>-{formatCurrency(pricing.discount)}</span>
                </div>
              )}
              {pricing && pricing.promoDiscount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Promo Discount</span>
                  <span>-{formatCurrency(pricing.promoDiscount)}</span>
                </div>
              )}
              {pricing && pricing.cgst > 0 && (
                <div className="flex justify-between">
                  <span>Incl. CGST</span>
                  <span>{formatCurrency(pricing.cgst)}</span>
                </div>
              )}
              {pricing && pricing.sgst > 0 && (
                <div className="flex justify-between">
                  <span>Incl. SGST</span>
                  <span>{formatCurrency(pricing.sgst)}</span>
                </div>
              )}
              {pricing && pricing.totalTax > 0 && (
                <div className="flex justify-between">
                  <span>Total Tax</span>
                  <span>{formatCurrency(pricing.totalTax)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="flex items-center gap-1">
                  Delivery Charges <Info size={14} className="text-gray-400 cursor-pointer" />
                </span>
                <span>{formatCurrency(pricing?.shipping)}</span>
              </div>
              <div className="border-t border-gray-200 my-2"></div>
              <div className="flex justify-between items-center text-base font-semibold">
                <span>Total Payable</span>
                <span className="flex flex-col items-end">
                  <span className="text-lg font-bold">{formatCurrency(pricing?.finalAmount)}</span>
                  <span className="text-xs text-muted-foreground">Inclusive of all taxes</span>
                </span>
              </div>
              <Button
                onClick={handlePayOnline}
                disabled={isPaying}
                className="hidden lg:flex cursor-pointer items-center justify-center gap-2 w-full mt-3 bg-primary text-white font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPaying ? "Processing..." : "Pay Online"}
              </Button>
              <Button
                variant="outline"
                disabled
                onClick={() => router.push("/carts/confirmorder")}
                className="hidden lg:flex cursor-pointer items-center justify-center gap-2 w-full mt-3 border-gray-300 text-black font-medium bg-muted hover:bg-muted/90"
              >
                <WalletMinimal size={18} /> Cash On Delivery
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Mobile Sticky Footer */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-5 z-[100] shadow-[0_-8px_30px_rgba(0,0,0,0.08)] flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-gray-400 font-bold uppercase tracking-wider text-[10px]">Total Payable</span>
          <span className="text-xl font-bold text-gray-900 leading-none">{formatCurrency(pricing?.finalAmount)}</span>
        </div>
        <div className="flex flex-col gap-2">
          <Button
            onClick={handlePayOnline}
            disabled={isPaying}
            className="w-full bg-primary hover:bg-primary/90 text-white font-bold h-12 rounded-xl shadow-lg shadow-primary/20 active:scale-95 transition-all text-sm uppercase tracking-wider"
          >
            {isPaying ? "Processing..." : "Pay Online"}
          </Button>
          <Button
            variant="outline"
            disabled
            onClick={() => router.push("/carts/confirmorder")}
            className="w-full border-gray-200 text-gray-700 font-bold h-12 rounded-xl hover:bg-gray-50 active:scale-95 transition-all text-sm uppercase tracking-wider bg-gray-50/50"
          >
            <WalletMinimal size={18} className="mr-2" /> Cash On Delivery
          </Button>
        </div>
      </div>
    </div>
    </section>
  );
}
