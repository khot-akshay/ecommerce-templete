"use client";

import React, { useEffect, useState } from "react";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";
import axiosInstance from "@/config/service/axios";

interface FaqItem {
    q: string;
    a: string;
    type: string;
}

export default function ProductFAQPage() {
    const [groupedFaqs, setGroupedFaqs] = useState<Record<string, FaqItem[]>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchData = async () => {
        try {
            setIsLoading(true);
            setError(null);
            const response = await axiosInstance.get(`/v1/faq/get-all`);
            if (response?.data?.success && Array.isArray(response?.data?.data)) {
                const apiData = response.data.data;
                const grouped: Record<string, FaqItem[]> = {};

                apiData.forEach((item: any) => {
                    const q = item?.title ?? item?.question ?? "";
                    const a = item?.description ?? item?.answer ?? "";
                    const rawType = item?.type || "General";
                    const type = rawType.charAt(0).toUpperCase() + rawType.slice(1).toLowerCase();

                    if (q && a) {
                        if (!grouped[type]) grouped[type] = [];
                        grouped[type].push({ q, a, type });
                    }
                });

                setGroupedFaqs(grouped);
            } else {
                setGroupedFaqs({});
            }
        } catch (error) {
            console.error(error);
            setError("Failed to load FAQs. Please try again later.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    return (
        <section className="w-full bg-primaryForeground px-4 sm:px-6 lg:px-20 py-10">
            <h1 className="text-2xl md:text-3xl font-bold mb-2 font-serif">Frequently Asked Questions</h1>
            <p className="text-sm md:text-base text-gray-600 mb-10 font-serif">
                Find answers to common questions about our products and services.
            </p>

            {error && (
                <div className="mb-6 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {isLoading && (
                <div className="space-y-8">
                    {[1, 2].map((section) => (
                        <div key={section} className="space-y-4">
                            <Skeleton className="h-8 w-40 rounded-sm mb-4" />
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="border-b border-gray-100 py-4">
                                    <Skeleton className="h-6 w-full rounded-sm" />
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            )}

            {Object.keys(groupedFaqs).length > 0 && (
                <Accordion type="multiple" defaultValue={Object.keys(groupedFaqs)} className="space-y-12">
                    {Object.entries(groupedFaqs).map(([type, items]) => (
                        <AccordionItem key={type} value={type} className="border-none">
                            <AccordionTrigger className="hover:no-underline py-2 [&[data-state=open]>svg]:rotate-180">
                                <h2 className="text-xl md:text-2xl font-bold text-primary border-b-2 border-primary/10 pb-2 w-full text-left font-serif">
                                    {type}
                                </h2>
                            </AccordionTrigger>
                            <AccordionContent className="pt-6">
                                <Accordion type="single" collapsible className="w-full">
                                    {items.map((item, index) => (
                                        <AccordionItem key={index} value={`${type}-item-${index}`} className="border-b border-gray-100 last:border-0">
                                            <AccordionTrigger className="text-left text-base cursor-pointer font-semibold text-gray-800 hover:text-primary transition-colors py-5 no-underline hover:no-underline">
                                                <span className="text-base md:text-lg">{item.q}</span>
                                            </AccordionTrigger>
                                            <AccordionContent>
                                                <div className="prose prose-sm max-w-none text-sm md:text-base text-gray-600 leading-relaxed pt-2 pb-6">
                                                    {item.a}
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>
                                    ))}
                                </Accordion>
                            </AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
            )}

            {!isLoading && !error && Object.keys(groupedFaqs).length === 0 && (
                <div className="text-center py-20 bg-white rounded-xl shadow-sm border border-gray-100 mt-10">
                    <p className="text-gray-500 text-lg">No FAQs found matching your criteria.</p>
                </div>
            )}
        </section>
    );
}



