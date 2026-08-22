"use client";

import { useEffect, useState } from "react";
import {
  Truck,
  CreditCard,
  RefreshCcw,
  User,
  Wrench,
  ShoppingCart,
  Menu,
  ChevronRight,
  ChevronUp,
} from "lucide-react";

import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import axiosInstance from "@/config/service/axios";
import PageSkeleton from "@/components/skeletons/PageSkeleton";

import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const HelpCenter = () => {
  const [activeTab, setActiveTab] = useState("product");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [tabs, setTabs] = useState<any[]>([
    {
      id: "product",
      title: "Product Support",
      desc: "Get answers to common questions about our products.",
      icon: <ShoppingCart className="w-5 h-5 text-orange-500" />,
      faqs: [],
      type: "product",
    },
    {
      id: "delivery",
      title: "Order Tracking & Delivery",
      desc: "Track your orders in real time and get updates on delivery status.",
      icon: <Truck className="w-5 h-5 text-orange-500" />,
      faqs: [],
      type: "order",
    },
    {
      id: "payments",
      title: "Payments & Invoices",
      desc: "Learn about payment methods, download invoices, and manage billing.",
      icon: <CreditCard className="w-5 h-5 text-orange-500" />,
      faqs: [],
      type: "payment",
    },
    {
      id: "returns",
      title: "Returns & Exchanges",
      desc: "Easy steps to request a return or exchange.",
      icon: <RefreshCcw className="w-5 h-5 text-orange-500" />,
      faqs: [],
      type: "return",
    },
    {
      id: "account",
      title: "Account Management",
      desc: "Update your profile, manage saved addresses, and more.",
      icon: <User className="w-5 h-5 text-orange-500" />,
      faqs: [],
      type: "account",
    },
    {
      id: "install",
      title: "Installation Support",
      desc: "Get guidance on installation or connection support.",
      icon: <Wrench className="w-5 h-5 text-orange-500" />,
      faqs: [],
      type: "support",
    },
  ]);

  const [isLoading, setIsLoading] = useState(false);

  // Fetch FAQs from backend
  const fetchData = async () => {
    try {
      setIsLoading(true);
      const response = await axiosInstance.get(`/v1/faq/get-all`);

      if (response.data.success && Array.isArray(response.data.data)) {
        const faqs = response.data.data;

        const grouped = faqs.reduce((acc: any, item: any) => {
          const type = item.type || "delivery";
          if (!acc[type]) acc[type] = [];
          acc[type].push({
            q: item.title,
            a: item.description,
          });
          return acc;
        }, {});

        const updatedTabs = tabs.map((tab) => ({
          ...tab,
          faqs: grouped[tab.type] || [],
        }));

        setTabs(updatedTabs);
      }
    } catch (err) {
      console.log(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <>
      {isLoading && <PageSkeleton />}
      {!isLoading && (
        <section className="w-full py-6 md:py-4 px-4 md:px-8 lg:px-20 bg-muted/30">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-4">
              <h2 className="text-3xl md:text-5xl font-serif font-bold text-gray-900 mb-4">
                Need Help?
              </h2>
              <p className="text-muted-foreground text-sm md:text-lg max-w-2xl mx-auto">
                Find answers to your questions or get in touch with our support team.
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-4 sm:p-0">
                {/* ---------------- MOBILE DRAWER ---------------- */}
                <div className="lg:hidden mb-8">
                  <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
                    <SheetTrigger className="flex items-center justify-between w-full p-4 bg-gray-50 rounded-xl border border-gray-200 hover:bg-gray-100 transition-all font-medium text-gray-700">
                      <div className="flex items-center gap-3">
                        <div className="bg-white p-2 rounded-lg shadow-sm border border-gray-100">
                          {tabs.find((t) => t.id === activeTab)?.icon}
                        </div>
                        {tabs.find((t) => t.id === activeTab)?.title}
                      </div>
                      <Menu className="w-5 h-5 text-gray-400" />
                    </SheetTrigger>

                    <SheetContent side="left" className="w-[300px] sm:w-[400px] p-0 border-none">
                      <SheetHeader className="p-6 border-b text-left">
                        <SheetTitle className="text-2xl font-bold font-serif">Help Center</SheetTitle>
                      </SheetHeader>

                      <div className="mt-2 h-[calc(100vh-100px)] overflow-y-auto p-4 space-y-2">
                        {tabs.map((tab) => (
                          <div
                            key={tab.id}
                            onClick={() => {
                              setActiveTab(tab.id);
                              setDrawerOpen(false); // close drawer
                            }}
                            className={`p-4 flex items-center space-x-4 cursor-pointer rounded-xl transition-all
                            ${activeTab === tab.id
                                ? "bg-primary/5 border border-primary/10"
                                : "hover:bg-gray-50 border border-transparent"
                              }`}
                          >
                            <div className="bg-primary/10 p-2.5 rounded-xl text-primary">
                              {tab.icon}
                            </div>
                            <div className="flex-1">
                              <h3 className={`font-bold text-sm ${activeTab === tab.id ? "text-primary" : "text-gray-800"}`}>
                                {tab.title}
                              </h3>
                              <p className="text-xs text-gray-400 line-clamp-1">{tab.desc}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </SheetContent>
                  </Sheet>
                </div>

                {/* ---------------- LAYOUT ---------------- */}
                <div className="flex flex-col lg:flex-row gap-0">
                  {/* LEFT MENU (Desktop Only) */}
                  <div className="w-full lg:w-[400px] border-r border-gray-100 hidden lg:block py-0">
                    {tabs.map((tab) => (
                      <div
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center px-6 py-5 cursor-pointer relative transition-all group
                        ${activeTab === tab.id ? "bg-gray-50" : "bg-white hover:bg-gray-50/50"}`}
                      >
                        {/* Active Indicator */}
                        {activeTab === tab.id && (
                          <div className="absolute right-0 top-0 bottom-0 w-0.5 bg-primary" />
                        )}

                        {/* Icon Box */}
                        <div className={`w-12 h-12 flex-shrink-0 flex items-center justify-center rounded-xl transition-colors
                          ${activeTab === tab.id ? "bg-white shadow-sm border border-gray-100" : "bg-gray-100"}`}>
                          <div className={`${activeTab === tab.id ? "text-primary" : "text-gray-400"}`}>
                            {tab.icon}
                          </div>
                        </div>

                        {/* Text Content */}
                        <div className="flex-1 ml-4 pr-4">
                          <h3 className={`font-bold text-[15px] mb-0.5 transition-colors ${activeTab === tab.id ? "text-gray-900" : "text-gray-600"}`}>
                            {tab.title}
                          </h3>
                          <p className="text-xs text-gray-400 font-medium line-clamp-1 group-hover:line-clamp-none transition-all">
                            {tab.desc}
                          </p>
                        </div>

                        {/* Chevron */}
                        <ChevronRight className={`w-4 h-4 transition-all ${activeTab === tab.id ? "text-primary translate-x-1" : "text-gray-300"}`} />
                      </div>
                    ))}
                  </div>

                  {/* RIGHT CONTENT */}
                  <div className="flex-1 min-w-0">
                    {tabs
                      .filter((t) => t.id === activeTab)
                      .map((tab) => (
                        <div key={tab.id} className="p-0 sm:p-5">
                          <div className="mb-8">
                            <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
                              {tab.title}
                            </h2>
                            <p className="text-gray-400 text-sm mt-1">{tab.desc}</p>
                          </div>

                          <Accordion
                            type="single"
                            collapsible
                            className="w-full"
                          >
                            {tab.faqs.length > 0 ? (
                              tab.faqs.map((faq: any, idx: number) => (
                                <AccordionItem
                                  key={idx}
                                  value={`item-${idx}`}
                                  className="border-b border-gray-100 last:border-0"
                                >
                                  <AccordionTrigger className="text-left text-[15px] sm:text-base font-semibold text-gray-800 hover:text-primary transition-all py-4 no-underline hover:no-underline [&[data-state=open]>svg]:rotate-180">
                                    {faq.q}
                                  </AccordionTrigger>
                                  <AccordionContent className="text-[15px] text-gray-500 leading-relaxed pb-8 pr-4">
                                    {faq.a}
                                  </AccordionContent>
                                </AccordionItem>
                              ))
                            ) : (
                              <div className="text-center py-16 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
                                <p className="text-gray-400 text-sm font-medium">
                                  No questions found in this category.
                                </p>
                              </div>
                            )}
                          </Accordion>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
};

export default HelpCenter;
