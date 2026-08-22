"use client";

import axiosInstance from '@/config/service/axios';
import React, { useEffect, useState } from 'react';
import PageSkeleton from '@/components/skeletons/PageSkeleton';

export default function Page() {
  const [isLoading, setIsLoading] = useState(false);
  const [staticPages, setStaticPages] = useState<any[]>([]);

  const fetchData = () => {
    setIsLoading(true);
    axiosInstance
      .get(`/v1/static-pages/getAll`)
      .then((response: any) => {
        if (response.data.success) {
          setStaticPages(response.data.data);
        }
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, []);

  const privacyPolicyData = staticPages.find(
    (item: any) =>
      item.page_name.toLowerCase() === "return and refund policy" ||
      item.page_name.toLowerCase() === "return and refund policy"
  );

  return (
    <>
      {isLoading && <PageSkeleton />}
      {!isLoading && (
        <section className="w-full bg-primaryForeground px-4 sm:px-6 lg:px-20 py-10">
          <div className="flex flex-col items-center justify-center text-center mb-10 space-y-4">
            <h1 className="text-2xl md:text-3xl font-semibold text-sans">
              Return and Refund Policy
            </h1>
          </div>

          {/* <div className="w-full border-t border-border-border mb-6" /> */}

          <div className=" mx-auto">
            {privacyPolicyData ? (
              <div
                className="prose prose-sm md:prose lg:prose-lg max-w-none text-left"
                dangerouslySetInnerHTML={{
                  __html: privacyPolicyData.page_content,
                }}
              />
            ) : (
              <p className="text-center text-muted-foreground">No data found.</p>
            )}
          </div>
        </section>
      )}
    </>
  );
}
