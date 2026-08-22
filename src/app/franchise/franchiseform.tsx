"use client";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import RHFAutocomplete from "@/components/hooks/RHFAutocomplete";
import axiosInstance from "@/config/service/axios";
import { yupResolver } from "@hookform/resolvers/yup";
import { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import RHFInput from "@/components/hooks/RHFInput";
import { toast } from "react-toastify";
import * as Yup from "yup";
import regexData from "@/components/regex.json";

export default function FranchiseForm() {
  const formSchema = Yup.object().shape({
    first_name: Yup.string().required("First Name is required.")
      .min(3, "First Name must be at least 3 characters.")
      .matches(/^[A-Za-z]+$/, "First Name cannot contain special characters or numbers."),
    last_name: Yup.string().required("Last Name is required.")
      .min(3, "Last Name must be at least 3 characters.")
      .matches(/^[A-Za-z]+$/, "Last Name cannot contain special characters or numbers."),
    email: Yup.string().email("Email Id is invalid.").required("Email ID is required.")
      .matches(
        new RegExp(regexData.validate.email),
        "Email Id is invalid."
      ),
    mobile_number: Yup.string()
      .required("Mobile Number is required.")
      .matches(/^[0-9]+$/, "Mobile Number must contain only digits.")
      .min(10, "Mobile Number must be at least 10 digits.")
      .required("Mobile Number is required."),
    postal_code: Yup.string()
      .required("Postal Code is required.")
      .matches(/^[0-9]+$/, "Postal Code must contain only digits.")
      .min(6, "Postal Code must be at least 6 digits.")
      .required("Postal Code is required."),
    city: Yup.object()
      .nullable()
      .required("City is required."),
    franchise_location_type: Yup.string().required("Preferred Franchise Location Type is required."),
    business_type: Yup.string().required("Business Type is required."),
    reference_link: Yup.string().url("Invalid URL").nullable(),
    comment: Yup.string().required("Message is required."),
    order_image: Yup.mixed().nullable(),
  });
  const [isLoading, setIsLoading] = useState(false);

  const {
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(formSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      mobile_number: "",
      postal_code: "",
      city: null as any,
      franchise_location_type: "",
      business_type: "",
      reference_link: "",
      comment: "",
      order_image: null,
    },
  });
  const [city, setCity] = useState<any[] | undefined>(undefined);
  const [selectedCity, setSelectedCity] = useState<any>(null); // for selected district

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
  const onSubmit = async (values: any) => {
    setIsLoading(true);
    try {
      const payload = {
        ...values,
        city: values.city.passValue
      }
      const response = await axiosInstance.post("/v1/enquiry/partnership/post", payload);
      if (response.data.success) {
        reset();
        setIsLoading(false);
        toast.success(response.data.message);

      } else {
        toast.error(response.data.message);
        setIsLoading(false);

      }
    } catch (error) {
      console.error(error);
      setIsLoading(false);

    }
  };
  useEffect(() => {
    fetchCity();
  }, []);
  return (
    <div className="w-[836px]  bg-white backdrop-blur-sm rounded-xl shadow-2xl p-4 border border-white/20">
      <h2 className="text-2xl font-bold mb-2 text-gray-800">Let&apos;s Partner With Buildmart</h2>
      <p className="text-sm text-gray-600 mb-6">
        Partner with us to transform spaces and grow a successful business. We provide products, training, and marketing support so you can focus on growth.
      </p>

      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Grid Form */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <RHFInput
            control={control}
            name="first_name"
            label="First Name"
            placeholder="First Name"
            mandatory={true}
          />

          <RHFInput
            control={control}
            name="last_name"
            label="Last Name"
            placeholder="Last Name"
            mandatory={true}
          />

          <RHFInput
            control={control}
            name="email"
            label="Email ID"
            placeholder="Email ID"
            mandatory={true}
          />

          <RHFInput
            control={control}
            name="mobile_number"
            label="Mobile Number"
            placeholder="Mobile Number"
            mandatory={true}
          />

          <RHFInput
            control={control}
            name="postal_code"
            label="Postal Code"
            placeholder="Postal Code"
            mandatory={true}
          />

          <div>
            <RHFAutocomplete
              control={control}
              name="city"
              label="City"
              mandatory={true}
              placeholder="Select City"
              options={city ?? []}
              labelKey="city"
              valueKey="id"
              onChange={(selected: any) => setSelectedCity(selected?.id || null)}
            />
          </div>

          <Controller
            control={control}
            name="franchise_location_type"
            render={({ field, fieldState: { error } }: any) => (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Preferred Franchise Location Type<span className="text-red-500 ml-1">*</span>
                </label>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className={`w-full ${error ? "border-red-500" : ""}`}>
                    <SelectValue placeholder="Franchise Location Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="metro-city">Metro City</SelectItem>
                    <SelectItem value="tier-1-city">Tier 1 City</SelectItem>
                    <SelectItem value="tier-2-city">Tier 2 City</SelectItem>
                    <SelectItem value="tier-3-city">Tier 3 City</SelectItem>
                    <SelectItem value="town">Town</SelectItem>
                    <SelectItem value="village">Village</SelectItem>
                    <SelectItem value="industrial-area">Industrial Area</SelectItem>
                    <SelectItem value="commercial-district">Commercial District</SelectItem>
                  </SelectContent>
                </Select>
                {error && (
                  <p className="text-red-500 text-sm mt-1">{error.message}</p>
                )}
              </div>
            )}
          />

          <Controller
            control={control}
            name="business_type"
            render={({ field, fieldState: { error } }: any) => (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Business Type<span className="text-red-500 ml-1">*</span>
                </label>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className={`w-full ${error ? "border-red-500" : ""}`}>
                    <SelectValue placeholder="Business Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="retail-store">Retail Store</SelectItem>
                    <SelectItem value="showroom">Showroom</SelectItem>
                    <SelectItem value="distributor">Distributor</SelectItem>
                    <SelectItem value="wholesaler">Wholesaler</SelectItem>
                    <SelectItem value="contractor">Contractor</SelectItem>
                    <SelectItem value="interior-designer">Interior Designer</SelectItem>
                    <SelectItem value="architect">Architect</SelectItem>
                    <SelectItem value="builder">Builder</SelectItem>
                    <SelectItem value="existing-tile-business">Existing Tile Business</SelectItem>
                    <SelectItem value="new-business">New Business</SelectItem>
                    <SelectItem value="franchisee">Franchisee</SelectItem>
                    <SelectItem value="dealer">Dealer</SelectItem>
                  </SelectContent>
                </Select>
                {error && (
                  <p className="text-red-500 text-sm mt-1">{error.message}</p>
                )}
              </div>
            )}
          />
        </div>

        {/* Message Field */}
        <div className="mt-4">
          <RHFInput
            control={control}
            name="comment"
            label="Message"
            placeholder="Message"
            mandatory={true}
            multiline={true}
            rows={4}
          />
        </div>

        {/* Terms */}
        <p className="text-xs text-gray-500 mt-4 flex justify-center items-center">
          By continuing, I agree to the <span className="text-primary underline cursor-pointer hover:text-primary/90">Terms of Use</span> & <span className="text-primary underline cursor-pointer hover:text-primary/90">Privacy Policy</span>.
        </p>

        {/* Submit Button */}
        <Button
          type="submit"
          className="w-full mt-6 bg-primary cursor-pointer hover:bg-primary/90 text-white font-semibold py-3 rounded-lg transition-colors"
          disabled={isLoading}
        >
          {isLoading ? "SUBMITTING..." : "SUBMIT"}
        </Button>
      </form>
    </div>
  );
}
