"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Loader2, X } from "lucide-react";
import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";
import * as Yup from "yup";
import RHFInput from "@/components/hooks/RHFInput";
import axiosInstance from "@/config/service/axios";
import { toast } from "react-toastify";
import regexData from "@/components/regex.json";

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
    })
    .matches(/^[0-9]{10}$/, "Mobile Number must be 10 digits."),

  email: Yup.string()
    .required("Email ID is required.")
    .test("email-validation", "Invalid email id.", function (value) {
      if (!value || value.length === 0) {
        return true; // Email is optional
      }
      return new RegExp(regexData.validate.email).test(value);
    }),

  comment: Yup.string()
    .required("Message is required.")
    .min(10, "Message must be at least 10 characters.")
    .trim(),
});

interface FormData {
  first_name: string;
  last_name: string;
  mobile_number: string;
  email?: string;
  comment: string;
}

export default function EnquiryPopup() {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Check if popup has been shown before
  useEffect(() => {
    if (typeof window !== "undefined") {
      const hasSeenPopup = localStorage.getItem("enquiryPopupShown");
      if (!hasSeenPopup) {
        // Small delay to ensure page is loaded
        setTimeout(() => {
          setOpen(true);
        }, 1000);
      }
    }
  }, []);

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      first_name: "",
      last_name: "",
      mobile_number: "",
      email: "",
      comment: "",
    },
  });

  const onSubmit = (data: FormData) => {
    setIsLoading(true);
    // Remove empty email if not provided
    const submitData: Record<string, string> = {
      first_name: data.first_name,
      last_name: data.last_name,
      mobile_number: data.mobile_number,
      comment: data.comment,
    };
    if (data.email && data.email.trim() !== "") {
      submitData.email = data.email;
    }
    axiosInstance
      .post(`/v1/enquiry/general/post`, submitData)
      .then((response) => {
        if (response.data.success) {
          setIsLoading(false);
          reset();
          setOpen(false);
          // Mark popup as shown
          localStorage.setItem("enquiryPopupShown", "true");
          toast.success(response.data?.message || "Thank you! We'll get back to you soon.");
        }
      })
      .catch((error) => {
        console.error(error);
        setIsLoading(false);
        toast.error("Something went wrong. Please try again.");
      });
  };

  const handleClose = () => {
    setOpen(false);
    // Mark popup as shown even if closed without submitting
    localStorage.setItem("enquiryPopupShown", "true");
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent
          showCloseButton={false}
          className="w-full sm:max-w-3xl p-0 bg-white rounded-xl shadow-lg overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 h-full">
            {/* Left Section - Promotional Banner with Image */}
            <div className="relative w-full h-[300px] lg:h-full lg:min-h-[550px] overflow-hidden">
              <img
                src="/enquiry.webp"
                alt="Enquiry Banner"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Right Section - Contact Form */}
            <div className="bg-white p-4 lg:p-4 relative">
              {/* Close Button */}
              <button
                onClick={handleClose}
                className="absolute top-4 cursor-pointer right-4 text-gray-400 hover:text-gray-600 transition-colors z-10"
                aria-label="Close"
              >
                <X size={24} />
              </button>

              {/* Form Header */}
              <div className="mb-5">
                <h3 className="text-xl lg:text-2xl font-bold text-gray-800">
                  Find the Right Tiles!
                </h3>
                <p className="text-sm text-gray-600">
                  Tell us your requirement & get the best tiles.
                </p>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {/* Name Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <RHFInput
                    control={control}
                    name="first_name"
                    label="First Name"
                    placeholder="Enter first name"
                  />
                  <RHFInput
                    control={control}
                    name="last_name"
                    label="Last Name"
                    placeholder="Enter last name"
                  />
                </div>

                {/* Mobile Number */}
                <RHFInput
                  control={control}
                  name="mobile_number"
                  label="Mobile Number"
                  placeholder="Enter 10-digit mobile number"
                />

                {/* Email */}
                <RHFInput
                  control={control}
                  name="email"
                  label="Email ID"
                  placeholder="Enter your email id"
                />

                {/* Message */}
                <RHFInput
                  control={control}
                  name="comment"
                  label="Message"
                  placeholder="Enter your message"
                  multiline={true}
                  rows={3}
                />

                {/* Submit Button */}
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full cursor-pointer bg-primary hover:bg-primary/90 text-white font-bold py-6 rounded-lg uppercase transition-all shadow-md active:scale-95"
                >
                  {isLoading ? (
                    <span className="flex font-serif items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending...
                    </span>
                  ) : (
                    "SEND MESSAGE"
                  )}
                </Button>
              </form>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

