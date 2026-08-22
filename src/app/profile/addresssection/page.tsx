"use client";
import { useEffect, useState } from "react";
import { Trash, PencilLine, Plus, MapPin, ArrowLeft, Heart, ShoppingCart } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose, } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useForm } from "react-hook-form";
import RHFInput from "@/components/hooks/RHFInput";
import axiosInstance from "@/config/service/axios";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { ProfileSkeleton } from "@/components/skeletons/ProfileSkeleton";
import regexData from "@/components/regex.json";
import { toast } from "react-toastify";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/store/hooks";
import { useRouter } from "next/navigation";

type Address = {
  id: number;
  label: string;
  address: string;
  district: string;
  gst: string;
  mobile_number: string;
  default: boolean;
  name?: string;
  email_address?: string;
  state?: string;
  pincode?: string;
  address_line_1?: string;
  address_line_2?: string;
  taluka?: string;
  buyingFor?: boolean;
};



export default function AddressPage() {

  const [isLoading, setIsLoading] = useState(false);

  const AddressSchema = yup.object({
    name: yup.string()
      .trim()
      .required("Full Name is required.")
      .min(2, "Full Name must be at least 2 characters.")
      .max(50, "Full Name must be at most 50 characters."),

    email_address: yup.string()
      .trim()
      .email("Email Id is invalid.")
      .matches(
        new RegExp(regexData.validate.email),
        "Email Id is invalid."
      )
      .required("Email ID is required."),

    mobile_number: yup.string()
      .trim()
      .required("Mobile Number is required.")
      .matches(/^[6-9]\d{9}$/, "Enter a valid 10-digit Mobile Number."),
    pincode: yup.string()
      .trim()
      .required("Pincode is required.")
      .matches(/^\d{6}$/, "Enter a valid 6-digit pincode"),

    address_line_1: yup.string()
      .trim()
      .required("Address Line 1 is required."),

    address_line_2: yup.string()
      .trim()
      .nullable()
      .notRequired(),
  });
  type FormData = yup.InferType<typeof AddressSchema>;



  const {
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { isValid, errors },
  } = useForm<any>({
    mode: "onChange",
    resolver: yupResolver(AddressSchema), // 👈 connect schema here
    defaultValues: {
      name: "",
      email_address: "",
      mobile_number: "",
      pincode: "",
      address_line_1: "",
      address_line_2: "",
    } as any
  });


  const [deliveryAddresses, setDeliveryAddresses] = useState<any[]>([]);
  const [billingAddresses, setBillingAddresses] = useState<any[]>([]);

  const fetchData = () => {
    setIsLoading(true)
    axiosInstance
      .get(`/v1/customer/address/get-all/`)
      .then((response) => {
        if (response.data.success) {
          const allAddresses = response.data.data.data || [];

          // Separate based on "type"
          const billing = allAddresses.filter(
            (item: any) => item.type?.toLowerCase() === "billing"
          );
          const shipping = allAddresses.filter(
            (item: any) => item.type?.toLowerCase() === "shipping"
          );

          setBillingAddresses(billing);
          setDeliveryAddresses(shipping);
          setIsLoading(false)
        } else {
          setIsLoading(false)
        }
      })
      .catch((error) => {
        console.error(error);
        setIsLoading(false)
      });
  };

  const addAddress = (data: any) => {
    setIsLoading(true)
    try {
      const payload = {
        ...data,
        type: activeSection
      }

      let url;
      if (editMode) {
        url = `/v1/customer/address/update-by-id/${selectedAddress?.id}`
      } else {
        url = `/v1/customer/address/add/`
      }

      axiosInstance
        .post(url, payload)
        .then((response) => {
          if (response.data.success) {
            fetchData();
            setOpenDialog(false);
            setIsLoading(false)
          }
        })
        .catch((error) => {
          setIsLoading(false);
          const response = error?.response?.data;

          if (response && response.success === false) {
            // Map server validation errors to form fields
            const serverErrors = response.data;
            if (serverErrors && typeof serverErrors === 'object') {
              Object.keys(serverErrors).forEach((field) => {
                const messages = serverErrors[field];
                const message = Array.isArray(messages) ? messages[0] : messages;

                setError(field as any, {
                  type: 'server',
                  message: message
                });
              });
            } else {
              // Fallback to general toast if no specific field errors
              toast.error(response.message || "Failed to update address");
            }
          } else {
            toast.error("An unexpected error occurred. Please try again.");
          }
        });
    }
    catch (error) {


    }

  };

  useEffect(() => {
    fetchData();
  }, []);
  const handleDefaultChange = (id: number, type: "shipping" | "billing") => {
    if (type === "shipping") {
      setDeliveryAddresses((prev) =>
        prev.map((a) => ({ ...a, default: a.id === id }))
      );
    } else {
      setBillingAddresses((prev) =>
        prev.map((a) => ({ ...a, default: a.id === id }))
      );
    }
  };

  const [openDialog, setOpenDialog] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [activeSection, setActiveSection] = useState<"shipping" | "billing">("shipping");


  const handleAddNew = (section: "shipping" | "billing") => {
    setEditMode(false);
    setActiveSection(section);
    reset();
    setOpenDialog(true);
  };

  const handleEdit = (addr: Address, section: "shipping" | "billing") => {
    setEditMode(true);
    setSelectedAddress(addr);
    setActiveSection(section);
    // Set form values from the address data
    Object.keys(addr).forEach(key => {
      const formKey = key as keyof FormData;
      const addressKey = key as keyof Address;
      if (formKey in addr) {
        setValue(formKey, addr[addressKey] as FormData[keyof FormData]);
      }
    });
    setOpenDialog(true);
  };

  const handleDelete = (addr: Address, section: "shipping" | "billing") => {
    setSelectedAddress(addr);
    setActiveSection(section);
    setDeleteConfirm(true);
  };




  const handleConfirmDelete = () => {
    try {
      setIsLoading(true)
      axiosInstance
        .delete(`/v1/customer/address/delete-by-id/${selectedAddress?.id}`)
        .then((response) => {
          if (response.data.success) {
            fetchData();
            setDeleteConfirm(false);
            setIsLoading(false)
          }
        })
        .catch((error) => {
          console.error(error);
          setIsLoading(false)
        });
    }
    catch (error) {
      console.error(error);
    }
  };

  const wishlistCount = useAppSelector((state) => state.wishlistcount?.count || 0);
  const cartItems = useAppSelector((state) => state.cartlist?.data || []);
  const router = useRouter();

  return (
    <>
      {isLoading && <ProfileSkeleton />}

      <div >
        {/* Delivery Address Section */}
        <section className="bg-white relative w-full p-5 mb-4 rounded-lg">

          <div className="flex justify-between items-center mb-5">
            <h2 className="text-lg text-mono font-semibold ">Delivery Address </h2>
            <button onClick={() => handleAddNew("shipping")} className="flex cursor-pointer text-sans items-center gap-2 text-sm border border-primary text-primary px-3 py-2 rounded-md hover:bg-primary/90 hover:text-white transition">
              <Plus size={16} />
              Add New Address
            </button>
          </div>

          <div className="space-y-3 h-fit overflow-y-scroll no-scrollbar">
            {deliveryAddresses.length > 0 ? (
              deliveryAddresses.map((addr, index) => (
                <div
                  key={addr.id}
                  className={cn(
                    "flex justify-between items-start p-4 mb-4 border rounded-xl transition-all duration-300 group hover:shadow-md cursor-pointer",
                    addr.default ? "border-primary/30 bg-primary/5 shadow-sm" : "border-gray-100 bg-white shadow-sm"
                  )}
                  onClick={() => handleDefaultChange(addr.id, "shipping")}
                >
                  <div className="flex gap-3 justify-contain-center">
                    <input
                      type="radio"
                      checked={!!addr.default}
                      onChange={() => handleDefaultChange(addr.id, "shipping")}
                      name="shipping"
                      className="w-4 h-4 mt-0 accent-primary border border-primary focus:ring-2 focus:ring-primary"
                    />

                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-bold text-[#1F2A37] text-lg leading-tight">
                          {addr.name || `Address ${index + 1}`}
                        </span>
                        {addr.default && (
                          <span className="text-[10px] font-black uppercase tracking-wider bg-primary text-white px-2.5 py-1 rounded-full shadow-sm">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-mono text-muted-foreground">{addr.address_line_1} ,{addr.address_line_2}</p>
                      <p className="text-sm text-mono   text-muted-foreground">{addr.taluka},{addr.district},{addr.state},{addr.pincode}</p>
                      <p className="text-sm text-mono  text-muted-foreground">GST No. {addr.gst}</p>
                      <p className="text-sm text-mono  text-muted-foreground">+91-{addr.mobile_number}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button onClick={() => handleEdit(addr, "shipping")} className="cursor-pointer text-[#64748b] hover:text-primary transition-colors">
                      <PencilLine size={20} strokeWidth={1.5} />
                    </button>
                    <button onClick={() => handleDelete(addr, "shipping")} className="cursor-pointer text-[#64748b] hover:text-red-500 transition-colors">
                      <Trash size={20} strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-10">
                <MapPin className="h-12 w-12 text-gray-300 mb-2" />
                <p className="text-gray-500 font-mono">No delivery address found</p>
              </div>
            )}
          </div>
        </section>

        {/* Billing Address Section */}
        <section className="bg-white relative w-full p-5 rounded-lg">

          <div className="flex justify-between items-center mb-5">
            <h2 className="text-lg text-mono font-semibold ">Billing Address</h2>
            <button onClick={() => handleAddNew("billing")} className="flex text-sans cursor-pointer items-center gap-2 text-sm border border-primary text-primary px-3 py-2 rounded-md hover:bg-primary/90 hover:text-white transition">
              <Plus size={16} />
              Add New Address
            </button>
          </div>
          {/* Divider */}
          {/* <div className="w-full border-t border-border-border mb-8" /> */}
          <div className="space-y-3 h-[320px] overflow-y-scroll no-scrollbar">
            {billingAddresses.length > 0 ? (
              billingAddresses.map((addr, index) => (
                <div
                  key={addr.id}
                  className={cn(
                    "flex justify-between items-start p-4 mb-4 border rounded-xl transition-all duration-300 group hover:shadow-md cursor-pointer",
                    addr.default ? "border-primary/30 bg-primary/5 shadow-sm" : "border-gray-100 bg-white shadow-sm"
                  )}
                  onClick={() => handleDefaultChange(addr.id, "billing")}
                >
                  <div className="flex gap-3 justify-contain-center">
                    <input
                      type="radio"
                      checked={!!addr.default}
                      onChange={() => handleDefaultChange(addr.id, "billing")}
                      name="billing"
                      className="w-4 h-4 mt-0 accent-primary border border-primary focus:ring-2 focus:ring-primary"
                    />

                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-bold text-[#1F2A37] text-lg leading-tight">{addr.name || `Address ${index + 1}`}</span>
                        {addr.default && (
                          <span className="text-[10px] font-black uppercase tracking-wider bg-primary text-white px-2.5 py-1 rounded-full shadow-sm">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-mono text-muted-foreground">{addr.address_line_1} ,{addr.address_line_2}</p>
                      <p className="text-sm text-mono   text-muted-foreground">{addr.taluka},{addr.district},{addr.state},{addr.pincode}</p>
                      <p className="text-sm text-mono  text-muted-foreground">GST No. {addr.gst}</p>
                      <p className="text-sm text-mono  text-muted-foreground">+91-{addr.mobile_number}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button onClick={() => handleEdit(addr, "billing")} className="cursor-pointer text-[#64748b] hover:text-primary transition-colors">
                      <PencilLine size={20} strokeWidth={1.5} />
                    </button>
                    <button onClick={() => handleDelete(addr, "billing")} className="cursor-pointer text-[#64748b] hover:text-red-500 transition-colors">
                      <Trash size={20} strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-10">
                <MapPin className="h-12 w-12 text-gray-300 mb-2" />
                <p className="text-gray-500 font-mono">No billing address found</p>
              </div>
            )}
          </div>
        </section>

        {/* ADD / EDIT DIALOG */}
        <Dialog open={openDialog} onOpenChange={setOpenDialog}>
          <DialogContent className=" max-w-3xl sm:max-w-3xl w-full m-0 p-6 rounded-xl border-none bg-white  h-[500px] overflow-y-auto">
            <form id="addressForm"
              onSubmit={handleSubmit(addAddress)}
              className="space-y-6"
            >
              {/* Header */}
              <DialogHeader className="border-b pb-4">
                <div className="flex items-center justify-between">
                  <DialogTitle className="text-lg font-semibold">
                    {editMode
                      ? `Edit ${selectedAddress?.label || "Address"}`
                      : `Add New ${activeSection === "shipping" ? "Delivery" : "Billing"} Address`}
                  </DialogTitle>

                </div>
              </DialogHeader>

              {/* Form */}
              <div className="px-0 py-0 space-y-4 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <RHFInput
                    control={control}
                    name="name"
                    label="Full Name"
                    placeholder="Enter Full Name"
                    mandatory={true}
                  />

                  <RHFInput
                    control={control}
                    name="email_address"
                    label="Email ID"
                    placeholder="Enter Email ID"
                    mandatory={true}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <RHFInput
                    control={control}
                    name="mobile_number"
                    label="Mobile Number"
                    placeholder="Enter Mobile Number"
                    mandatory={true}
                  />

                  <RHFInput
                    control={control}
                    name="pincode"
                    label="Postal Code"
                    placeholder="Enter Postal Code"
                    mandatory={true}
                  />
                </div>

                <RHFInput
                  control={control}
                  name="address_line_1"
                  label="Society Address"
                  multiline
                  placeholder="Enter Society Address"
                  mandatory={true}
                />

                <RHFInput
                  control={control}
                  name="address_line_2"
                  label="Local Address"
                  multiline
                  placeholder="Enter Local Address"
                  mandatory={true}
                />

                {/* Landmark */}
                {/* <div className="grid grid-cols-3 items-center gap-4">
            <label className="font-medium text-gray-700">Landmark (Optional)</label>
            <div className="col-span-2">
                <RHFInput
                control={control}
                name="taluka"
                label=""
                placeholder="Landmark"
                mandatory={false}
                />
            </div>
            </div> */}

                {/* City */}
                {/* <div className="grid grid-cols-3 items-center gap-4">
            <label className="font-medium text-gray-700">City <span className="text-red-500">*</span></label>
            <div className="col-span-2">
                <RHFInput
                control={control}
                name="district"
                label=""
                placeholder="City"
                mandatory={true}
                />
            </div>
            </div> */}

                {/* State */}
                {/* <div className="grid grid-cols-3 items-center gap-4">
            <label className="font-medium text-gray-700">State <span className="text-red-500">*</span></label>
            <div className="col-span-2">
                <RHFInput
                control={control}
                name="state"
                label=""
                placeholder="State"
                mandatory={true}
                />
            </div>
            </div> */}

                {/* Checkboxes */}
                <div className="grid grid-cols-3 gap-4">
                  <div />
                  {/* <div className="col-span-2 space-y-3">
                <div className="flex items-center gap-2">
                <input
                    type="checkbox"
                    {...register("default")}
                    className="accent-orange-500 w-4 h-4"
                />
                <label className="text-gray-700 text-sm font-medium">
                    Set as Default Address
                </label>
                </div>

                <div className="flex items-center gap-2">
                <input
                    type="checkbox"
                    {...register("buyingFor")}
                    className="accent-orange-500 w-4 h-4"
                />
                <label className="text-gray-700 text-sm font-medium">
                    Buying For Your Address
                </label>
                </div>
            </div> */}
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-4 border-t px-8 py-4">
                <DialogClose asChild>
                  <Button type="button" variant="outline" className="cursor-pointer w-32">
                    Cancel
                  </Button>
                </DialogClose>
                <Button
                  // disabled={!isValid}
                  type="submit" form="addressForm"
                  className="w-40 bg-primary cursor-pointer hover:bg-primary/90 text-white font-medium"
                >
                  {editMode ? "Edit Address" : "Save Address"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* DELETE CONFIRMATION DIALOG */}
        <Dialog open={deleteConfirm} onOpenChange={setDeleteConfirm}>
          <DialogContent className="p-6 rounded-xl border-none bg-white max-w-md w-[92%] sm:w-full shadow-2xl">
            <DialogHeader className="border-b pb-4">
              <div className="flex items-center justify-between">
                <DialogTitle>Delete {activeSection === "shipping" ? "Delivery" : "Billing"} Address</DialogTitle>

              </div>
            </DialogHeader>
            <p className="text-sm font-semibold text-muted-foreground text-mono mt-2">
              Are you sure you want to delete this shipping address?
            </p>
            <DialogFooter className="flex flex-col sm:flex-row gap-3 mt-6">
              <DialogClose asChild>
                <Button type="button" variant="outline" className="w-full cursor-pointer sm:w-1/2">
                  Cancel
                </Button>
              </DialogClose>
              <Button
                variant="destructive"
                className="w-full sm:w-1/2 bg-primary hover:bg-primary/90 cursor-pointer text-white font-medium"
                onClick={handleConfirmDelete}
              >
                Yes, Delete
              </Button>
            </DialogFooter>

          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
