"use client";
import { MapPin, ArrowLeft, Heart, ShoppingCart } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input"; import { Star } from "lucide-react";
import { Textarea } from "@/components/ui/textarea"
import axiosInstance from "@/config/service/axios";
import moment from "moment";
import { useAppDispatch } from "@/store/hooks";
import { setOrderCount } from "@/store/ordercount";
import { ProfileSkeleton } from "@/components/skeletons/ProfileSkeleton";
import { useAppSelector } from "@/store/hooks";
import { actions as cartActions } from "@/store/cart";
import { useRouter } from "next/navigation";

export default function MyOrder() {
  // Example: In real app you'll fetch this from API
  type Order = {
    id: string;
    orderRefNo: string;
    order_status: string;
    createdAt: string;
    total: string;
    orders_items: unknown[];
  };
  const [orders, setOrders] = useState<Order[]>([]);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState<number>(0);
  const [message, setMessage] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); console.log({ rating, message, file }); setOpen(false); };
  const [mounted, setMounted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  useEffect(() => setMounted(true), []);
  const dispatch = useAppDispatch();
  const router = useRouter();

  const fetchData = useCallback(() => {
    setIsLoading(true);
    axiosInstance
      .get(`/v1/orders/get-all`)
      .then((response) => {
        if (response.data.success) {
          const responseOrders = response.data.data.orderData || [];
          setOrders(responseOrders);
          dispatch(setOrderCount(responseOrders.length));
        } else {
          setOrders([]);
          dispatch(setOrderCount(0));
        }
        setIsLoading(false);
      })
      .catch((error) => {
        console.error(error);
        dispatch(setOrderCount(0));
        setIsLoading(false);
      });
  }, [dispatch]);
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  const statusColors: Record<string, string> = {
    recieved: "text-yellow-500 bg-yellow-500",
    confirmed: "text-orange-500 bg-orange-500",
    awb: "text-blue-500 bg-blue-500",
    shipped: "text-indigo-500 bg-indigo-500",
    delivered: "text-green-600 bg-green-500",
    cancelled: "text-red-500 bg-red-500",
    return_requested: "text-pink-500 bg-pink-500",
    returned: "text-purple-500 bg-purple-500",
  };

  const normalizeStatus = (status: string | undefined | null) => (status ? status.toLowerCase() : "");
  const formatStatus = (status: string | undefined | null) => {
    if (!status) return "";
    const spaced = status.replace(/_/g, " ").toLowerCase();
    return spaced.replace(/\b\w/g, (c) => c.toUpperCase());
  };
  const getStatusColor = (status: string) => {
    const colors = statusColors[status] || "text-gray-500 bg-gray-200";

    // Split "text-orange-500 bg-orange-100"
    const [textColor, bgColor] = colors.split(" ");

    return {
      text: textColor,   // text-orange-500
      bg: bgColor        // bg-orange-100  <-- use for dot
    };
  };



  const { push } = useRouter()

  const handleGoToOrderDetails = (id: string) => {
    push(`/orderDetails?id=${id}`)

  }

  const wishlistCount = useAppSelector((state) => state.wishlistcount?.count || 0);
  const cartItems = useAppSelector((state) => state.cartlist?.data || []);

  return (
    <>
      {isLoading && <ProfileSkeleton />}
      <section className="bg-white relative w-full min-h-[481px] h-auto rounded-lg shadow-sm lg:border border-gray-100">

        <div className="flex flex-col py-7 ml-5 mr-5">
          {/* Title */}
          <div className="flex items-center justify-start mr-4">
            <h2 className="text-lg font-bold mb-6 font-serif">
              My Orders {orders.length > 0 ? `(${orders.length})` : ""}
            </h2>
          </div>
          {/* Divider */}
          <div className="w-full border-b border-gray-200 mb-5"></div>

          {orders.length === 0 ? (
            // Empty state
            <div className="flex flex-col items-center text-center  ">
              <MapPin size={100} className="text-primary text-6xl mb-4" />
              <h3 className="text-lg font-serif font-semibold mb-2">
                Start Your First Order
              </h3>
              <p className="text-muted-foreground font-serif text-md max-w-md mb-6">
                No orders found in your account. Browse our products and place your
                first order to get started.
              </p>
              <button onClick={() => push("/")} className="bg-primary cursor-pointer font-serif text-white font-semibold px-6 py-2 rounded hover:bg-primary/90 transition">
                DISCOVER PRODUCTS
              </button>
            </div>
          ) : (
            // Orders list
            <div className="flex flex-col space-y-6 flex-1 h-auto overflow-y-visible">
              {orders.map((order, index) => (
                <div key={`${order.id}-${index}`} className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center border-b border-border-border pb-2" >
                  {/* Order Info (6 columns) */}
                  <div className="sm:col-span-6">
                    <p className="font-serif font-semibold text-mono">#{order.orderRefNo}</p>
                    <div className="text-sm text-sans flex items-center gap-3 text-gray-600">

                      <div className="flex items-center gap-2">
                        {(() => {
                          const colors = getStatusColor(normalizeStatus(order.order_status));
                          return (
                            <>
                              {/* Dot */}
                              <span className={`w-2 h-2 rounded-full ${colors.bg}`}></span>

                              {/* Text */}
                              <span className={`font-medium text-sans ${colors.text}`}>
                                Orders {formatStatus(order.order_status)}
                              </span>
                            </>
                          );
                        })()}
                      </div>

                      <span> at {moment(order.createdAt).format("DD MMM YYYY hh:mm A")}</span>
                    </div>
                  </div>

                  {/* Order Total (3 columns) */}
                  <div className="sm:col-span-3">
                    <p className="text-lg font-serif font-bold text-muted-foreground">Total</p>
                    <p className="font-serif font-bold text-muted-foreground">
                      ₹{order.total} {''} <span className="text-sm text-muted-foreground">({order?.orders_items.length} items)
                      </span>
                    </p>
                  </div>

                  {/* Actions (3 columns) */}
                  <div className="sm:col-span-3 flex flex-col items-end">
                    <button
                      onClick={() => handleGoToOrderDetails(order.id)}
                      className="px-2 lg:px-3 py-1 border border-border-border cursor-pointer text-muted-foreground rounded-md whitespace-nowrap">
                      View Details
                    </button>
                
                  </div>
                </div>
              ))}
            </div>


          )}
        </div>
      </section>


      {mounted && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="m-0 p-6 rounded-xl border-none bg-white max-w-md w-full">
            <form onSubmit={handleSubmit} className="space-y-5">
              <DialogHeader className="border-b pb-4">
                <div className="flex items-center justify-between">
                  <DialogTitle className="text-xl font-semibold">Write A Review</DialogTitle>

                </div>
              </DialogHeader>
              {/* Rating */}
              <div className="flex space-x-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star}
                    size={28}
                    className={`cursor-pointer ${star <= rating ? "fill-orange-500 text-orange-500" : "text-gray-300"}`}
                    onClick={() => setRating(star)}
                  />
                ))}
              </div>
              {/* Message */}
              <Textarea placeholder="Message"
                value={message}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setMessage(e.target.value)}
                className="resize-none"
              />
              {/* Upload Document */}
              <div>
                <Input type="file"
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    const nextFile = e.target.files && e.target.files.length > 0 ? e.target.files[0] : null;
                    setFile(nextFile);
                  }}
                  className="cursor-pointer"
                />
              </div>
              {/* Footer */} <DialogFooter className="flex justify-center">


                <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-white"> Submit </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

