"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Phone, Info, Receipt, PackageCheck } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";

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
  razorpay_payment_id?: string;
  razorpay_signature?: string;
  [key: string]: unknown;
} | null;

type StoredOrderPlaced = {
  orderSummary?: StoredOrderSummary[];
  addresses?: {
    delivery?: StoredAddress | null;
    billing?: StoredAddress | null;
    billingSame?: boolean;
  };
  pricing?: StoredPricing;
  paymentDetails?: StoredPaymentDetails;
  verification?: Record<string, unknown> | null;
};

const buildAddressLines = (address?: StoredAddress | null) => {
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
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <h3 className="font-semibold text-base">{address.name}</h3>
        {address.default && <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-lg text-xs">Default</span>}
      </div>
      <div className="flex items-start gap-2 text-gray-700 text-sm">
        <MapPin className="w-4 h-4 mt-0.5 text-gray-500" />
        <p>{addressLines}</p>
      </div>
      {address.phone && (
        <div className="flex items-center gap-2 text-gray-600 text-sm">
          <Phone className="w-4 h-4 text-gray-500" />
          <p>{address.phone}</p>
        </div>
      )}
      {address.email && <p className="text-sm text-gray-600">Email: {address.email}</p>}
      {address.gst && <p className="text-sm text-gray-600">GST: {address.gst}</p>}
    </div>
  );
};

export default function OrderPlacedPage() {
  const router = useRouter();
  const [orderData, setOrderData] = useState<StoredOrderPlaced | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const stored = typeof window !== "undefined" ? localStorage.getItem("orderPlacedData") : null;
      if (stored) {
        const parsed: StoredOrderPlaced = JSON.parse(stored);
        setOrderData(parsed);
      } else {
        toast.error("Order details not found. Redirecting to orders page.");
        router.replace("/profile/myorder");
      }
    } catch (error) {
      console.error("Failed to load order placed data:", error);
      toast.error("Unable to load your order details. Redirecting to orders page.");
      router.replace("/profile/myorder");
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (orderData) {
      try {
        localStorage.removeItem("orderPlacedData");
      } catch (error) {
        console.warn("Failed to clear order placed data:", error);
      }
    }
  }, [orderData]);

  const orderSummary = orderData?.orderSummary ?? [];
  const pricing = orderData?.pricing;
  const paymentDetails = orderData?.paymentDetails;
  const deliveryAddress = orderData?.addresses?.delivery;
  const billingAddress = orderData?.addresses?.billing;
  const billingSame = orderData?.addresses?.billingSame;
  const verificationSystemOrderId =
    orderData?.verification &&
    typeof orderData.verification === "object" &&
    orderData.verification !== null &&
    "system_order_id" in orderData.verification
      ? (orderData.verification as { system_order_id?: string | number }).system_order_id
      : undefined;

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

  if (isLoading) {
    return (
      <section className="w-full bg-gray-50 flex items-center justify-center min-h-[60vh]">
        <p className="text-sm text-gray-600">Fetching your order details...</p>
      </section>
    );
  }

  if (!orderData) {
    return null;
  }

  return (
    <section className="w-full bg-gray-50 relative py-10 md:px-5 lg:px-20">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="col-span-12 md:col-span-8 space-y-6">
          <Card className="p-6 bg-white shadow-sm">
            <div className="flex items-center gap-3">
              <PackageCheck className="w-8 h-8 text-primary" />
              <div>
                <h2 className="text-xl font-semibold">Order Placed Successfully</h2>
                <p className="text-sm text-gray-600">
                  Thank you for shopping with Rathore Buildmart. A confirmation has been sent to your email.
                </p>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4 mt-6 text-sm text-gray-700">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-gray-500" />
                <span>
                  Order ID:{" "}
                  <strong>
                    {paymentDetails?.system_order_id ??
                      paymentDetails?.paymentGatewayOrderId ??
                      verificationSystemOrderId ??
                      "—"}
                  </strong>
                </span>
              </div>
              {paymentDetails?.razorpay_payment_id && (
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-gray-500" />
                  <span>
                    Payment ID: <strong>{paymentDetails.razorpay_payment_id}</strong>
                  </span>
                </div>
              )}
            </div>
          </Card>

          <Card className="p-6 bg-white shadow-sm">
            <h3 className="font-semibold text-lg">Delivery Address</h3>
            <div className="border-b border-gray-200 my-3" />
            {buildAddressLines(deliveryAddress) || <p className="text-sm text-gray-500">Delivery address unavailable.</p>}
          </Card>

          {!billingSame && (
            <Card className="p-6 bg-white shadow-sm">
              <h3 className="font-semibold text-lg">Billing Address</h3>
              <div className="border-b border-gray-200 my-3" />
              {buildAddressLines(billingAddress) || <p className="text-sm text-gray-500">Billing address unavailable.</p>}
            </Card>
          )}

          <Card className="p-6 bg-white shadow-sm">
            <h3 className="font-semibold text-lg">Order Items</h3>
            <div className="border-b border-gray-200 my-3" />
            <div className="space-y-3">
              {orderSummary.length > 0 ? (
                orderSummary.map((item) => (
                  <div key={item.id} className="flex gap-3">
                    <img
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
                ))
              ) : (
                <p className="text-sm text-gray-500">Order items unavailable.</p>
              )}
            </div>
          </Card>
        </div>

        <div className="col-span-12 md:col-span-4 space-y-4">
          <Card className="p-5 bg-white shadow-sm rounded-lg">
            <h3 className="font-semibold text-gray-800 mb-2">Pricing Summary</h3>
            <div className="border-t border-gray-200 mb-3" />
            <CardContent className="p-0 space-y-2 text-sm text-gray-700">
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
                  Delivery Charges <Info size={14} className="text-gray-400" />
                </span>
                <span>{formatCurrency(pricing?.shipping)}</span>
              </div>
              <div className="border-t border-gray-200 my-2"></div>
              <div className="flex justify-between items-center text-base font-semibold">
                <span>Total Paid</span>
                <span className="flex flex-col items-end">
                  <span className="text-lg font-bold">{formatCurrency(pricing?.finalAmount)}</span>
                  <span className="text-xs text-muted-foreground">Inclusive of all taxes</span>
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="p-5 bg-white shadow-sm rounded-lg">
            <h3 className="font-semibold text-gray-800 mb-2">Payment Details</h3>
            <div className="border-t border-gray-200 mb-3" />
            <CardContent className="p-0 space-y-2 text-sm text-gray-700">
              {paymentDetails ? (
                <>
                  {paymentDetails.system_order_id && (
                    <div className="flex justify-between gap-4">
                      <span className="font-medium">Order ID</span>
                      <span className="text-gray-600 break-all">{String(paymentDetails.system_order_id)}</span>
                    </div>
                  )}
                  {paymentDetails.razorpay_payment_id && (
                    <div className="flex justify-between gap-4">
                      <span className="font-medium">Payment ID</span>
                      <span className="text-gray-600 break-all">{String(paymentDetails.razorpay_payment_id)}</span>
                    </div>
                  )}
                  {paymentDetails.paymentGatewayOrderId && (
                    <div className="flex justify-between gap-4">
                      <span className="font-medium">Gateway Order ID</span>
                      <span className="text-gray-600 break-all">{String(paymentDetails.paymentGatewayOrderId)}</span>
                    </div>
                  )}
                  {paymentDetails.method && (
                    <div className="flex justify-between gap-4">
                      <span className="font-medium">Payment Method</span>
                      <span className="text-gray-600">{String(paymentDetails.method)}</span>
                    </div>
                  )}
                  {!paymentDetails.system_order_id && !paymentDetails.razorpay_payment_id && (
                    <p className="text-sm text-gray-500">Payment details unavailable.</p>
                  )}
                </>
              ) : (
                <p className="text-sm text-gray-500">Payment details unavailable.</p>
              )}
            </CardContent>
          </Card>

          <div className="space-y-3">
            <Button variant="outline" className="cursor-pointer  items-center gap-2 w-full mt-3 border-gray-300 text-black font-medium bg-muted hover:bg-muted/90"
              onClick={() => router.push("/profile/myorder")}
            >
              View My Orders
            </Button>
            <Button
              variant="outline"
              className="w-full cursor-pointer uppercase border-gray-300 text-white bg-primary hover:bg-primary/90 hover:text-white"
              onClick={() => router.push("/")}
            >
              Continue Shopping
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

