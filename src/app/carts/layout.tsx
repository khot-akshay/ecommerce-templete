"use client"

import * as React from "react"
import Stepper from "@/components/ui/stepper"
import { usePathname } from "next/navigation"
import { useSelector } from "react-redux"

const steps = [
  { id: "cart", label: "Cart" },
  { id: "address", label: "Address" },
  { id: "payment", label: "Payment" },
  // { id: "confirmorder", label: "Order Confirmation" },
  { id: "order-placed", label: "Order Placed" },
]

export default function CartsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const current = React.useMemo(() => {
    // Map segment after /carts to step index
    // /carts           -> cart (0)
    // /carts/address   -> address (1)
    // /carts/payment   -> payment (2)
    // /carts/order-confirmation -> (3)
    // /carts/order-placed -> (4)
    const parts = (pathname || "").split("/").filter(Boolean)
    const cartsIndex = parts.indexOf("carts")
    const sub = cartsIndex >= 0 && parts[cartsIndex + 1] ? parts[cartsIndex + 1] : ""
    switch (sub) {
      case "address":
        return 1
      case "payment":
        return 2
      case "confirmorder":
        return 3
      case "order-placed":
        return 4
      default:
        return 0
    }
  }, [pathname])

  const cartItems = useSelector((state: any) => state.cartlist?.data || [])
  const hasCartItems = cartItems.length > 0

  // We should hide the stepper if we're on the main cart page (/carts) and it's empty
  // On other pages like /carts/address, we usually want it shown.
  const isMainCartPage = pathname === "/carts"
  const shouldShowStepper = !isMainCartPage || hasCartItems

  return (
    <div className="bg-[#F3F8FA] min-h-screen">
      {shouldShowStepper && (
        <div className="w-full hidden lg:block">
          <div className="mx-auto w-full max-w-7xl px-4 py-4">
            <Stepper steps={steps} currentStepIndex={current} />
          </div>
        </div>
      )}
      <div className="mx-auto w-full ">
        {children}
      </div>
    </div>
  )
}
