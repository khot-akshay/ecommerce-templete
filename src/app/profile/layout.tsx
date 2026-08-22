"use client";
import Link from "next/link";
import { useMemo, useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { User, LogOut, Box, Heart, MapPin, Users, Menu, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import axiosInstance from "@/config/service/axios";
import { actions as cartAction } from '@/store/userAccount';
import { useDispatch } from 'react-redux';
import { fetchOrderCount } from "@/store/ordercount";
import type { AppDispatch } from "@/store";
export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [openLogout, setOpenLogout] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isProfile = useMemo(() => pathname === "/profile", [pathname]);
  const isOrders = useMemo(() => pathname?.startsWith("/profile/myorder"), [pathname]);
  const isWishlist = useMemo(() => pathname?.startsWith("/profile/mywhishlist"), [pathname]);
  const isAddresses = useMemo(() => pathname?.startsWith("/profile/addresssection"), [pathname]);
  const isInvite = useMemo(() => pathname?.startsWith("/profile/invitefriend"), [pathname]);
  const dispatch = useDispatch<AppDispatch>();

  useEffect(() => {
    dispatch(fetchOrderCount());
  }, [dispatch]);

  // Get current page name for mobile header
  const getCurrentPageName = () => {
    if (isProfile) return "My Profile";
    if (isOrders) return "My Orders";
    if (isWishlist) return "My Wishlist";
    if (isAddresses) return "Saved Addresses";
    if (isInvite) return "Invite a Friend";
    return "My Profile";
  };

 

   const handleConfirmLogout = () => {
    axiosInstance
      .post(`/v1/customer/logout-customer`)
      .then((response) => {
        if (response.data.success) {
          setOpenLogout(false);

          // IMPORTANT: Save CURRENT cart before logout so items added after login are preserved
          // Get current cart from localStorage (this includes items added after login)
          const currentMollaCart = localStorage.getItem('molla-cart');
          const persistRootRaw = localStorage.getItem("persist:root");
          let currentCartlist = null;
          
          if (persistRootRaw) {
            try {
              const persistRoot = JSON.parse(persistRootRaw);
              currentCartlist = persistRoot.cartlist; // This contains the current cart data
            } catch (error) {
              console.error("Error parsing persist:root:", error);
            }
          }

          // Save current cart as guest backup (this preserves items added after login)
          if (currentMollaCart) {
            localStorage.setItem('guest_cart_backup', currentMollaCart);
          }
          if (currentCartlist) {
            localStorage.setItem('guest_cartlist_backup', currentCartlist);
          }

          // Preserve existing guest spaces
          const guestSpacesSnapshot = localStorage.getItem("guest_spaces") || localStorage.getItem("guest_spaces_backup");

          // Remove authentication tokens
          localStorage.removeItem("accessToken");

          if (persistRootRaw) {
            try {
              const persistRoot = JSON.parse(persistRootRaw);

              // Reset userAccount slice while keeping other persisted data (cart, wishlist, etc.)
              persistRoot.userAccount = JSON.stringify({
                isLogin: false,
                accessToken: null,
              });

              // Restore current cartlist (which we just saved as backup)
              // This ensures items added after login are preserved
              if (currentCartlist) {
                persistRoot.cartlist = currentCartlist;
              } else {
                // Fallback: use old backup if current cartlist is not available
                const oldGuestCartlistBackup = localStorage.getItem('guest_cartlist_backup');
                if (oldGuestCartlistBackup) {
                  persistRoot.cartlist = oldGuestCartlistBackup;
                } else {
                  // Default to empty cart only if no backup exists
                  persistRoot.cartlist = JSON.stringify({ data: [] });
                }
              }

              localStorage.setItem("persist:root", JSON.stringify(persistRoot));
            } catch (error) {
              console.error("Error resetting persisted user data on logout:", error);
              localStorage.removeItem("persist:root");
            }
          }

          // Restore molla-cart (cart reducer's own persisted key)
          // Use current cart if available, otherwise fallback to old backup
          if (currentMollaCart) {
            localStorage.setItem('molla-cart', currentMollaCart);
          } else {
            const oldGuestCartBackup = localStorage.getItem('guest_cart_backup');
            if (oldGuestCartBackup) {
              localStorage.setItem('molla-cart', oldGuestCartBackup);
            } else {
              localStorage.removeItem('molla-cart');
            }
          }

          // Restore guest spaces snapshot (if any)
          if (guestSpacesSnapshot) {
            localStorage.setItem("guest_spaces", guestSpacesSnapshot);
          }

          dispatch(cartAction.setAccessToken(null));
          dispatch(cartAction.setLoginStatus(false));

          router.push("/");
        }
      })
      .catch((error) => {
        console.error(error);
      });
  };

  // Sidebar component (reusable for desktop and mobile)
  const SidebarContent = ({ withAllTilesLink = false }: { withAllTilesLink?: boolean }) => (
    <ul className="space-y-4">
      {withAllTilesLink && (
        <li>
          <Link
            href="/"
            className="flex items-center gap-3 p-2 rounded-md"
            onClick={() => setMobileMenuOpen(false)}
          >
            <Home size={18} /> All Tiles
          </Link>
        </li>
      )}
      <li>
        <Link 
          href="/profile" 
          className={`flex items-center gap-3 p-2 rounded-md ${isProfile ? "bg-gray-100 font-semibold" : ""}`}
          onClick={() => setMobileMenuOpen(false)}
        >
          <User size={18} /> My Profile
        </Link>
      </li>
      <li>
        <Link 
          href="/profile/myorder" 
          className={`flex items-center gap-3 p-2 rounded-md ${isOrders ? "bg-gray-100 font-semibold" : ""}`}
          onClick={() => setMobileMenuOpen(false)}
        >
          <Box size={18} /> My Orders
        </Link>
      </li>
      <li >
        <Link 
          href="/profile/mywhishlist" 
          className={`flex items-center gap-3 p-2 rounded-md ${isWishlist ? "bg-gray-100 font-semibold" : ""}`}
          onClick={() => setMobileMenuOpen(false)}
        >
          <Heart size={18} /> My Wishlist
        </Link>
      </li>
      <li >
        <Link 
          href="/profile/addresssection" 
          className={`flex items-center gap-3 p-2 rounded-md ${isAddresses ? "bg-gray-100 font-semibold" : ""}`}
          onClick={() => setMobileMenuOpen(false)}
        >
          <MapPin size={18}/> Saved Addresses
        </Link>
      </li>
      <li >
        <Link 
          href="/profile/invitefriend" 
          className={`flex items-center gap-3 p-2 rounded-md ${isInvite ? "bg-gray-100 font-semibold" : ""}`}
          onClick={() => setMobileMenuOpen(false)}
        >
          <Users size={18} /> Invite a Friend
        </Link>
      </li>
      <li className="border-t border-border my-2"></li>
      <li onClick={() => { setMobileMenuOpen(false); setOpenLogout(true); }} className="flex items-center gap-3 p-2 text-red-500 cursor-pointer">
        <LogOut size={18} /> Logout
      </li>
    </ul>
  );

  return (
    <>
    <section className="md:px-5 lg:px-20 lg:py-5 bg-muted relative w-full">
      {/* Mobile Header with Menu Icon and Page Name */}
      <div className="lg:hidden sticky top-0 z-50 bg-white border-b border-gray-100 p-4 flex items-center gap-3">
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger asChild>
            <button className="p-2 hover:bg-gray-100 rounded-md transition">
              <Menu size={24} className="text-gray-700" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[280px] sm:w-[320px] p-0">
            <SheetHeader className="p-6 border-b">
              <SheetTitle>Profile Menu</SheetTitle>
            </SheetHeader>
            <div className="p-6">
              <SidebarContent withAllTilesLink />
            </div>
          </SheetContent>
        </Sheet>
        <span className="text-lg font-semibold text-gray-800">{getCurrentPageName()}</span>
        </div>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 ">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block bg-white shadow-sm border border-gray-100 min-h-[481px] h-fit p-6 rounded-lg lg:col-span-1">
          <SidebarContent />
        </aside>

        {/* Main content slot */}
        <main className="lg:col-span-3">{children}</main>
      </div>
    </section>
    <Dialog open={openLogout} onOpenChange={setOpenLogout}>
      <DialogContent className="m-0  p-6 rounded-xl border-none bg-white max-w-md w-full">
        <DialogHeader className="border-b pb-4">
          <DialogTitle>Logging Out</DialogTitle>
        </DialogHeader>
        <p className="text-sm font-semibold  text-mono mt-2">
          Are you sure you want to logout? You will need to sign in again to access your account and saved information.
        </p>
        <DialogFooter className="flex flex-col sm:flex-row gap-3 mt-6">
          <DialogClose asChild>
            <Button type="button"  className="uppercase bg-white text-black border border-border hover:bg-muted hover:text-black  w-full cursor-pointer sm:w-1/2">Cancel</Button>
          </DialogClose>
          <Button onClick={handleConfirmLogout} className="uppercase w-full cursor-pointer sm:w-1/2 bg-primary hover:bg-primary/90 text-white font-medium">Logout</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
}


