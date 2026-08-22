"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import { Phone, Mail, Edit, MapPin, Box, Heart, Users, X, ArrowLeft, ShoppingCart } from "lucide-react";

import axiosInstance from "@/config/service/axios";
import RHFInput from "@/components/hooks/RHFInput";
import RHFAutocomplete from "@/components/hooks/RHFAutocomplete";
import { yupResolver } from "@hookform/resolvers/yup";
import { ProfileSkeleton } from "@/components/skeletons/ProfileSkeleton";
import { useRouter } from "next/navigation";
import validPattern from "@/components/regex.json";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { actions as userActions } from "@/store/userAccount";


interface User {
  first_name?: string;
  last_name?: string;
  email?: string;
  mobile_number?: string;
  city?: string;
}

export default function ProfilePage() {
  const [isOpen, setIsOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState<User>({});
  const emailRegex = new RegExp(validPattern.validate.email)

  const profileSchema = yup.object({
    first_name: yup
      .string()
      .required("First Name is required.")
      .min(3, "First Name must be at least 3 characters.")
      .matches(/^[a-zA-Z\s]+$/, "First Name can only contain letters and spaces."),
    last_name: yup
      .string()
      .required("Last Name is required.")
      .min(3, "Last Name must be at least 3 characters.")
      .matches(/^[a-zA-Z\s]+$/, "Last Name can only contain letters and spaces."),
    email: yup
      .string()
      .required("Email ID is required.")
      .email("Email Id is invalid.")
      .test('is-valid-email', `Email Id is invalid.`, value => {
        if (!value) return true;
        return emailRegex.test(value);
      }),
    city: yup
      .object()
      .nullable()
      .required("City is required."), // 👈 add city validation if needed
  });

  // ✅ Define the form type
  type ProfileFormData = yup.InferType<typeof profileSchema>;

  // ✅ UseForm setup with Yup resolver
  const {
    control,
    handleSubmit,
    reset,
    formState: { isValid, errors },
  } = useForm<ProfileFormData>({
    mode: "onChange",
    resolver: yupResolver(profileSchema), // 👈 connect schema here
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      city: {} as any,
    },
  });


  const fetchData = () => {
    setIsLoading(true);
    axiosInstance
      .get(`/v1/customer/get-current-profile`)
      .then((response) => {
        if (response.data.success) {
          setUser(response.data.data);
        }
        setIsLoading(false);
      })
      .catch((error) => {
        console.error(error);
        setIsLoading(false);
      });
  };
  const [city, setCity] = useState(null);
  const [selectedCity, setSelectedCity] = useState(null); // for selected district

  const fetchCity = () => {
    setIsLoading(true);
    axiosInstance
      .get(`/v1/pincodes/districts`)
      .then((response) => {
        if (response.data.success) {
          setCity(response?.data?.districts.map((e: any) => ({ label: e?.district, value: e?.district, passValue: e?.district })))

        }
        setIsLoading(false);
      })
      .catch((error) => {
        console.error(error);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    fetchData();
    fetchCity();
    // Prefetch profile subroutes for instant navigation
    try {
      router.prefetch("/profile/myorder");
      router.prefetch("/profile/mywhishlist");
      router.prefetch("/profile/addresssection");
      router.prefetch("/profile/invitefriend");
    } catch { }
  }, []);

  const onSubmit = async (data: ProfileFormData) => {
    if (!data.city) {
      console.error("City is required.");
      return;
    }

    setIsUpdating(true);

    try {

      // Transform city object to string for API
      const formData = {
        ...data,
        city: (data.city as any).value
      };

      const response = await axiosInstance.post('/v1/customer/update-profile', formData);

      if (response.data.success) {
        // Update the user state with new data
        setUser(response.data.data);
        setIsOpen(false);
        // Reset form
        reset();
      } else {
        console.error("Failed to update profile");
      }
    } catch (error) {
      console.error("Error updating profile:", error);
    } finally {
      setIsUpdating(false);
    }
  };
  const wishlistCount = useAppSelector((state) => state.wishlistcount?.count) as number || 0;
  const orderCount = useAppSelector((state) => state.ordercount?.count) as number || 0;
  const handleEditProfile = () => {
    // Find city object from options
    if (!city || (city as any).length === 0) return;
    const selectedCity = (city as any).find((city: any) => city.label === user.city) || null;

    // Populate form with current user data
    reset({
      first_name: user.first_name || "",
      last_name: user.last_name || "",
      email: user.email || "",
      city: selectedCity,
    });
    setIsOpen(true);
  };
  const dispatch = useAppDispatch();
  const router = useRouter();



  const cartItems = useAppSelector((state) => state.cartlist?.data || []);

  return (
    <>
      {isLoading && <ProfileSkeleton />}
      <section className=" bg-muted relative w-full">
        {/* Grid Layout: 2 columns (Sidebar + Main Content) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-screen">

          {/* Sidebar moved to layout */}

          {/* Main Content */}
          <main className="lg:col-span-3">
            {/* Profile Info Card */}
            <div className="bg-white shadow-md rounded-none p-2 md:p-6 flex  items-center justify-between md:gap-6 mb-4">

              {/* LEFT SIDE → Avatar + Info */}
              <div className="flex items-start gap-4">

                {/* Avatar */}
                <div className="w-12 h-12 lg:w-14 lg:h-14 flex items-center justify-center rounded-full bg-gray-400 text-white font-bold text-xl">
                  {`${user?.first_name?.[0]?.toUpperCase() || ""}${user?.last_name?.[0]?.toUpperCase() || ""}`}
                </div>

                {/* User Info */}
                <div className="flex flex-col gap-1">
                  <h2 className="text-lg font-semibold font-mono">
                    {user?.first_name} {user?.last_name}
                  </h2>

                  {/* Phone */}
                  <div className="flex items-center gap-2 text-gray-600 text-sm">
                    <Phone className="h-4 w-4" />
                    <span>{user?.mobile_number}</span>
                    {/* <button className="text-primary text-sm flex items-center gap-1">
                      Change <Edit className="h-3 w-3" />
                    </button> */}
                  </div>

                  {/* Email */}
                  <div className="flex items-center gap-2 text-gray-600  font-serif text-sm">
                    <Mail className="h-4 w-4" />
                    <span>{user?.email}</span>
                  </div>

                  {/* City */}
                  <div className="flex items-center gap-2 text-gray-600 font-serif text-sm">
                    <MapPin className="h-4 w-4" />
                    <span>{user?.city}</span>
                  </div>
                </div>
              </div>

              {/* RIGHT SIDE → Edit Profile */}
              <button
                onClick={handleEditProfile}
                className="border cursor-pointer border-primary text-primary px-4 py-2 rounded-md text-sm hover:bg-primary/10"
              >
                <Edit className="h-4 w-4 sm:hidden" />

                {/* Desktop text */}
                <span className="hidden sm:inline">Edit Profile</span>
              </button>

            </div>

            {/* Action List/Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-4 p-2 md:p-0">
              {/* Orders */}
              <div 
                onClick={() => router.push("/profile/myorder")} 
                className="bg-white p-4 md:p-6 flex md:flex-col items-center md:items-start gap-4 md:gap-0 rounded-none shadow-sm hover:shadow-md cursor-pointer transition-shadow"
              >
                <div className="w-12 h-12 md:w-24 md:h-24 flex items-center justify-center rounded-md bg-destructive-foreground text-primary md:mb-3 flex-shrink-0">
                  <Box size={24} className="md:w-[54px] md:h-[54px]" />
                </div>
                <div className="flex-1">
                  <h3 className="text-base md:text-lg font-semibold font-mono text-gray-900 border-none">Orders ({orderCount})</h3>
                  <p className="hidden md:block text-muted-foreground text-sans text-sm">
                    View your order history, track deliveries, and manage returns.
                  </p>
                </div>
                <div className="md:hidden">
                  <ArrowLeft size={18} className="translate-x-1 rotate-180 text-gray-300" />
                </div>
              </div>

              {/* Wishlist */}
              <div 
                onClick={() => router.push("/profile/mywhishlist")} 
                className="bg-white p-4 md:p-6 flex md:flex-col items-center md:items-start gap-4 md:gap-0 rounded-none shadow-sm hover:shadow-md cursor-pointer transition-shadow"
              >
                <div className="w-12 h-12 md:w-24 md:h-24 flex items-center justify-center rounded-md bg-destructive-foreground text-primary md:mb-3 flex-shrink-0">
                  <Heart size={24} className="md:w-[54px] md:h-[54px]" />
                </div>
                <div className="flex-1">
                  <h3 className="text-base md:text-lg font-semibold font-mono text-gray-900">Wishlist {wishlistCount > 0 && `(${wishlistCount})`}</h3>
                  <p className="hidden md:block text-muted-foreground text-sans text-sm">
                    Keep track of items you love for future purchases.
                  </p>
                </div>
                <div className="md:hidden">
                  <ArrowLeft size={18} className="translate-x-1 rotate-180 text-gray-300" />
                </div>
              </div>

              {/* Saved Addresses */}
              <div 
                onClick={() => router.push("/profile/addresssection")} 
                className="bg-white p-4 md:p-6 flex md:flex-col items-center md:items-start gap-4 md:gap-0 rounded-none shadow-sm hover:shadow-md cursor-pointer transition-shadow"
              >
                <div className="w-12 h-12 md:w-24 md:h-24 flex items-center justify-center rounded-md bg-destructive-foreground text-primary md:mb-3 flex-shrink-0">
                  <MapPin size={24} className="md:w-[54px] md:h-[54px]" />
                </div>
                <div className="flex-1">
                  <h3 className="text-base md:text-lg font-semibold font-mono text-gray-900">Addresses</h3>
                  <p className="hidden md:block text-muted-foreground text-sans text-sm">
                    Manage your shipping addresses for faster checkout.
                  </p>
                </div>
                <div className="md:hidden">
                  <ArrowLeft size={18} className="translate-x-1 rotate-180 text-gray-300" />
                </div>
              </div>

              {/* Invite Friend */}
              <div 
                onClick={() => router.push("/profile/invitefriend")} 
                className="bg-white p-4 md:p-6 flex md:flex-col items-center md:items-start gap-4 md:gap-0 rounded-none shadow-sm hover:shadow-md cursor-pointer transition-shadow"
              >
                <div className="w-12 h-12 md:w-24 md:h-24 flex items-center justify-center rounded-md bg-destructive-foreground text-primary md:mb-3 flex-shrink-0">
                  <Users size={24} className="md:w-[54px] md:h-[54px]" />
                </div>
                <div className="flex-1">
                  <h3 className="text-base md:text-lg font-semibold font-mono text-gray-900">Invite</h3>
                  <p className="hidden md:block text-muted-foreground text-sans text-sm">
                    Share Rathore Buildmart with friends and family.
                  </p>
                </div>
                <div className="md:hidden">
                  <ArrowLeft size={18} className="translate-x-1 rotate-180 text-gray-300" />
                </div>
              </div>

            </div>


          </main>
        </div>
      </section>

      {/* Popup Modal */}
      {isOpen && (
        <div className="fixed inset-0 flex items-center  justify-center bg-black/50 z-50">
          <div className="bg-white max-w-3xl sm:max-w-3xl mr-4 ml-4 w-full rounded-lg shadow-lg p-6 relative">
            {/* Close Button */}
            <button
              className="absolute cursor-pointer top-4 right-4 text-gray-500 hover:text-gray-700"
              onClick={() => {
                setIsOpen(false);
                reset();
              }}
            >
              <X className="w-4 h-4 text-gray-600" />

            </button>

            <h2 className="text-xl font-semibold mb-4">Update Profile</h2>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <RHFInput
                  control={control}
                  name="first_name"
                  label="First Name"
                  inputType="text"
                  mandatory={true}
                />

                <RHFInput
                  control={control}
                  name="last_name"
                  label="Last Name"
                  inputType="text"
                  mandatory={true}
                />
              </div>

              <RHFInput
                control={control}
                name="email"
                label="Email ID"
                inputType="text"
                mandatory={true}
              />

              <RHFAutocomplete
                control={control as any}
                name="city"
                label="City"
                mandatory={true}
                placeholder="Select City"
                options={city as any}
                labelKey="district"
                valueKey="id"
                onChange={(selected: any) => setSelectedCity(selected?.id || null)}
              />

              <div className="flex justify-end gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    reset();
                  }}
                  className="px-5 py-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating || !isValid}
                  className="px-5 py-2 cursor-pointer rounded-md bg-primary text-white hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUpdating ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}





    </>
  );
}
