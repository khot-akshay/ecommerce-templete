"use client"

import { Button } from "@/components/ui/button";
import { Star } from "lucide-react";
import React, { ChangeEvent, useEffect, useState } from "react";
import axiosInstance from "@/config/service/axios";
import moment from "moment";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogHeader,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "react-toastify";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

type ReviewForm = {
  rating: number;
  feedback: string;
  image?: File | null;
};

const reviewSchema: yup.ObjectSchema<ReviewForm> = yup
  .object({
    feedback: yup
      .string()
      .required("Message is required.")
      .min(5, "Message must be at least 5 characters."),
    image: yup
      .mixed<File | null>()
      .nullable()
      .test("fileType", "Only JPG/PNG images are allowed", (value) => {
        if (!value) return true;
        return ["image/jpeg", "image/png", "image/jpg"].includes(
          (value as File).type
        );
      })
      .test("fileSize", "Image must be less than 5MB", (value) => {
        if (!value) return true;
        return (value as File).size <= 5 * 1024 * 1024;
      }),
  })
  .required() as yup.ObjectSchema<ReviewForm>;

export default function ProductReviewAll({
  searchParams,
}: {
  searchParams?: { productId?: string };
}) {
  const effectiveProductId = searchParams?.productId;

  const [open, setOpen] = React.useState(false);
  const [reviews, setReview] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [images, setImages] = React.useState<string[]>([]);
  const [reviewCommanData, setReviewCommanData] = React.useState<any>({});
  const [rating, setRating] = useState<number>(0);
  const [productImageUrl, setProductImageUrl] = useState<string | null>(null);
  const [showAllCustomerImages, setShowAllCustomerImages] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  const { register, handleSubmit, setValue, formState, reset } =
    useForm<ReviewForm>({
      resolver: yupResolver(reviewSchema),
      defaultValues: { rating: 0, feedback: "", image: null },
      mode: "onChange",
    });

  const resetForm = () => {
    setRating(0);
    reset({ rating: 0, feedback: "", image: null });
  };

  const onSubmit = async (data: ReviewForm) => {
    if (!effectiveProductId) {
      toast.error("Missing product id");
      return;
    }
    try {
      setIsLoading(true);
      let res;
      if (data.image) {
        const form = new FormData();
        form.append("rating", String(data.rating));
        form.append("feedback", data.feedback);
        form.append("image", data.image);
        res = await axiosInstance.post(
          `/v1/ratings/create/${effectiveProductId}`,
          form,
          { headers: { "Content-Type": "multipart/form-data" } }
        );
      } else {
        const payload = { rating: data.rating, feedback: data.feedback };
        res = await axiosInstance.post(
          `/v1/ratings/create/${effectiveProductId}`,
          payload
        );
      }
      const success = res?.data?.success;
      const apiMessage = res?.data?.message;
      if (success) {
        toast.success(apiMessage || "Review submitted");
        setOpen(false);
        resetForm();
        fetchReviewsData();
      } else {
        toast.error(apiMessage || "Failed to submit review");
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.message || "Failed to submit review");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      resetForm();
    }
  };

  const fetchReviewsData = () => {
    if (!effectiveProductId) return;
    setIsLoading(true);
    axiosInstance
      .get(`/v1/ratings/get-by-id/${effectiveProductId}`)
      .then((response) => {
        if (response.data.success) {
          const prod = response?.data?.data?.ratings?.reviews ?? [];
          setReview(prod);
          setImages(response?.data?.data?.ratings?.images ?? []);
          setReviewCommanData(response?.data?.data?.ratings ?? {});
        } else {
          setImages([]);
          setReview([]);
        }
      })
      .catch((err) => {
        console.error(err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const fetchProductImage = () => {
    if (!effectiveProductId) return;
    axiosInstance
      .get(`/v1/product/get-by-id/${effectiveProductId}`)
      .then((response) => {
        const item = response?.data?.data;
        const primary =
          item?.primary_image ||
          item?.image ||
          item?.child_product?.[0]?.primary_image ||
          null;
        if (primary) setProductImageUrl(primary);
      })
      .catch(() => {
        // Ignore, we will fallback to customer images
      });
  };

  useEffect(() => {
    fetchReviewsData();
    fetchProductImage();
  }, [effectiveProductId]);

  const totalReviews = Object.values(
    reviewCommanData?.counts || {}
  ).reduce<number>((a: any, b: any) => a + b, 0);

  const stars = ["fiveStar", "fourStar", "threeStar", "twoStar", "oneStar"];

  // Derived pagination data
  const totalPages = Math.max(1, Math.ceil((reviews?.length ?? 0) / pageSize));
  const currentPageSafe = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = (currentPageSafe - 1) * pageSize;
  const pagedReviews = (reviews ?? []).slice(startIdx, startIdx + pageSize);
  const handleGoToPage = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <>
      <section className="bg-white pt-6 rounded-xl shadow-sm mt-10 px-5 md:px-5 lg:px-20 py-10">
        <h4 className="text-xl text-center font-semibold text-mono mb-10">
          Customer Reviews
        </h4>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Product image + Customer images grid */}
          <div>
            {/* Product main image (static header image) */}
            <div className="overflow-hidden rounded-xl border shadow-sm mb-4">
              <div className="relative w-full h-[300px] md:h-[360px] flex items-center justify-center bg-white">
                {productImageUrl || images?.[0] ? (
                  <img
                    src={productImageUrl || (images?.[0] as string)}
                    alt="Product"
                    style={{
                      maxWidth: "100%",
                      maxHeight: "100%",
                      objectFit: "contain",
                    }}
                  />
                ) : (
                  <div className="text-center p-6">Image not available</div>
                )}
              </div>
             
            </div>
             <div>
                <p className="text-mono text-bold text-muted" >Product Name</p>
                <p className="text-mono text-semibold text-muted">Price</p>
              </div>
                <div className="w-full border-t border-border-border mb-4 mt-4" />

            {/* Customer images in two columns */}
             <h2 className="text-xl font-semibold text-mono mb-5">
                User Images
              </h2>
            <div className="grid grid-cols-3 gap-3">
              
              {(showAllCustomerImages ? images : images.slice(0, 6)).map(
                (img, i) => (
                  <div key={i} className="relative w-full aspect-square">
                    <img
                      src={img}
                      alt={`review-${i}`}
                      className="rounded-md object-cover w-full h-full"
                    />
                  </div>
                )
              )}
            </div>

            {/* Toggle show all */}
            {images.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAllCustomerImages((s) => !s)}
                className="mt-3 text-sm text-primary underline"
              >
                {showAllCustomerImages
                  ? "Show Less Images"
                  : `Show All Images (${images.length})`}
              </button>
            )}
          </div>

          {/* Right: Stats + Reviews (paginated) */}
          <div className="lg:col-span-2">
            <h3 className="font-semibold mb-3 text-lg text-mono ">
              Reviewed by Customers
            </h3>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-7xl font-bold">
                  {reviewCommanData?.average_rating
                    ? reviewCommanData.average_rating.toFixed(2)
                    : "0.00"}
                </h1>
                <div>
                  <div className="flex text-yellow-500">
                    {Array(5)
                      .fill(0)
                      .map((_, i) => (
                        <Star
                          key={i}
                          size={24}
                          fill={
                            i < reviewCommanData.average_rating
                              ? "currentColor"
                              : "none"
                          }
                          stroke="currentColor"
                        />
                      ))}
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    {reviewCommanData.total_ratings} Ratings &{" "}
                    {reviewCommanData?.reviews?.length ?? 0} Reviews
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-1">
                {stars.map((key, index) => {
                  const value = reviewCommanData?.counts?.[key] || 0;
                  const percent =
                    totalReviews > 0
                      ? Math.round((value / totalReviews) * 100)
                      : 0;

                  return (
                    <div key={key} className="flex items-center gap-2">
                      <span className="text-sm text-gray-600 w-4">
                        {5 - index}
                      </span>
                      <Star size={14} className="text-yellow-500" />
                      <div className="flex-1 h-2 bg-gray-200 rounded">
                        <div
                          className="h-2 bg-yellow-400 rounded transition-all duration-500"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-500 w-10 text-right">
                        {percent}%
                      </span>
                    </div>
                  );
                })}
              </div>

              <Button
                variant="link"
                onClick={() => setOpen(true)}
                className="mt-4 cursor-pointer text-blue-600 p-0 underline"
              >
                Rate And Review The Product
              </Button>
            </div>

            <div className="w-full border-t border-border-border my-6" />

            <div className="space-y-6">
              {pagedReviews.map((review, idx) => (
                <div key={idx} className=" bg-white flex flex-col gap-4 ">
                  <div className="p-0 flex flex-col gap-2">
                    <img
                      src={review?.image}
                      alt="customer review"
                      className="rounded-md  object-cover w-[120px] h-[120px]"
                    />

                    <div>
                      <div className="flex text-yellow-500 mb-2">
                        {Array(5)
                          .fill(0)
                          .map((_, starIdx) => (
                            <Star
                              key={starIdx}
                              size={18}
                              fill={
                                starIdx < review.rating ? "currentColor" : "none"
                              }
                              stroke="currentColor"
                            />
                          ))}
                      </div>
                      <p className="text-md text-muted-foreground text-sans mb-1 text-align-justify">
                        {review.feedback}
                      </p>
                      <p className="text-md font-bold text-sans mb-1 ">
                        {review.customer_first_name}{" "}
                        {review.customer_last_name}
                      </p>
                      <p className="text-md text-sans">
                        {moment(review.createdAt).format("DD MMM YYYY")}
                      </p>
                    </div>
                  </div>
                  {idx < reviews.length - 1 && (
                    <div className="w-full border-t border-border-border mb-2" />
                  )}
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handleGoToPage(currentPageSafe - 1)}
                  className="px-3 py-1 text-sm cursor-pointer border rounded disabled:opacity-50"
                  disabled={currentPageSafe === 1}
                >
                  Prev
                </button>
                {Array.from({ length: totalPages }).map((_, i) => {
                  const page = i + 1;
                  const isActive = page === currentPageSafe;
                  return (
                    <button
                      key={page}
                      type="button"
                      onClick={() => handleGoToPage(page)}
                      className={`px-3 py-1 text-sm border rounded ${
                        isActive ? "bg-primary cursor-pointer text-white border-primary" : ""
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => handleGoToPage(currentPageSafe + 1)}
                  className="px-3 py-1 text-sm border rounded disabled:opacity-50"
                  disabled={currentPageSafe === totalPages}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="m-0 p-6 rounded-xl border-none bg-white max-w-md w-full">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <DialogHeader className="border-b pb-4">
              <div className="flex items-center justify-between">
                <DialogTitle className="text-xl font-semibold">
                  Write A Review
                </DialogTitle>
              </div>
            </DialogHeader>

            <div className="flex flex-col gap-1">
              <div className="flex space-x-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={28}
                    className={`cursor-pointer ${star <= rating
                        ? "fill-orange-500 text-orange-500"
                        : "text-gray-300"
                      }`}
                    onClick={() => {
                      setRating(star);
                      setValue("rating", star, { shouldValidate: true });
                    }}
                  />
                ))}
              </div>
              {formState.errors.rating && (
                <p className="text-xs text-red-500">
                  {formState.errors.rating.message}
                </p>
              )}
            </div>

            <div>
              <Textarea
                placeholder="Message"
                className="resize-none"
                {...register("feedback")}
              />
              {formState.errors.feedback && (
                <p className="text-xs text-red-500 mt-1">
                  {formState.errors.feedback.message}
                </p>
              )}
            </div>

            <div>
              <Input
                type="file"
                className="cursor-pointer"
                accept="image/png, image/jpeg, image/jpg"
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  const nextFile =
                    e.target.files && e.target.files.length > 0
                      ? e.target.files[0]
                      : null;
                  setValue("image", nextFile || null, { shouldValidate: true });
                }}
              />
              {formState.errors.image && (
                <p className="text-xs text-red-500 mt-1">
                  {String(formState.errors.image.message)}
                </p>
              )}
            </div>

            <DialogFooter className="flex justify-center">
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full cursor-pointer bg-primary hover:bg-primary/90 text-white"
              >
                {isLoading ? "Submitting..." : "Submit"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

