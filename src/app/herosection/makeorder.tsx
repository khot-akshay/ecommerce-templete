"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";

import { Button } from "@/components/ui/button";

import PageSkeleton from "@/components/skeletons/PageSkeleton";
import { useEffect, useState } from "react";
import axiosInstance from "@/config/service/axios";
import { toast } from "react-toastify";
import RHFAutocomplete from "@/components/hooks/RHFAutocomplete";
import RHFInput from "@/components/hooks/RHFInput";
import RHFDropZone from "@/components/hooks/RHFDropZone";
import regexData from "@/components/regex.json";

// ✅ Yup Validation Schema
const formSchema = Yup.object().shape({
  first_name: Yup.string().required("First Name is required."),
  last_name: Yup.string().required("Last Name is required."),
  email: Yup.string().email("Email Id is invalid.").required("Email ID is required.")
   .matches(
        new RegExp(regexData.validate.email),
        "Email Id is invalid."
      ),
  mobile_number: Yup.string()
    .matches(/^[0-9]+$/, "Mobile Number must contain only digits.")
    .min(10, "Mobile Number must be at least 10 digits.")
    .required("Mobile Number is required."),
 city: Yup
      .object()
      .nullable()
      .required("City is required."),  
  reference_link: Yup.string().url("Invalid URL").nullable(),
  comment: Yup.string().required("Message is required."),
  order_image: Yup.mixed().nullable(),
});
type MakeToOrderFormProps = {
  openDialog: () => void;
};

export const MakeToOrderForm: React.FC<MakeToOrderFormProps> = ({
  openDialog,
}) => {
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
      city: undefined,
      reference_link: "",
      comment: "",
      order_image: null,
    },
  });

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
  const onSubmit = async (values: any) => {
    setIsLoading(true);
    try {
      const response = await axiosInstance.post("/v1/enquiry/order/post", values);
      if (response.data.success) {
        reset();
        setIsLoading(false);
        toast.success(response.data.message);
        openDialog();

      } else {
        toast.error(response.data.message);
        setIsLoading(false);
        openDialog();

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
    <>
      {isLoading && <PageSkeleton />}

      <div className="mx-auto max-w-5xl pr-5 pl-5 bg-white rounded-xl shadow-sm">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* First / Last Name */}
          <div className="grid md:grid-cols-2 gap-4">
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
          </div>

          {/* Email / Mobile */}
          <div className="grid md:grid-cols-2 gap-4">
            <RHFInput
              control={control}
              name="email"
              label="Email ID"
              placeholder="Email"
              mandatory={true}
            />

            <RHFInput
              control={control}
              name="mobile_number"
              label="Mobile Number"
              placeholder="Mobile Number"
              mandatory={true}
            />
          </div>

          {/* City / Reference Link */}
          <div className="grid md:grid-cols-2 gap-4">
            <RHFAutocomplete
              control={control}
              name="city"
              label="City"
              mandatory={true}
              placeholder="Select City"
              options={city ?? []}
              labelKey="district"
              valueKey="district"
              onChange={(selected: any) => setSelectedCity(selected?.district || null)}
            />

            <RHFInput
              control={control}
              name="reference_link"
              label="Reference Link"
              placeholder="Reference Link"
              mandatory={false}
            />
          </div>

          {/* Message */}
          <RHFInput
            control={control}
            name="comment"
            label="Message"
            placeholder="Message"
            multiline={true}
            rows={4}
            mandatory={true}
          />

          {/* File Upload */}
          <RHFDropZone
            control={control}
            name="order_image"
            type="image"
            onFileDrop={(name, files) => console.log(name, files)}
          />

          {/* Buttons */}
          <div className="flex justify-end gap-3 pt-4 pb-6">
            <Button
              variant="outline"
              type="button"
              onClick={() => reset()}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-primary cursor-pointer hover:bg-primary/90"
            >
              Send Request
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
