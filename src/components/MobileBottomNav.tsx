"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, ShoppingCart, User } from "lucide-react";
import { useAppSelector } from "@/store/hooks";
import { cn } from "@/lib/utils";

const MobileBottomNav = () => {
  const pathname = usePathname();
  const cartItems = useAppSelector((state) => state.cartlist.data) as any[];
  const cartCount = cartItems?.length || 0;

  const navItems = [
    {
      label: "Home",
      icon: Home,
      href: "/",
    },
    {
      label: "Products",
      icon: LayoutGrid,
      href: "/products",
    },
    {
      label: "Cart",
      icon: ShoppingCart,
      href: "/carts",
      badge: cartCount,
    },
    {
      label: "Profile",
      icon: User,
      href: "/profile",
    },
  ];

  // Hide bottom nav on specific pages if needed (e.g., during checkout)
  const hideOnPaths = ["/carts/address", "/carts/payment"];
  if (hideOnPaths.includes(pathname)) return null;

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] bg-white border-t border-gray-100 pb-safe-area-inset-bottom">
      <nav className="flex items-center justify-around h-16">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center flex-1 h-full gap-1 transition-colors",
                isActive ? "text-primary" : "text-gray-400"
              )}
            >
              <div className="relative">
                <Icon className={cn("w-6 h-6", isActive && "fill-current/10")} />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-primary text-white text-[10px] font-bold h-4 w-4 flex items-center justify-center rounded-full border-2 border-white">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium tracking-wide">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default MobileBottomNav;
