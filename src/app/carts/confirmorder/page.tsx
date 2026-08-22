"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { MapPin, Phone, CircleCheck, WalletMinimal, Info } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import axiosInstance from "@/config/service/axios"
import { toast } from "react-toastify"
import { useDispatch } from "react-redux"
import { actions as cartActions } from "@/store/cart"
import { resetCount } from "@/store/cartcount"
import { clearGuestSpaces } from "@/utils/spaceStorage"

type StoredAddress = {
  id: number; name: string; email: string; phone: string;
  addressLine1: string; addressLine2: string; district: string;
  taluka: string; state: string; pincode: string; gst: string;
  label: string; type: string; default: boolean;
}

type StoredOrderSummary = { id: number; name: string; qty: number; image: string }

type StoredPricing = {
  totalWeight: string | number; totalMRP: number; discount: number;
  cgst: number; sgst: number; promoDiscount: number; shipping: number;
  subtotal: number; totalTax: number; finalAmount: number;
}

type StoredOrderConfirmation = {
  orderSummary?: StoredOrderSummary[]
  addresses?: { delivery?: StoredAddress | null; billing?: StoredAddress | null; billingSame?: boolean }
  pricing?: StoredPricing
  paymentDetails?: Record<string, unknown> | null
  raw?: Record<string, unknown>
}

export default function ConfirmOrderPage() {
  const router = useRouter()
  const dispatch = useDispatch()
  const [orderData, setOrderData] = useState<StoredOrderConfirmation | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem("orderConfirmationData")
      if (stored) setOrderData(JSON.parse(stored))
      else router.replace("/carts")
    } catch { router.replace("/carts") }
  }, [router])

  const orderSummary = orderData?.orderSummary ?? []
  const pricing = orderData?.pricing
  const deliveryAddress = orderData?.addresses?.delivery
  const billingSame = orderData?.addresses?.billingSame

  const formatCurrency = (v?: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(v ?? 0)

  const buildAddressLine = (addr?: StoredAddress | null) => {
    if (!addr) return ""
    return [addr.addressLine1, addr.addressLine2, addr.taluka, addr.district, addr.state, addr.pincode]
      .filter(Boolean).join(", ")
  }

  const handleCOD = async () => {
    const paymentDetails = orderData?.paymentDetails
    const systemOrderId = paymentDetails?.system_order_id
    if (!systemOrderId) { toast.error("Order reference not found."); return }
    setIsLoading(true)
    try {
      const response = await axiosInstance.post(`/v1/orders/cod-payment`, { system_order_id: systemOrderId })
      if (response.data.success) {
        dispatch(cartActions.clearCart())
        dispatch(resetCount())
        clearGuestSpaces()
        const orderPlacedPayload = { ...orderData, paymentDetails: { ...paymentDetails, method: "COD" } }
        localStorage.setItem("orderPlacedData", JSON.stringify(orderPlacedPayload))
        localStorage.removeItem("orderConfirmationData")
        toast.success("Order confirmed!")
        router.push("/carts/order-placed")
      } else {
        toast.error(response.data.message || "Failed to confirm order")
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to confirm order")
    } finally {
      setIsLoading(false)
    }
  }

  if (!orderData) return null

  return (
    <section className="w-full bg-gray-50 relative py-10 md:px-5 lg:px-20">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* LEFT */}
        <div className="col-span-12 md:col-span-8 space-y-6">
          <div className="w-full bg-white rounded-lg p-6">
            <h2 className="text-lg font-semibold">Order Placed</h2>
            <div className="w-full border-b border-gray-200 mt-2 mb-8" />
            <div className="flex flex-col items-center justify-center space-y-4 py-6">
              <div className="bg-green-50 rounded-full p-4">
                <CircleCheck size={64} className="text-green-500" />
              </div>
              <h3 className="text-lg font-semibold">Order Placed Successfully!</h3>
              <p className="text-muted-foreground text-center max-w-md text-sm">
                Your order is confirmed. We have checked the stock and your items are being prepared for dispatch.
              </p>
              <button
                onClick={() => router.push("/")}
                className="bg-primary text-white font-medium px-6 py-2 rounded-md hover:bg-primary/90 cursor-pointer transition uppercase text-sm tracking-wide"
              >
                Discover Products
              </button>
            </div>
          </div>

          {deliveryAddress && (
            <section className="w-full bg-white p-6 shadow-sm rounded-lg">
              <h2 className="text-lg font-semibold">Address Details</h2>
              <div className="w-full border-b border-gray-200 mt-2 mb-4" />
              <div className="space-y-1">
                <p className="font-semibold">{deliveryAddress.name}</p>
                <div className="flex items-start gap-2 text-gray-600 text-sm">
                  <MapPin className="w-4 h-4 mt-0.5 text-gray-500 flex-shrink-0" />
                  <p>{buildAddressLine(deliveryAddress)}</p>
                </div>
                {deliveryAddress.phone && (
                  <div className="flex items-center gap-2 text-gray-600 text-sm">
                    <Phone className="w-4 h-4 text-gray-500" />
                    <p>{deliveryAddress.phone}</p>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT */}
        <div className="col-span-12 md:col-span-4 space-y-4">
          <Card className="p-4 bg-white shadow-sm">
            <h3 className="font-semibold">Order Summary</h3>
            <div className="w-full border-t border-gray-200 my-3" />
            <div className="space-y-3">
              {orderSummary.map((item) => (
                <div key={item.id} className="flex gap-3">
                  <img src={item.image || "/placeholder.png"} alt={item.name} className="w-14 h-14 rounded-md object-cover" />
                  <div>
                    <p className="text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-gray-500">Qty: {item.qty}</p>
                  </div>
                </div>
              ))}
              {orderSummary.length === 0 && <p className="text-sm text-gray-500">No items found.</p>}
            </div>
          </Card>

          <Card className="p-5 bg-white shadow-sm rounded-lg">
            <h3 className="font-semibold text-gray-800">Pricing Details</h3>
            <div className="w-full border-t border-gray-200 my-3" />
            <CardContent className="p-0 space-y-2 text-sm text-gray-700">
              {pricing?.subtotal ? (
                <div className="flex justify-between"><span>Subtotal</span><span className="font-medium">{formatCurrency(pricing.subtotal)}</span></div>
              ) : null}
              {pricing && pricing.discount > 0 && (
                <div className="flex justify-between text-green-600"><span>Discount</span><span>-{formatCurrency(pricing.discount)}</span></div>
              )}
              {pricing && pricing.promoDiscount > 0 && (
                <div className="flex justify-between text-green-600"><span>Promo Discount</span><span>-{formatCurrency(pricing.promoDiscount)}</span></div>
              )}
              {pricing && pricing.cgst > 0 && (
                <div className="flex justify-between"><span>Incl. CGST</span><span>{formatCurrency(pricing.cgst)}</span></div>
              )}
              {pricing && pricing.sgst > 0 && (
                <div className="flex justify-between"><span>Incl. SGST</span><span>{formatCurrency(pricing.sgst)}</span></div>
              )}
              <div className="flex justify-between">
                <span className="flex items-center gap-1">Delivery Charges <Info size={14} className="text-gray-400" /></span>
                <span>{formatCurrency(pricing?.shipping)}</span>
              </div>
              <div className="w-full border-t border-gray-200 my-2" />
              <div className="flex justify-between items-center text-base font-semibold">
                <span>Total Paid</span>
                <span className="flex flex-col items-end">
                  <span className="text-lg font-bold">{formatCurrency(pricing?.finalAmount)}</span>
                  <span className="text-xs text-muted-foreground">Inclusive of all taxes</span>
                </span>
              </div>
              <Button
                onClick={handleCOD}
                disabled={isLoading}
                variant="outline"
                className="flex items-center justify-center gap-2 w-full mt-3 border-gray-300 text-black font-medium bg-muted hover:bg-muted/90 disabled:opacity-50"
              >
                <WalletMinimal size={18} /> {isLoading ? "Confirming..." : "Cash On Delivery"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  )
}
