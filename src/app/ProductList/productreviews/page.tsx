
"use client"

import { Button } from '@/components/ui/button';
import { Star } from 'lucide-react';
import React, { ChangeEvent, useEffect, useState } from 'react'
import Image from "next/image";
import axiosInstance from '@/config/service/axios';
import moment from 'moment';
import { Dialog, DialogContent, DialogTitle, DialogHeader, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'react-toastify'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useRouter } from 'next/navigation';
import { useAppSelector } from '@/store/hooks';


export default function ProductReview({ searchParams, productId }: { searchParams?: { productId?: string }, productId?: string }) {

    const effectiveProductId = productId ?? searchParams?.productId
    const [open, setOpen] = React.useState(false)
    const [reviews, setReview] = React.useState([])
    const [isLoading, setIsLoading] = React.useState(false);
    const [images, setImages] = React.useState([])
    const [reviewCommanData, setReviewCommanData] = React.useState<any>({})
    const [rating, setRating] = useState<number>(0);
    const [file, setFile] = useState<File | null>(null);
    const isLoggedIn = useAppSelector((state) => state.userAccount?.isLogin) ?? false;
    const accessToken = useAppSelector((state) => state.userAccount?.accessToken);

    const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2MB
    const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/jpg'];
    const isIcoFile = (file: File) =>
        file.type === 'image/x-icon' || file.name.toLowerCase().endsWith('.ico');

    type ReviewForm = {
        rating: number
        feedback: string
        image?: File | null
    }

    const reviewSchema: yup.ObjectSchema<ReviewForm> = yup.object({
        // rating: yup.number().typeError('Please select a rating.').required('Please select a rating.').min(1, 'Please select a rating.'),
        feedback: yup.string().required('Message is required.').min(5, 'Message must be at least 5 characters.'),
        image: yup
            .mixed()
            .nullable()
            .test('icoNotAllowed', 'ICO files are not supported', (value) => {
                if (!value) return true
                return !isIcoFile(value as File)
            })
            .test('fileType', 'Only JPG/PNG images are allowed', (value) => {
                if (!value) return true
                return ALLOWED_IMAGE_TYPES.includes((value as File).type)
            })
            .test('fileSize', 'Image must be less than 2MB', (value) => {
                if (!value) return true
                return (value as File).size <= MAX_IMAGE_SIZE
            }),
    }) as yup.ObjectSchema<ReviewForm>

    const { register, handleSubmit, setValue, formState: { errors }, reset, setError, clearErrors } = useForm<ReviewForm>({
        resolver: yupResolver(reviewSchema),
        defaultValues: { rating: 0, feedback: '', image: null },
        mode: 'onChange',
    })

    const resetForm = () => {
        setRating(0)
        setFile(null)
        reset({ rating: 0, feedback: '', image: null })
    }

    const onSubmit = async (data: ReviewForm) => {
        if (!effectiveProductId) {
            toast.error('Missing product id');
            return;
        }
        try {
            setIsLoading(true)
            let res
            if (data.image) {
                const form = new FormData()
                form.append('rating', String(data.rating))
                form.append('feedback', data.feedback)
                form.append('image', data.image)
                res = await axiosInstance.post(`/v1/ratings/create/${effectiveProductId}`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
            } else {
                const payload = { rating: data.rating, feedback: data.feedback }
                res = await axiosInstance.post(`/v1/ratings/create/${effectiveProductId}`, payload)
            }
            const success = res?.data?.success
            const apiMessage = res?.data?.message
            if (success) {
                toast.success(apiMessage || 'Review submitted')
                setOpen(false)
                resetForm()
                fetchReviewsData()
            } else {
                toast.error(apiMessage || 'Failed to submit review')
            }
        } catch (err: any) {
            console.error(err)
            toast.error(err?.response?.data?.message || 'Failed to submit review')
        } finally {
            setIsLoading(false)
        }
    }

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen)
        if (!nextOpen) {
            // Reset fields when dialog is closed by user
            resetForm()
        }
    }

    const fetchReviewsData = () => {
        if (!effectiveProductId) return
        setIsLoading(true);
        axiosInstance
            .get(`/v1/ratings/get-by-id/${effectiveProductId}`)
            .then((response) => {
                if (response.data.success) {
                    const prod = response?.data?.data?.ratings?.reviews;
                    setReview(prod);
                    setImages(response?.data?.data?.ratings?.images)
                    setReviewCommanData(response?.data?.data?.ratings)
                    setIsLoading(false);
                } else {
                    setIsLoading(false);
                    setImages([])
                    setReview([])
                }
            })
            .catch((err) => {
                console.error(err);
                setIsLoading(false);
            });
    };

    useEffect(() => {
        fetchReviewsData()
    }, [effectiveProductId])


    const totalReviews = Object.values(reviewCommanData?.counts || {}).reduce(
        (a: any, b: any) => a + b,
        0
    ) as number;

    const stars = ["fiveStar", "fourStar", "threeStar", "twoStar", "oneStar"];
    const { push } = useRouter();

    return (
        <>
            <section className="bg-white p-8 md:p-0 rounded-none md:rounded-xl shadow-sm mt-2 -mx-4 md:mx-0">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
                        Customer Reviews
                    </h2>
                    <Button
                        variant="outline"
                        onClick={() => {
                            const token = accessToken || (typeof window !== "undefined" ? localStorage.getItem("accessToken") : null);
                            if (!(isLoggedIn && token)) {
                                if (typeof window !== "undefined") {
                                    window.dispatchEvent(
                                        new CustomEvent("auth:open-login", {
                                            detail: { source: "reviews" },
                                        })
                                    );
                                }
                                return;
                            }
                            setOpen(true);
                        }}
                        className="hidden md:flex border-primary text-primary hover:bg-primary/5 font-bold px-6 py-2 rounded-lg cursor-pointer"
                    >
                        WRITE A REVIEW
                    </Button>
                </div>
                <div className="w-full border-t border-border-border mb-8" />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Stats */}
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-6xl font-bold">{reviewCommanData?.average_rating
                                ? reviewCommanData.average_rating.toFixed(2)
                                : "0.00"}</h1>
                            <div>
                                <div className="flex text-yellow-500">
                                    {Array(5)
                                        .fill(0)
                                        .map((_, i) => (
                                            <Star key={i} size={24} fill={i < reviewCommanData.average_rating ? "currentColor" : "none"}  // filled or empty
                                                stroke="currentColor" />
                                        ))}
                                </div>
                                <p className="text-sm text-gray-500 mt-1">
                                    {reviewCommanData.total_ratings} Ratings & {reviewCommanData?.reviews?.length} Reviews
                                </p>
                            </div>
                        </div>

                        {/* Progress bars */}

                        <div className="mt-4 space-y-1">
                            {stars.map((key, index) => {
                                const value = reviewCommanData?.counts?.[key] || 0;
                                const percent =
                                    totalReviews > 0 ? Math.round((value / totalReviews) * 100) : 0;

                                return (
                                    <div key={key} className="flex items-center gap-2">
                                        <span className="text-sm text-gray-600 w-4">{5 - index}</span>
                                        <Star size={14} className="text-yellow-500" />
                                        <div className="flex-1 h-2 bg-gray-200 rounded">
                                            <div
                                                className="h-2 bg-yellow-400 rounded transition-all duration-500"
                                                style={{ width: `${percent}%` }}
                                            />
                                        </div>
                                        <span className="text-sm text-gray-500 w-10 text-right">{percent}%</span>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="mt-6 p-4 bg-gray-50 rounded-xl border border-gray-100">
                            <p className="text-sm font-medium text-gray-900 mb-3 underline">Rate this product</p>
                            <p className="text-xs text-gray-500 mb-4">Share your thoughts with other customers</p>
                            <Button
                                variant="default"
                                onClick={() => {
                                    const token = accessToken || (typeof window !== "undefined" ? localStorage.getItem("accessToken") : null);
                                    if (!(isLoggedIn && token)) {
                                        if (typeof window !== "undefined") {
                                            window.dispatchEvent(
                                                new CustomEvent("auth:open-login", {
                                                    detail: { source: "reviews" },
                                                })
                                            );
                                        }
                                        return;
                                    }
                                    setOpen(true);
                                }}
                                className="w-full bg-[#FA8128] hover:bg-[#E67219] text-white font-bold h-10 rounded-lg cursor-pointer md:hidden"
                            >
                                WRITE A REVIEW
                            </Button>
                        </div>
                    </div>

                    {/* Right - Customer images */}
                    <div className="lg:col-span-2">
                        <h3 className="font-semibold mb-3 text-lg text-mono ">
                            Reviewed by Customers
                        </h3>
                        <div
                            className="
                                grid gap-4 mb-5 
                                sm:flex sm:overflow-x-auto sm:scrollbar-thin
                                grid-cols-2 
                            "
                        >
                            {images.slice(0, 5).map((img, i) => {
                                const isLastVisible = i === 4 && images.length > 4;
                                const remainingCount = images.length - 5;

                                return (
                                    <div
                                        key={i}
                                        className="relative w-full h-[180px] sm:w-[180px] sm:h-[180px]"
                                    >
                                        <img
                                            src={img}
                                            alt="review"
                                            className="rounded-md object-cover w-full h-full"
                                        />
                                        {isLastVisible && (
                                            <div
                                                onClick={() =>
                                                    push(`/ProductList/productreviews/reviewDetails?productId=${effectiveProductId}`)
                                                }
                                                className="absolute cursor-pointer inset-0 bg-black/40 flex items-center justify-center text-white text-sm font-medium rounded-md"
                                            >
                                                {remainingCount}+ Reviews
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>


                        {reviews.length > 0 && (
                            <>
                                <div className="w-full border-t border-border-border mb-8" />

                                {/* Individual Reviews List */}
                                <div className="space-y-8">
                                    {reviews.slice(0, 5).map((review: any, i) => (
                                        <div key={i} className="flex flex-col md:flex-row gap-6 pb-8 border-b border-gray-100 last:border-0 last:pb-0">
                                            {/* Review Image (Optional) */}
                                            {review?.image && (
                                                <div className="flex-shrink-0">
                                                    <div className="relative w-[140px] h-[140px] rounded-lg overflow-hidden border border-gray-100 shadow-sm">
                                                        <img
                                                            src={review.image}
                                                            alt="Review photo"
                                                            className="w-full h-full object-cover"
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {/* Review Content */}
                                            <div className="flex-1 space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                                                            {(review.customer_first_name?.[0] || "U").toUpperCase()}
                                                        </div>
                                                        <span className="font-bold text-gray-900">
                                                            {review.customer_first_name} {review.customer_last_name}
                                                        </span>
                                                        <span className="text-green-600 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-green-50 px-2 py-0.5 rounded ml-2">
                                                            Verified Purchase
                                                        </span>
                                                    </div>
                                                    <span className="text-xs font-medium text-gray-400">
                                                        {moment(review.createdAt).fromNow()}
                                                    </span>
                                                </div>

                                                <div className="flex text-[#FA8128]">
                                                    {Array(5)
                                                        .fill(0)
                                                        .map((_, idx) => (
                                                            <Star
                                                                key={idx}
                                                                size={14}
                                                                fill={idx < review.rating ? "currentColor" : "none"}
                                                                stroke="currentColor"
                                                            />
                                                        ))}
                                                </div>

                                                <p className="text-[15px] text-gray-600 leading-relaxed font-medium">
                                                    {review.feedback}
                                                </p>
                                            </div>
                                        </div>
                                    ))}

                                    {reviews.length > 5 && (
                                        <div className="pt-4 flex justify-center">
                                            <Button
                                                variant="outline"
                                                onClick={() => push(`/ProductList/productreviews/reviewDetails?productId=${effectiveProductId}`)}
                                                className="border-gray-200 text-gray-600 hover:text-primary hover:border-primary px-10 h-11 rounded-xl font-bold cursor-pointer transition-all"
                                            >
                                                SHOW ALL {reviews.length} REVIEWS
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </section>



            <Dialog open={open} onOpenChange={handleOpenChange}>
                <DialogContent className="m-0 p-6 rounded-xl border-none bg-white max-w-md w-full">
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                        <DialogHeader className="border-b pb-4">
                            <div className="flex items-center justify-between">
                                <DialogTitle className="text-xl font-semibold">Write A Review</DialogTitle>

                            </div>
                        </DialogHeader>
                        {/* Rating */}
                        <div className="flex flex-col gap-1">
                            <div className="flex space-x-2">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <Star key={star}
                                        size={28}
                                        className={`cursor-pointer ${star <= rating ? "fill-orange-500 text-orange-500" : "text-gray-300"}`}
                                        onClick={() => { setRating(star); setValue('rating', star, { shouldValidate: true }) }}
                                    />
                                ))}
                            </div>
                            {errors.rating && (
                                <p className="text-xs text-red-500">{errors.rating.message}</p>
                            )}
                        </div>
                        {/* Message */}
                        <div>
                            <Textarea placeholder="Message"
                                className="resize-none"
                                {...register('feedback')}
                            />
                            {errors.feedback && (
                                <p className="text-xs text-red-500 mt-1">{errors.feedback.message}</p>
                            )}
                        </div>
                        {/* Upload Document */}
                        <div>
                            <Input type="file"
                                className="cursor-pointer"
                                accept="image/png, image/jpeg, image/jpg"
                                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                                    const nextFile = e.target.files && e.target.files.length > 0 ? e.target.files[0] : null;
                                    if (nextFile) {
                                        if (isIcoFile(nextFile)) {
                                            e.target.value = '';
                                            setFile(null);
                                            setValue('image', null, { shouldValidate: false });
                                            setError('image', { type: 'manual', message: 'ICO files are not supported.' });
                                            return;
                                        }
                                        if (nextFile.size > MAX_IMAGE_SIZE) {
                                            e.target.value = '';
                                            setFile(null);
                                            setValue('image', null, { shouldValidate: false });
                                            setError('image', { type: 'manual', message: 'Image must be less than 2MB.' });
                                            return;
                                        }
                                    }
                                    setFile(nextFile);
                                    setValue('image', nextFile || null, { shouldValidate: true })
                                    clearErrors('image');
                                }}
                            />
                            {errors.image && (
                                <p className="text-xs text-red-500 mt-1">{String(errors.image.message)}</p>
                            )}
                        </div>
                        {/* Footer */} <DialogFooter className="flex justify-center">


                            <Button type="submit" disabled={isLoading} className="w-full cursor-pointer bg-primary hover:bg-primary/90 text-white"> {isLoading ? 'Submitting...' : 'Submit'} </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    )
}

