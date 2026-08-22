"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Mail, Phone } from "lucide-react";
import Image from "next/image";
import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";
import * as Yup from "yup";
import axiosInstance from "@/config/service/axios";
import { toast } from "react-toastify";
import { Skeleton } from "@/components/ui/skeleton";
import regexData from "@/components/regex.json";

export default function ContactSection() {
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    mobile_number: "",
    email: "",
    comment: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };
  const schema = Yup.object().shape({
    first_name: Yup.string()
      .required("First Name is required.")
      .min(3, "First Name must be at least 3 characters.")
      .matches(/^[A-Za-z]+$/, "First Name cannot contain special characters or numbers."),

    last_name: Yup.string()
      .required("Last Name is required.")
      .min(3, "Last Name must be at least 3 characters.")
      .matches(/^[A-Za-z]+$/, "Last Name cannot contain special characters or numbers."),

    mobile_number: Yup.string()
      .required("Mobile Number is required.")
      .matches(/^[6-9]/, "Enter a valid 10-digit Mobile Number.")
      .test("not-all-same", "Enter a valid 10-digit Mobile Number.", (value) => {
        if (!value) return true;
        return !/^(\d)\1{9}$/.test(value);
      }).matches(/^[0-9]{10}$/, "Mobile Number must be 10 digits.")
    ,
    email: Yup.string()
      .required("Email ID is required.")
      .matches(
        new RegExp(regexData.validate.email),
        "Invalid email id."
      ),
    comment: Yup.string()
      .required("Message is required.")
      .matches(/^[A-Za-z]+$/, "Message cannot contain special characters or numbers.")
      .min(10, "Message must be at least 10 characters."),
  });


  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // ✅ Initialize React Hook Form
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setError
  } = useForm({
    resolver: yupResolver(schema),
  });

  // ✅ Handle form submission

  const onSubmit = (data: any) => {
    setIsLoading(true);
    axiosInstance
      .post(`/v1/enquiry/general/post`, data)
      .then((response) => {
        if (response.data.success) {
          setIsLoading(false);
          reset();
          setSubmitted(true);
          toast.success(response.data?.message);
        }
      })
      .catch((error) => {
        console.error(error);
        setIsLoading(false);
      });
  };

  return (
    <>

      <section className="w-full bg-white py-5 px-4 lg:px-24">
        <div className="flex flex-col items-center justify-center">
          <h2 className="text-2xl md:text-3xl text-sans font-semibold text-center lg:text-left">
            Have Questions? We’re Listening
          </h2>
          <p className="text-gray-600 mt-2 text-center text-serif lg:text-left">
            We’re here to make your experience simple and stress-free. Share your query, and our team will connect with you quickly.
          </p>
        </div>
        <div className="mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 items-center mt-10">
          {/* Left: Form Section */}

          <div className="order-2 lg:order-1">

            {isLoading ? (
              <div className="mt-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Skeleton className="h-10 w-full rounded-md" />
                  <Skeleton className="h-10 w-full rounded-md" />
                </div>
                <Skeleton className="h-10 w-full rounded-md" />
                <Skeleton className="h-10 w-full rounded-md" />
                <Skeleton className="h-32 w-full rounded-md" />
                <Skeleton className="h-12 w-full rounded-lg" />
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
                {/* Name Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Input
                      placeholder="First Name*"
                      {...register("first_name")}
                      className={`${errors.first_name ? "border-red-500" : ""}`}
                    />
                    {errors.first_name && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.first_name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <Input
                      placeholder="Last Name*"
                      {...register("last_name")}
                      className={`${errors.last_name ? "border-red-500" : ""}`}
                    />
                    {errors.last_name && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.last_name.message}
                      </p>
                    )}
                  </div>
                </div>

                {/* Mobile */}
                <div>
                  <Input
                    placeholder="Mobile Number*"
                    {...register("mobile_number")}
                    className={`${errors.mobile_number ? "border-red-500" : ""}`}
                  />
                  {errors.mobile_number && (
                    <p className="text-red-500 text-sm mt-1">{errors.mobile_number.message}</p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <Input
                    type="email"
                    placeholder="Email ID*"
                    {...register("email")}
                    className={`${errors.email ? "border-red-500" : ""}`}
                  />
                  {errors.email && (
                    <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
                  )}
                </div>

                {/* Message */}
                <div>
                  <Textarea
                    placeholder="Message*"
                    {...register("comment")}
                    className={`min-h-[120px] ${errors.comment ? "border-red-500" : ""
                      }`}
                  />
                  {errors.comment && (
                    <p className="text-red-500 text-sm mt-1">{errors.comment.message}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full cursor-pointer bg-primary hover:bg-primary/90 text-white font-semibold py-2 rounded-lg"
                >
                  SEND MESSAGE
                </Button>
              </form>
            )}

            {/* Optional: Contact details below form */}
            <div className="hidden lg:block">
              <div className=" flex flex-col md:flex-row gap-4 mt-6 text-gray-700">
                <div className="flex items-center gap-2">
                  <Phone size={18} className="text-primary" />
                  <span>+91 98765 43210</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail size={18} className="text-primary" />
                  <span>support@buildmart.com</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Image Section */}
          <div className="w-full h-full flex justify-center order-1 lg:order-2">
            <img
              src="/showroom.png"
              alt="Build Mart Showroom"
              width={600}
              height={400}
              className="rounded-xl object-cover shadow-md"
            />
          </div>
        </div>
      </section>
    </>
  );
}


