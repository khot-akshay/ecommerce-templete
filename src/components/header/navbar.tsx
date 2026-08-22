"use client";

import { useState, FC, useEffect, useRef, Suspense } from "react";
import { createPortal } from "react-dom";
import {
  ShoppingCart,
  Heart,
  User,
  Info,
  Search,
  Store,
  Phone,
  Calculator,
  Home,
  HelpCircle,
  ChevronDown,
  X,
  Menu,
  ChevronUp,
  ArrowLeft,
  CircleUserRound,
  ChevronLeft,
  ChevronRight,
  LogOut,
} from "lucide-react";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "../ui/navigation-menu";
import NavigationMenuDemo from "./navigation-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@radix-ui/react-dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetHeader,
  SheetTitle,
} from "../ui/sheet";
import { Skeleton } from "../ui/skeleton";
import LoginDialog from "@/app/Auth/login";

import axiosInstance from "@/config/service/axios";
import { actions as categoryaction } from '@/store/categories'
import { actions as userActions } from '@/store/userAccount'
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import Loader from "../Loader";
import { Button } from "../ui/button";
import RegisterDialog from "../auth/Register";
import React from "react";
import { fetchWishlistCount } from "@/store/wishlistcount";


// Component that uses useSearchParams - needs to be wrapped in Suspense
const NavbarWithSearchParams: FC = () => {

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginUserType, setLoginUserType] = useState<"customer" | "architect">("customer");
  const [mounted, setMounted] = useState(false);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const ignoreNextOutsideClick = useRef(false);
  const isLoggedIn = useAppSelector((state) => state.userAccount.isLogin);
  const dispatch = useAppDispatch() as any;
  const categories = useAppSelector(state => state.categories);
  const { push } = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const isProfileRoute = pathname?.startsWith("/profile");
  const isOrderDetailsPage = pathname?.startsWith("/orderDetails");
  const categoryIdFromUrl = Number(searchParams.get("id")); // 👈 get current category ID from URL
  const [openRegister, setOpenRegister] = React.useState(false)
  const [authDropdownOpen, setAuthDropdownOpen] = useState(false);
  const [mobileAuthDropdownOpen, setMobileAuthDropdownOpen] = useState(false);

  const [active, setActive] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // ✅ Scroll tracking for sticky behavior
  const [lastScrollY, setLastScrollY] = useState(0);
  const [headerOffset, setHeaderOffset] = useState(0);
  const topPartsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const topPartsHeight = topPartsRef.current?.offsetHeight || 0;

      // Only apply sticky behavior on desktop where category bar exists
      const isDesktop = window.innerWidth >= 768;

      if (!isDesktop) {
        setHeaderOffset(0);
        return;
      }

      if (currentScrollY > lastScrollY && currentScrollY > 150) {
        // Scrolling Down - hide top parts, show only category bar
        setHeaderOffset(-topPartsHeight);
      } else {
        // Scrolling Up or at the top - show everything
        setHeaderOffset(0);
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  // ✅ Scroll Function
  const scroll = (direction: "left" | "right") => {
    const container = scrollRef.current;
    if (!container) return;
    const scrollAmount = 200;
    container.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  // ✅ Check scroll position dynamically
  const checkScroll = () => {
    const container = scrollRef.current;
    if (!container) return;
    const { scrollLeft, scrollWidth, clientWidth } = container;
    setCanScrollLeft(scrollLeft > 0);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 5);
  };

  useEffect(() => {
    checkScroll();
    const handleResize = () => {
      checkScroll();
      setIsMobile(window.innerWidth < 1024); // Sync with 'lg' breakpoint used in layout
    };
    const container = scrollRef.current;
    if (!container) return;

    container.addEventListener("scroll", checkScroll);
    window.addEventListener("resize", handleResize);
    handleResize();

    return () => {
      if (container) container.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", handleResize);
    };
  }, []);



  // ✅ Whenever URL changes, update active category
  // If the category is a child, highlight its parent in the navbar
  useEffect(() => {
    if (categoryIdFromUrl) {
      // Check if this category is a child of any parent
      const parentCategory = categories.categories.find((cat) =>
        cat.children && Array.isArray(cat.children) && cat.children.some((child) => child.id === categoryIdFromUrl)
      );

      if (parentCategory) {
        // If it's a child category, highlight the parent in navbar
        setActive(parentCategory.id);
      } else {
        // If it's a parent category, highlight it directly
        setActive(categoryIdFromUrl);
      }
    } else {
      setActive(null);
    }
  }, [categoryIdFromUrl, categories.categories]);

  const handleLogout = () => {
    axiosInstance
      .post(`/v1/customer/logout-customer`)
      .then((response) => {
        if (response.data.success) {
          setMobileMenuOpen(false);

          // Get current state from localStorage for backup
          const currentMollaCart = localStorage.getItem('molla-cart');
          const persistRootRaw = localStorage.getItem("persist:root");
          let currentCartlist = null;
          
          if (persistRootRaw) {
            try {
              const persistRoot = JSON.parse(persistRootRaw);
              currentCartlist = persistRoot.cartlist;
            } catch (error) {
              console.error("Error parsing persist:root:", error);
            }
          }

          // Save backup
          if (currentMollaCart) localStorage.setItem('guest_cart_backup', currentMollaCart);
          if (currentCartlist) localStorage.setItem('guest_cartlist_backup', currentCartlist);

          const guestSpacesSnapshot = localStorage.getItem("guest_spaces") || localStorage.getItem("guest_spaces_backup");

          localStorage.removeItem("accessToken");

          if (persistRootRaw) {
            try {
              const persistRoot = JSON.parse(persistRootRaw);
              persistRoot.userAccount = JSON.stringify({ isLogin: false, accessToken: null });
              if (currentCartlist) persistRoot.cartlist = currentCartlist;
              localStorage.setItem("persist:root", JSON.stringify(persistRoot));
            } catch (error) {
              localStorage.removeItem("persist:root");
            }
          }

          if (currentMollaCart) {
            localStorage.setItem('molla-cart', currentMollaCart);
          } else {
            const oldBackup = localStorage.getItem('guest_cart_backup');
            if (oldBackup) localStorage.setItem('molla-cart', oldBackup);
          }

          if (guestSpacesSnapshot) localStorage.setItem("guest_spaces", guestSpacesSnapshot);

          dispatch(userActions.setAccessToken(null));
          dispatch(userActions.setLoginStatus(false));

          push("/");
        }
      })
      .catch(console.error);
  };

  const handleCloseMenu = () => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (isProfileRoute) {
      setMobileMenuOpen(false);
    }
  }, [isProfileRoute]);

  const toggleItem = (idx: number) => {
    if (openIndex === idx) {
      setOpenIndex(null); // close if already open
    } else {
      setOpenIndex(idx); // open the clicked item
    }
  };

  // ✅ Search: fetch suggestions (debounced)
  useEffect(() => {
    if (!search || search.trim().length < 2) {
      setSearchResults([]);
      setShowSearchDropdown(false);
      return;
    }
    const handle = setTimeout(async () => {
      try {
        const response = await axiosInstance.get(`/v1/product/get-all`, {
          params: { search: search.trim() },
        });
        const items = response?.data?.data?.data || [];
        setSearchResults(items);
        setShowSearchDropdown(true);
      } catch (err) {
        setSearchResults([]);
        setShowSearchDropdown(false);
      }
    }, 300);
    return () => clearTimeout(handle);
  }, [search]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (!desktopSearchRef.current) return;
      if (desktopSearchRef.current.contains(event.target as Node)) return;
      if (ignoreNextOutsideClick.current) {
        ignoreNextOutsideClick.current = false;
        return;
      }
      setShowSearchDropdown(false);
      setSearch("");
      setSearchResults([]);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);

  const handleSearchGo = () => {
    const q = search.trim();
    if (!q) return;
    ignoreNextOutsideClick.current = true;
    setShowSearchDropdown(false);
    setMobileSearchOpen(false);
    push(`/ProductList?search=${encodeURIComponent(q)}`);
  };

  const handlePickSuggestion = (item: any) => {
    ignoreNextOutsideClick.current = true;
    setShowSearchDropdown(false);
    setMobileSearchOpen(false);
    if (item?.id) {
      setSearch(item?.name || item?.slug || "");
      push(`/ProductList/product?id=${encodeURIComponent(item.id)}`);
      return;
    }
    const name = item?.name || item?.slug || "";
    setSearch(name);
    push(`/ProductList?search=${encodeURIComponent(name)}`);
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mobileSearchOpen) {
      const timer = setTimeout(() => {
        mobileSearchInputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [mobileSearchOpen]);

  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    if (!mobileSearchOpen) {
      document.body.style.overflow = "";
      return undefined;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileSearchOpen]);

  // Fetch wishlist count when user is logged in or on mount
  useEffect(() => {
    if (mounted && isLoggedIn) {
      dispatch(fetchWishlistCount());
    }
  }, [mounted, isLoggedIn, dispatch]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const handleAuthOpen = (event: Event) => {
      const detail = (event as CustomEvent<{ userType?: "customer" | "architect" }>).detail;
      setLoginUserType(detail?.userType ?? "customer");
      setLoginOpen(true);
      setMobileMenuOpen(false);
    };

    window.addEventListener("auth:open-login", handleAuthOpen as EventListener);
    return () => {
      window.removeEventListener("auth:open-login", handleAuthOpen as EventListener);
    };
  }, []);

  type CategoryItem = {
    id: number
    name: string
    display_order?: number
    children?: Array<{ id: number; name: string }>
    [key: string]: any
  }

  const fetchdata = async () => {
    try {
      const response = await axiosInstance.get(`/v1/category/get-all?is_active=true`);
      let categories: CategoryItem[] = response.data.data.items || [];

      // Sort categories by display_order (ascending)
      categories = categories.sort(
        (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
      );

      dispatch(categoryaction.fetchCategories(categories));
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }

  };

  const cartItems = useAppSelector((state) => state.cartlist.data) as Array<Record<string, unknown>> | undefined;
  const count = cartItems?.length ?? 0;

  const wishlistCount = useAppSelector((state) => state.wishlistcount?.count) as number || 0;


  useEffect(() => {
    fetchdata()
  }, [])

  const handleProductList = (id: number) => {
    if (id) {
      push(`/ProductList?id=${id}`, { scroll: false });
      setActive(id);
    } else {
      push('/', { scroll: false });
      setActive(null);
    }
  };

  const handleProtectedNavigation = (event: React.MouseEvent<HTMLAnchorElement>, redirectPath: string) => {
    if (!mounted || !isLoggedIn) {
      event.preventDefault();
      setLoginUserType("customer");
      setLoginOpen(true);
      return;
    }
    event.preventDefault();
    push(redirectPath);
  };
  type FlashNewsItem = {
    is_active?: boolean
    message?: string
    code?: string
  }
  const [flashNews, setFlashNews] = useState<FlashNewsItem[]>([]);

  const fetchFlashNewsData = async () => {
    try {
      const response = await axiosInstance.get(`/v1/flash-news/get-all`);
      setFlashNews(response.data.data || []);
    } catch (error) {
      console.error("Failed to fetch flash news:", error);
    }
  };

  useEffect(() => {
    fetchFlashNewsData();
  }, []);

  const activeNews = flashNews.find(item => item?.is_active);

  const isCartPage = pathname?.startsWith("/carts");
  const isProductPage = pathname?.startsWith("/ProductList/product");
  const isViewAllBlogsPage = pathname?.startsWith("/blog/viewAllBlogs");
  const isBlogDetailPage = pathname?.startsWith("/blog/blogDetails");
  const isSupportStaticPage = pathname?.startsWith("/faqs") ||
    pathname?.startsWith("/needhelp") ||
    pathname?.startsWith("/returns-refunds") ||
    pathname?.startsWith("/aboutstore/contactus");



  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full bg-white/95 backdrop-blur transition-transform duration-300 ease-in-out shadow",
        (isCartPage || isProductPage || isProfileRoute || isOrderDetailsPage || isViewAllBlogsPage || isBlogDetailPage) && "lg:block hidden"
      )}
      style={!isMobile ? { transform: `translateY(${headerOffset}px)` } : {}}
    >
      {mounted && mobileSearchOpen && createPortal(
        <div className="fixed inset-0 z-[9999] bg-white lg:hidden">
          <div className="flex h-full flex-col bg-white">
            <div className="flex items-center gap-3 px-4 py-4 border-b border-border">
              <button
                aria-label="Close search"
                onClick={() => setMobileSearchOpen(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft size={22} />
              </button>
              <span className="text-base font-medium text-foreground">Search</span>
            </div>

            <div className="px-4 py-4">
              <div className="relative">
                <input
                  ref={mobileSearchInputRef}
                  type="text"
                  placeholder="Search Tiles, Sanitary & More..."
                  className="w-full border border-border rounded-2xl pl-4 pr-12 py-3 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 bg-white shadow-inner"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSearchGo();
                    }
                  }}
                />
                <button
                  type="button"
                  aria-label="Search products"
                  className="absolute inset-y-0 right-4 flex items-center text-primary"
                  onClick={handleSearchGo}
                >
                  <Search className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 pb-6">
              <div className="rounded-2xl border border-border min-h-[200px]">
                {search.trim().length >= 2 ? (
                  searchResults.length === 0 ? (
                    <div className="px-4 py-3 text-sm text-muted-foreground">No results</div>
                  ) : (
                    searchResults.slice(0, 20).map((item: any, idx: number) => (
                      <div
                        key={idx}
                        className="px-4 py-3 text-sm hover:bg-muted cursor-pointer"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handlePickSuggestion(item)}
                      >
                        {item?.name || item?.slug || `#${item?.id}` || "Untitled"}
                      </div>
                    ))
                  )
                ) : (
                  <div className="px-4 py-3 text-sm text-muted-foreground">Start typing to search</div>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Top Parts Container (Hides on scroll down) */}
      <div ref={topPartsRef}>
        {/* Top promo bar */}
        {activeNews && (
          <div className="lg:block hidden bg-foreground text-white text-center text-xs py-1 md:px-5 lg:px-20">
            <span>
              {activeNews.message || "Flat 20% OFF on designer wall & floor tiles! Use Code"}{" "}
              <strong className="text-primary">
                {activeNews.code || "BLTMTR0123"}
              </strong>
            </span>
          </div>
        )}
        <div className="bg-muted lg:block hidden flex items-center justify-between px-6 py-1.5 border-b border-border md:px-5 lg:px-20">
          <div className="flex items-center gap-2 md:px-5 lg:px-20"></div>

          {/* Right actions */}
          <div className="flex items-center justify-end gap-2 text-sm text-foreground">
            <a
              href="tel:+91 9634444552"
              className="flex items-center gap-1 text-xs hover:text-primary"
            >
              <Phone className="w-4 h-4 p-0.5 text-primary" />
              +91 9740992204
            </a>
            <span className="h-4 border-l border-current"></span>
            <a href="/calculator" className="flex items-center gap-1 text-xs ">
              <Calculator className="w-4 h-4 p-0.5 text-primary" />
              Calculator
            </a>
            <span className="h-4 border-l border-current"></span>
            <a
              href="/franchise"
              className="flex items-center gap-1 text-xs hover:text-primary"
            >
              <Home className="w-4 h-4 p-0.5 text-primary" />
              Franchise
            </a>
            <span className="h-4 border-l border-current"></span>
            <a
              href="/needhelp"
              className="flex items-center gap-1 text-xs hover:text-primary"
            >
              <HelpCircle className="w-4 h-4 p-0.5 text-primary" />
              Help
            </a>
          </div>
        </div>

        {/* Main header */}
        <div className="flex items-center justify-between px-2 py-1 border-b border-border md:px-5 lg:px-20 shadow-sm lg:shadow-none bg-white">
          {/* Logo */}
          <div className="flex items-center gap-2">
            {!isProfileRoute && mounted && (
              <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetTrigger asChild>
                  <button
                    aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                    className="xs:block lg:hidden rounded hover:bg-muted mb-1"
                  >
                    {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                  </button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[85%] sm:w-[400px] p-0 border-none shadow-2xl h-full bg-white z-[1000]">
                  <SheetHeader className="sr-only">
                    <SheetTitle>Mobile menu</SheetTitle>
                  </SheetHeader>

                  {/* Sidebar Header */}
                  <div className="flex items-center justify-between px-4 py-5 border-b border-gray-100 sticky top-0 bg-white z-10">
                    <div className="flex items-center gap-4">
                      <button
                        onClick={handleCloseMenu}
                        className="p-1 hover:bg-gray-100 rounded-full transition-colors shrink-0"
                      >
                        <ArrowLeft size={24} className="text-gray-900" />
                      </button>
                      <a href="/" onClick={handleCloseMenu}>
                        <img
                          src="/Logo.png"
                          alt="BuildMart Logo"
                          className="h-10 object-contain"
                        />
                      </a>
                    </div>

                    {/* Right: Mobile Login/Profile */}
                    {mounted ? (
                      !isLoggedIn ? (
                        <div className="flex-shrink-0">
                          <DropdownMenu open={mobileAuthDropdownOpen} onOpenChange={setMobileAuthDropdownOpen}>
                            <DropdownMenuTrigger className="flex items-center gap-2 uppercase px-5 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-[10px] text-xs font-bold transition-all shadow-sm active:scale-95">
                              Login
                              <ChevronDown className="w-3.5 h-3.5" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="mt-2 w-56 bg-white border border-gray-100 shadow-2xl z-[1000] rounded-xl py-2 overflow-hidden animate-in fade-in slide-in-from-top-2">
                              <DropdownMenuLabel
                                onClick={() => {
                                  setLoginUserType("customer");
                                  setLoginOpen(true);
                                  setMobileMenuOpen(false);
                                  setMobileAuthDropdownOpen(false);
                                }}
                                className="flex items-center gap-3 px-4 py-3.5 text-sm font-semibold text-gray-700 cursor-pointer hover:bg-primary/5 hover:text-primary transition-all"
                              >
                                <div className="inline-flex w-8 h-8 items-center justify-center bg-primary/10 text-primary rounded-full">
                                  <User className="w-4 h-4" />
                                </div>
                                Login as Customer
                              </DropdownMenuLabel>
                              <DropdownMenuSeparator className="bg-gray-50 h-px mx-2" />
                              <DropdownMenuLabel
                                onClick={() => {
                                  setLoginUserType("customer");
                                  setOpenRegister(true);
                                  setMobileMenuOpen(false);
                                  setMobileAuthDropdownOpen(false);
                                }}
                                className="flex items-center gap-3 px-4 py-3.5 text-sm font-semibold text-gray-700 cursor-pointer hover:bg-primary/5 hover:text-primary transition-all"
                              >
                                <div className="inline-flex w-8 h-8 items-center justify-center bg-primary/10 text-primary rounded-full">
                                  <User className="w-4 h-4" />
                                </div>
                                Create Account
                              </DropdownMenuLabel>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      ) : (
                        <div className="flex-shrink-0">
                          <a
                            href="/profile"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 bg-gray-50 hover:bg-gray-100 text-gray-900 rounded-full text-xs font-bold transition-all border border-gray-100"
                          >
                            <User size={16} className="text-primary" />
                            <span>My Profile</span>
                          </a>
                        </div>
                      )
                    ) : (
                      <div className="flex-shrink-0 w-24 h-10 bg-gray-50 animate-pulse rounded-[10px]" />
                    )}
                  </div>

                  {/* Sidebar Navigation */}
                  <nav className="flex flex-col py-0 px-0">
                    {[
                      { href: "/", label: "Home", icon: Home },
                      { href: "/aboutstore", label: "About Store", icon: Store },
                      { href: "/aboutstore/contactus", label: "Contact Us", icon: Phone },
                      { href: "/calculator", label: "Calculator", icon: Calculator },
                      { href: "/franchise", label: "Franchise", icon: Store },
                      { href: "/faqs", label: "FAQs", icon: HelpCircle },
                      { href: "/returns-refunds", label: "Returns & Refunds", icon: ArrowLeft },
                      { href: "/needhelp", label: "Need Help?", icon: Info },
                    ].map((item, idx) => (
                      <a
                        key={idx}
                        href={item.href}
                        onClick={handleCloseMenu}
                        className="flex items-center gap-5 px-4 py-2 group hover:bg-primary/5 rounded-2xl transition-all duration-300"
                      >
                        <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-orange-50 group-hover:bg-primary/10 transition-colors">
                          <item.icon className="w-5 h-5 text-primary" />
                        </div>
                        <span className="text-base font-semibold text-gray-700 group-hover:text-primary tracking-tight transition-colors">
                          {item.label}
                        </span>
                      </a>
                    ))}
                    {isLoggedIn && (
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-5 px-4 py-2 group hover:bg-red-50 rounded-2xl transition-all duration-300 w-full text-left"
                      >
                        <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-red-50 group-hover:bg-red-100 transition-colors">
                          <LogOut className="w-5 h-5 text-red-500" />
                        </div>
                        <span className="text-base font-semibold text-gray-700 group-hover:text-red-500 tracking-tight transition-colors">
                          Logout
                        </span>
                      </button>
                    )}
                  </nav>
                </SheetContent>
              </Sheet>
            )}
            <a href="/">
              <img
                src="/Logo.png"
                alt="BuildMart Logo"
                className="h-8 xs:h-10 md:h-12 lg:h-12 object-contain"
              />
            </a>
          </div>

          <div className="flex-1 mx-6 max-w-lg py-2 lg:block hidden">
            <div className="relative w-full " ref={desktopSearchRef}>
              <input
                type="text"
                placeholder="Search Tiles, Sanitary & More..."
                className="w-full border border-border rounded-lg pl-4 pr-10 py-2 text-sm sm:text-base md:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onFocus={() => { if (searchResults.length) setShowSearchDropdown(true); }}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleSearchGo(); } }}
              />
              <button
                type="button"
                aria-label="Search products"
                className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-foreground"
                onClick={handleSearchGo}
              >
                <Search className="w-4 h-4" />
              </button>
              {showSearchDropdown && (
                <div className="absolute z-100 mt-1 w-full bg-white border border-border rounded-md shadow-sm max-h-72 overflow-auto">
                  {searchResults.length === 0 ? (
                    <div className="px-3 py-2 text-sm text-muted-foreground">No results</div>
                  ) : (
                    searchResults.slice(0, 10).map((item: any, idx: number) => (
                      <div
                        key={idx}
                        className="px-3 py-2 text-sm hover:bg-muted cursor-pointer"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handlePickSuggestion(item)}
                      >
                        {item?.name || item?.slug || `#${item?.id}` || "Untitled"}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 md:gap-6 text-sm text-foreground">
            <button
              type="button"
              onClick={() => setMobileSearchOpen(true)}
              className="lg:hidden flex items-center justify-center hover:text-primary"
              aria-label="Open search"
            >
              <Search size={18} />
            </button>
            <a
              href="/aboutstore"
              className="hidden lg:flex flex-col items-center gap-0.5 hover:text-primary"
            >
              <Store size={18} className="" />
              <span className="text-sm lg:block hidden">About Store</span>
            </a>

            {isLoggedIn && (
              <a
                href="/profile/mywhishlist"
                onClick={(event) => handleProtectedNavigation(event, "/profile/mywhishlist")}
                className="relative flex flex-col items-center gap-0.5 hover:text-primary"
              >
                <Heart size={18} className="" />
                <span className="text-sm lg:block hidden">Wishlist</span>
                {mounted && wishlistCount > 0 && (
                  <span className="absolute -top-2 -right-3 bg-primary text-primary-foreground text-xs rounded-full px-1.5">
                    {wishlistCount}
                  </span>
                )}
              </a>
            )}

            <a
              href="/carts"
              className="relative flex flex-col items-center gap-0.5 hover:text-primary"
            >
              <ShoppingCart size={18} className="" />
              <span className="text-sm lg:block hidden">Cart</span>
              {mounted && count > 0 && (
                <span className="absolute -top-2 -right-3 bg-primary text-primary-foreground text-xs rounded-full px-1.5">
                  {count}
                </span>
              )}
            </a>
            {!mounted ? (
              <Skeleton className="h-8 w-24 rounded-lg bg-gray-100 animate-pulse" />
            ) : isLoggedIn ? (
              <a
                href="/profile"
                className="relative flex flex-col items-center gap-0.5 hover:text-primary transition-colors"
              >
                <div className="bg-primary/10 p-1 rounded-full">
                  <User size={18} className="text-primary" />
                </div>
                <span className="text-[10px] font-medium lg:block hidden">Profile</span>
              </a>
            ) : (
              <div className="">
                <DropdownMenu open={authDropdownOpen} onOpenChange={setAuthDropdownOpen}>
                  <DropdownMenuTrigger className="inline-flex cursor-pointer uppercase items-center px-4 py-2 bg-primary text-primary-foreground rounded-lg text-xs font-semibold hover:bg-primary/90 transition shadow-sm">
                    Login
                    <ChevronDown className="w-4 h-4 ml-2" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    sideOffset={12}
                    className="w-64 bg-white border border-border rounded-xl shadow-xl p-4 z-[100] animate-in fade-in slide-in-from-top-1"
                  >
                    <DropdownMenuLabel
                      onClick={() => {
                        setLoginUserType("customer");
                        setLoginOpen(true);
                        setAuthDropdownOpen(false);
                      }}
                      className="flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer hover:bg-muted hover:text-primary rounded-lg transition"
                    >
                      <div className="inline-flex w-7 h-7 items-center justify-center bg-primary/10 text-primary rounded-full">
                        <User className="w-4 h-4" />
                      </div>
                      Login
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator className="my-2 bg-slate-100" />
                    <DropdownMenuLabel
                      onClick={() => {
                        setLoginUserType("customer");
                        setOpenRegister(true);
                        setAuthDropdownOpen(false);
                      }}
                      className="flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer hover:bg-muted hover:text-primary rounded-lg transition"
                    >
                      <div className="inline-flex w-7 h-7 items-center justify-center bg-primary/10 text-primary rounded-full">
                        <Home className="w-4 h-4" />
                      </div>
                      Register
                    </DropdownMenuLabel>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </div>
        </div>
      </div>

      {!isSupportStaticPage && (
        <div className="border-b border-border relative z-50 overflow-hidden">
          <div className="flex items-center md:px-5 lg:px-20 py-1">
            {canScrollLeft && (
              <button
                onClick={() => scroll("left")}
                aria-label="Scroll categories left"
                className="flex-shrink-0 bg-white shadow-md rounded-full p-1 flex items-center justify-center hover:bg-gray-100 z-10 mr-2 border border-border"
              >
                <ChevronLeft className="h-4 w-4 text-gray-600" />
              </button>
            )}

            <div
              ref={scrollRef}
              id="category-scroll"
              className="flex flex-nowrap whitespace-nowrap overflow-x-auto overflow-y-visible scrollbar-hide no-scrollbar flex-1"
            >
              <NavigationMenu viewport={false} className="flex flex-nowrap space-x-3">
                <NavigationMenuList className="flex whitespace-nowrap text-sm font-medium text-foreground hover:text-primary">
                  <NavigationMenuItem className="relative">
                    <NavigationMenuTrigger
                      onClick={() => handleProductList(0)}
                      className="px-2 py-2 cursor-pointer text-sm font-medium text-foreground hover:text-primary bg-transparent"
                    >
                      All Tiles
                    </NavigationMenuTrigger>
                  </NavigationMenuItem>

                  {mounted && categories?.categories?.map((item, idx) => {
                    const hasChildren = Array.isArray(item.children) && item.children.length > 0;
                    return (
                      <NavigationMenuItem key={idx} className="relative">
                        {hasChildren ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                className={cn(
                                  "flex items-center gap-1 px-2 py-2 cursor-pointer text-sm font-medium bg-transparent whitespace-nowrap rounded-md border",
                                  active === item.id
                                    ? "border-primary shadow-md text-primary"
                                    : "border-transparent hover:border-gray-300 text-foreground hover:text-primary"
                                )}
                              >
                                {item.name}
                                <ChevronDown className="h-3 w-3" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                              align="start"
                              sideOffset={8}
                              className="w-64 bg-white border border-border rounded-lg shadow-lg p-4 z-[100]"
                            >
                              <div className="grid gap-2">
                                {item.children!.map((sub, subIdx) => (
                                  <a
                                    key={subIdx}
                                    href={`/ProductList?id=${sub.id}`}
                                    onClick={() => handleProductList(sub.id)}
                                    className="text-sm text-foreground hover:text-primary transition-colors"
                                  >
                                    {sub.name}
                                  </a>
                                ))}
                              </div>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : (
                          <NavigationMenuTrigger
                            showChevron={false}
                            onClick={() => handleProductList(item.id)}
                            className={cn(
                              "px-2 py-2 cursor-pointer text-sm font-medium hover:text-primary bg-transparent whitespace-nowrap",
                              active === item.id
                                ? "border-primary shadow-md text-primary"
                                : "border-transparent hover:border-gray-300 text-foreground hover:text-primary"
                            )}
                          >
                            {item.name}
                          </NavigationMenuTrigger>
                        )}
                      </NavigationMenuItem>
                    )
                  })}
                </NavigationMenuList>
              </NavigationMenu>
            </div>

            {canScrollRight && (
              <button
                onClick={() => scroll("right")}
                aria-label="Scroll categories right"
                className="flex-shrink-0 bg-white shadow-md rounded-full p-1 flex items-center justify-center hover:bg-gray-100 z-10 ml-2 border border-border"
              >
                <ChevronRight className="h-4 w-4 text-gray-600" />
              </button>
            )}
          </div>
        </div>
      )}
      <LoginDialog
        open={loginOpen}
        onOpenChange={setLoginOpen}
        userType={loginUserType}
        onSwitchUserType={(newUserType) => {
          setLoginUserType(newUserType);
        }}
      />
      <RegisterDialog
        open={openRegister}
        onOpenChange={setOpenRegister}
        userType={loginUserType}
        onLoginSuccess={() => setOpenRegister(false)}
        onSwitchUserType={(newUserType) => {
          setLoginUserType(newUserType);
        }}
        onSwitchToLogin={() => {
          setOpenRegister(false);
          setLoginUserType("customer");
          setLoginOpen(true);
        }}
      />
    </header>
  );
};

const Navbar: FC = () => {
  return (
    <Suspense fallback={null}>
      <NavbarWithSearchParams />
    </Suspense>
  );
};

export default Navbar;
