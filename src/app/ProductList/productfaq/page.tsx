"use client";

import React, { useEffect, useState } from "react";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import axiosInstance from "@/config/service/axios";

interface FaqItem {
    q: string;
    a: string;
}

export default function ProductFAQPage() {
    const [faqs, setFaqs] = useState<FaqItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchData = async () => {
        try {
            setIsLoading(true);
            setError(null);
            const response = await axiosInstance.get(`/v1/faq/get-all`);

            if (response?.data?.success && Array.isArray(response?.data?.data)) {
                type ApiFaq = { type?: string; title?: string; description?: string };
                const data = response.data.data as ApiFaq[];
                const productFaqs: FaqItem[] = data
                    .filter((item) => (item?.type ?? "").toLowerCase() === "product")
                    .map((item) => ({ q: item?.title ?? "", a: item?.description ?? "" }));

                setFaqs(productFaqs);
            } else {
                setFaqs([]);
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
        <section className="bg-white p-4 rounded-none md:rounded-xl shadow-sm mt-4 -mx-4 md:mx-0">

            <h1 className="text-2xl md:text-3xl font-semibold mb-2">FAQs</h1>
            <p className="text-sm md:text-base text-gray-600 mb-6">
                Answers to the most common questions about our products.
            </p>

            {error && (
                <div className="mb-6 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {!isLoading && !error && faqs.length === 0 && (
                <div className="text-sm text-gray-600">No FAQs available for products right now.</div>
            )}

            {!isLoading && !error && faqs.length > 0 && (
                <Accordion type="single" collapsible className="w-full">
                    {faqs.map((item, index) => (
                        <AccordionItem key={index} value={`item-${index}`}>
                            <AccordionTrigger className="text-left text-base cursor-pointer font-semibold text-serif text-gray-800 hover:text-primary transition-colors">
                                <h3 className="text-lg font-semibold">{item.q}</h3>
                            </AccordionTrigger>
                            <AccordionContent>
                                <div className="prose prose-sm max-w-none text-sm text-gray-600 text-serif leading-relaxed pt-2">{item.a}</div>
                            </AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
            )}
        </section>
    );
}


