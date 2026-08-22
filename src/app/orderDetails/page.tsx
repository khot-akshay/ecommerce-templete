"use client";

import { MapPin, Truck, CreditCard, Star, House, ChevronRight, Info, ArrowLeft } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import axiosInstance from "@/config/service/axios";
import React, { useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import OrderDetailsSkeleton from "@/components/skeletons/OrderDetailsSkeleton";

export default function OrderDetails() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const idFromQuery = searchParams.get("id");

  type ProductValue = { parent_attribute?: { name?: string }; value?: string };
  type Product = {
    id?: number | string;
    primary_image?: string;
    parent_prod?: { primary_image?: string; id?: number | string };
    name?: string;
    product_values?: ProductValue[];
    width?: string | number;
    length?: string | number;
    price_per_sqft?: string | number;
    price_per_box?: string | number;
  };
  type OrderItem = {
    id: number | string;
    selling_price?: string | number;
    price_per_box?: string | number;
    quantity?: number | string;
    order_item_product?: Product;
  };
  type Address = {
    name?: string;
    address_line_1?: string;
    district?: string;
    pincode?: string;
    state?: string;
  };
  type Order = {
    orderRefNo?: string;
    orders_items?: OrderItem[];
    shipping_address?: Address;
    billing_address?: Address;
    total_mrp?: number | string;
    discount?: number | string;
    coupon_discount?: number | string;
    coupon_code?: string;
    taxes?: number | string;
    shipping_charge?: number | string;
    total?: number | string;
    payment_gateway?: string;
    payment_status?: string;
    total_weight?: string | number;
    order_status?: string;
  };

  const [order, setOrder] = React.useState<Order | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isReviewOpen, setIsReviewOpen] = React.useState(false);
  const [selectedProductId, setSelectedProductId] = React.useState<string | number | null>(null);
  const [rating, setRating] = React.useState<number>(0);
  const [feedback, setFeedback] = React.useState<string>("");
  const [image, setImage] = React.useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const fetchOrderDetails = (id: string) => {
    if (!id) return;
    setIsLoading(true);
    axiosInstance
      .get(`/v1/orders/get/${id}`)
      .then((response) => {
        if (response.data.success) {
          setOrder(response?.data?.data);
        }
        setIsLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    if (idFromQuery) fetchOrderDetails(idFromQuery);
  }, [idFromQuery]);

  const currency = (val?: number | string) => {
    if (val === undefined || val === null) return "-";
    const num = typeof val === "string" ? Number(val) : val;
    if (Number.isNaN(num)) return String(val);
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(num);
  };

  const handleReviewSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedProductId) return;
    try {
      setIsSubmitting(true);
      if (image) {
        const form = new FormData();
        form.append("rating", String(rating));
        form.append("feedback", feedback);
        form.append("image", image);
        await axiosInstance.post(`/v1/ratings/create/${selectedProductId}`, form, { headers: { "Content-Type": "multipart/form-data" } });
      } else {
        const payload = { rating, feedback } as { rating: number; feedback: string };
        await axiosInstance.post(`/v1/ratings/create/${selectedProductId}`, payload);
      }
      setIsReviewOpen(false);
      setRating(0);
      setFeedback("");
      setImage(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {isLoading && <OrderDetailsSkeleton />}
      {!isLoading && (
        <section className="bg-gray-50 min-h-screen">
          <div className="lg:hidden sticky top-0 z-[100] bg-white border-b border-gray-100 flex items-center justify-between px-6 py-5 shadow-sm">
            <div className="flex items-center gap-3">
              <button onClick={() => router.back()} className="p-1 hover:bg-gray-50 rounded-full transition-colors">
                <ArrowLeft size={20} className="text-gray-900" />
              </button>
              <h2
                style={{ fontFamily: 'Pangram', fontWeight: 500, fontSize: '18px', lineHeight: '155%', color: '#1F2A37', verticalAlign: 'middle' }}
              >
                Order Details
              </h2>
            </div>
          </div>

          <div className="mx-auto px-4 md:px-12 py-6 max-w-[1440px]">

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 ">
              <div className="lg:col-span-2 space-y-4">
                <Card className="shadow-sm border-none p-4">
                  <CardHeader>
                    <CardTitle>Order Items</CardTitle>
                  </CardHeader>

                  <CardContent className="space-y-3">
                    {order?.orders_items?.map((it: OrderItem) => {
                      const prod = it?.order_item_product || {};
                      const image = prod?.primary_image || prod?.parent_prod?.primary_image || "/showroom.png";
                      const title = prod?.name || "Product";

                      const priceSqft = Number(prod?.price_per_sqft || 0);
                      const priceBox = Number(prod?.price_per_box || 0);

                      const qty = Number(it?.quantity || 0);
                      const lineTotal = priceBox > 0 ? (priceBox * qty) : (Number(it?.selling_price || 0) * qty);

                      const sizeFromAttr = Array.isArray(prod?.product_values)
                        ? prod.product_values.find((a: ProductValue) => a?.parent_attribute?.name === "Size")?.value
                        : undefined;
                      const sizeFallback = prod?.width && prod?.length ? `${prod?.length} × ${prod?.width} mm` : undefined;
                      const sizeText = sizeFromAttr || sizeFallback;
                      const coverage = Array.isArray(prod?.product_values)
                        ? prod.product_values.find((a: ProductValue) => a?.parent_attribute?.name === "Total Coverage Area")?.value
                        : undefined;
                      return (
                        <div key={it?.id} className="flex flex-row items-start gap-4 border-none rounded-md p-3 bg-white hover:bg-gray-50/50 transition-colors">
                          <div className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-md overflow-hidden bg-gray-50 flex-shrink-0">
                            <img src={image} alt={title} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm sm:text-base text-gray-900 leading-tight truncate-2-lines">{title}</p>
                            <div className="flex flex-col gap-1 mt-1 text-gray-400 font-medium tracking-tight">
                              {sizeText && <p className="text-[11px] sm:text-sm">{sizeText}</p>}
                              {coverage && <p className="text-[11px] sm:text-sm">Area: {coverage} Sq.Ft</p>}
                              <p className="text-[11px] sm:text-sm">Qty: {qty}</p>
                            </div>

                            <div className="flex items-center gap-x-6 gap-y-1 flex-wrap mt-2 pt-2 border-t border-gray-100">
                              <div className="text-gray-900">
                                <span className="font-bold text-sm sm:text-lg">{currency(priceSqft)}</span>
                                <span className="text-[10px] sm:text-sm text-gray-400">/Sq.Ft</span>
                              </div>
                              <div className="text-sm sm:text-lg font-bold text-gray-900">
                                {currency(lineTotal)}
                              </div>
                            </div>

                            {order?.order_status?.toLowerCase() === "completed" && (
                              <div className="mt-2 text-right">
                                <button
                                  onClick={() => { setSelectedProductId(prod?.id || prod?.parent_prod?.id || null); setIsReviewOpen(true); }}
                                  className="text-[10px] font-bold text-secondary uppercase tracking-wider underline underline-offset-4"
                                >
                                  Write Review
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-4">
                <Card className="shadow-sm border-none p-4">
                  <CardHeader>
                    <CardTitle>Delivery Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <MapPin size={16} />
                      <span>
                        {order?.shipping_address
                          ? `${order?.shipping_address?.name}, ${order?.shipping_address?.address_line_1}, ${order?.shipping_address?.district} - ${order?.shipping_address?.pincode}, ${order?.shipping_address?.state}`
                          : "Delivery Address"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Truck size={16} />
                      <span>
                        {order?.billing_address
                          ? `${order?.billing_address?.name}, ${order?.billing_address?.address_line_1}, ${order?.billing_address?.district} - ${order?.billing_address?.pincode}, ${order?.billing_address?.state}`
                          : "Billing Address"}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <Card className="p-4 border-none shadow-sm">
                  <CardHeader>
                    <CardTitle>Pricing Details</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm space-y-3 pt-4">
                    <div className="flex justify-between text-gray-600">
                      <span>Total Weight</span>
                      <span className="font-medium">{order?.total_weight ? `${order.total_weight} kg` : "1,100 kg"}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Total MRP</span>
                      <span className="font-medium">{currency(order?.total_mrp)}</span>
                    </div>
                    {Number(order?.discount || 0) > 0 && (
                      <div className="flex justify-between text-green-600 font-medium">
                        <span>Discount</span>
                        <span>-{currency(order?.discount)}</span>
                      </div>
                    )}

                    {/* Inclusive Taxes - split total tax into CGST/SGST */}
                    {(() => {
                      const totalTax = Number(order?.taxes || 0);
                      const splitTax = totalTax / 2;
                      return (
                        <>
                          <div className="flex justify-between text-gray-600">
                            <span>Incl. CGST</span>
                            <span className="font-medium">{currency(splitTax)}</span>
                          </div>
                          <div className="flex justify-between text-gray-600">
                            <span>Incl. SGST</span>
                            <span className="font-medium">{currency(splitTax)}</span>
                          </div>
                        </>
                      );
                    })()}

                    {Number(order?.coupon_discount || 0) > 0 && (
                      <div className="flex justify-between text-green-600 font-medium">
                        <span>
                          Coupon <span className="text-blue-500 font-bold uppercase text-[10px]">({order?.coupon_code || "COUPON"})</span>
                        </span>
                        <span>-{currency(order?.coupon_discount)}</span>
                      </div>
                    )}

                    <div className="flex justify-between text-gray-600">
                      <div className="flex items-center gap-1">
                        <span>Delivery Charges</span>
                        <Info size={14} className="text-gray-400 cursor-pointer" />
                      </div>
                      <span className="font-medium">{currency(order?.shipping_charge)}</span>
                    </div>

                    <div className="border-t border-gray-100 my-4" />
                    <div className="flex justify-between items-center text-lg font-bold">
                      <span>Total Paid</span>
                      <div className="flex flex-col items-end">
                        <span className="text-[#1F2A37]">{currency(order?.total)}</span>
                        <span className="text-[10px] text-gray-400 font-normal mt-0.5">Inclusive of all taxes</span>
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      className="w-full mt-2 flex items-center justify-center gap-2"
                    >
                      <CreditCard size={16} />
                      {order?.payment_status?.toLowerCase() === "paid"
                        ? "Paid"
                        : `Cash on Delivery (${order?.payment_status || "-"})`}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
            {/* Review Dialog */}
            <Dialog open={isReviewOpen} onOpenChange={(o) => { setIsReviewOpen(o); if (!o) { setRating(0); setFeedback(""); setImage(null); } }}>
              <DialogContent className="m-0 p-6 rounded-xl border-none bg-white max-w-md w-full">
                <form
                  onSubmit={handleReviewSubmit}
                  className="space-y-5"
                >
                  <DialogHeader className="border-b pb-4">
                    <div className="flex items-center justify-between">
                      <DialogTitle className="text-xl font-semibold">Write A Review</DialogTitle>
                    </div>
                  </DialogHeader>
                  <div className="flex flex-col gap-1">
                    <div className="flex space-x-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star key={star} size={28} className={`cursor-pointer ${star <= rating ? "fill-orange-500 text-orange-500" : "text-gray-300"}`} onClick={() => setRating(star)} />
                      ))}
                    </div>
                  </div>
                  <div>
                    <Textarea placeholder="Message" className="resize-none" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
                  </div>
                  <div>
                    <Input type="file" accept="image/png, image/jpeg, image/jpg" className="cursor-pointer" onChange={(e) => {
                      const f = e.target.files && e.target.files.length > 0 ? e.target.files[0] : null;
                      setImage(f);
                    }} />
                  </div>
                  <DialogFooter>
                    <Button type="submit" disabled={isSubmitting} className="w-full cursor-pointer bg-primary hover:bg-primary/90 text-white">
                      {isSubmitting ? "Submitting..." : "Submit"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </section>
      )}
    </>
  );
}
