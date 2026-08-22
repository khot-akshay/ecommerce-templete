"use client";


import { useEffect, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Info } from "lucide-react";
import { useForm } from "react-hook-form";
import type { Control, UseFormSetError } from "react-hook-form";
import RHFInput from "@/components/hooks/RHFInput";
import SavedAddressList from "../addressSection/page";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose, } from "@/components/ui/dialog";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import axiosInstance from "@/config/service/axios";
import CartSkeleton from "@/components/skeletons/CartSkeleton";
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import { toast } from "react-toastify";
import regexData from "@/components/regex.json";


type ApiAddress = {
    id: number;
    label?: string;
    address?: string;
    district?: string;
    gst?: string;
    mobile_number?: string;
    default?: boolean;
    name?: string;
    email_address?: string;
    state?: string;
    pincode?: string;
    address_line_1?: string;
    address_line_2?: string;
    taluka?: string;
    type?: "shipping" | "billing";
};

type ListAddress = {
    id: number;
    label: string;
    address: string;
    city: string;
    gst: string;
    phone: string;
    default: boolean;
    _original?: ApiAddress;
};

export default function AddressPage() {

    const router = useRouter();

    // ---------- STATE ----------
    const instructions = [
        "Unloading at delivery site to be arranged by customer.",
        "Please check all products before installation begins.",
        "No address changes allowed after order confirmation.",
        "Customer responsible for site access and clearance.",
        "Delivery team will not move items beyond ground floor.",
        "Damaged items must be reported immediately upon delivery.",
        "Installation delays due to site issues are customer responsibility.",
    ];
    const [billingSame, setBillingSame] = useState(true);
    // react-hook-form for RHFInput usage
    const AddressSchema = yup.object({
        name: yup.string().trim().required("Full Name is required.").min(3, "Full Name must be at least 3 characters")
            .matches(/^[A-Za-z]+$/, "Full Name cannot contain special characters or numbers."),
        email_address: yup.string().trim().email("Email Id is invalid.").required("Email is required.")
            .matches(
                new RegExp(regexData.validate.email),
                "Email Id is invalid."
            ),
        mobile_number: yup
            .string()
            .trim()
            .required("Mobile Number is required.")
            .matches(/^[6-9]\d{9}$/i, "Enter a valid 10-digit Mobile Number"),
        pincode: yup.string().trim().required("Pincode is required.").matches(/^\d{6}$/i, "Enter a valid 6-digit pincode"),
        address_line_1: yup.string().trim().required("Address Line 1 is required."),
        address_line_2: yup.string().trim().nullable().default("").notRequired(),
        // city: yup.string().trim().nullable().notRequired(),
        // state: yup.string().trim().nullable().notRequired(),
        // landmark: yup.string().trim().nullable().notRequired(),
        // default: yup.boolean().default(false),
    });
    type FormData = yup.InferType<typeof AddressSchema>;

    const createDefaultAddressValues = (): FormData => ({
        name: "",
        email_address: "",
        mobile_number: "",
        pincode: "",
        address_line_1: "",
        address_line_2: "",
    });

    const {
        control,
        handleSubmit,
        reset,
        setValue,
        setError,
        formState: { isValid },
    } = useForm<FormData>({
        mode: "onChange",
        resolver: yupResolver(AddressSchema) as unknown as any,
        defaultValues: createDefaultAddressValues(),
    });

    const {
        control: deliveryControl,
        trigger: triggerDelivery,
        reset: resetDelivery,
        getValues: getDeliveryValues,
        setError: setDeliveryError,
        formState: { isValid: isDeliveryValid },
    } = useForm<FormData>({
        mode: "onChange",
        resolver: yupResolver(AddressSchema) as unknown as any,
        defaultValues: createDefaultAddressValues(),
    });

    const {
        control: billingControl,
        trigger: triggerBilling,
        reset: resetBilling,
        getValues: getBillingValues,
        setError: setBillingError,
        formState: { isValid: isBillingValid },
    } = useForm<FormData>({
        mode: "onChange",
        resolver: yupResolver(AddressSchema) as unknown as any,
        defaultValues: createDefaultAddressValues(),
    });

    const [openDialog, setOpenDialog] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState(false);
    const [selectedAddress, setSelectedAddress] = useState<ApiAddress | null>(null);
    const [activeSection, setActiveSection] = useState<"delivery" | "billing">("delivery");

    const [isLoading, setIsLoading] = useState(false);
    const [deliveryAddresses, setDeliveryAddresses] = useState<ApiAddress[]>([]);
    const [billingAddresses, setBillingAddresses] = useState<ApiAddress[]>([]);
    const [selectedDeliveryAddressId, setSelectedDeliveryAddressId] = useState<number | null>(null);
    const [selectedBillingAddressId, setSelectedBillingAddressId] = useState<number | null>(null);

    const applyServerValidationErrors = (
        error: any,
        setters: UseFormSetError<FormData> | UseFormSetError<FormData>[],
        fallbackMessage: string
    ) => {
        const setterList = (Array.isArray(setters) ? setters : [setters]).filter(
            (fn): fn is UseFormSetError<FormData> => Boolean(fn)
        );

        let handled = false;

        if (setterList.length) {
            const fieldErrors = error?.response?.data?.data;
            if (fieldErrors && typeof fieldErrors === "object" && !Array.isArray(fieldErrors)) {
                Object.entries(fieldErrors).forEach(([fieldName, messages]) => {
                    const message = Array.isArray(messages) ? messages[0] : messages;
                    if (typeof message === "string" && message.trim()) {
                        setterList.forEach((setErr) => {
                            setErr(fieldName as keyof FormData, {
                                type: "server",
                                message,
                            });
                        });
                        handled = true;
                    }
                });
            }
        }

        if (!handled) {
            toast.error(error?.response?.data?.message || fallbackMessage);
        }

        return handled;
    };

    const getSettersForRequest = (error: any): UseFormSetError<FormData>[] => {
        const payloadRaw = error?.config?.data;
        if (payloadRaw) {
            try {
                const parsedPayload = typeof payloadRaw === "string" ? JSON.parse(payloadRaw) : payloadRaw;
                if (parsedPayload?.type === "billing") {
                    return [setBillingError];
                }
                if (parsedPayload?.type === "shipping") {
                    return [setDeliveryError];
                }
            } catch {
                // ignore JSON parse errors and fallback below
            }
        }

        const fallbackSetters: UseFormSetError<FormData>[] = [setDeliveryError];
        if (!billingSame) {
            fallbackSetters.push(setBillingError);
        }
        return fallbackSetters;
    };

    const handleDefaultChange = (id: number, type: "delivery" | "billing") => {
        if (type === "delivery") {
            setDeliveryAddresses((prev) => prev.map((a) => ({ ...a, default: a.id === id })));
            setSelectedDeliveryAddressId(id);
        } else {
            setBillingAddresses((prev) => prev.map((a) => ({ ...a, default: a.id === id })));
            setSelectedBillingAddressId(id);
        }
    };
    const handleAddNew = (section: "delivery" | "billing") => {
        setEditMode(false);
        setActiveSection(section);
        reset();
        setOpenDialog(true);
    };

    const handleEdit = (addr: ListAddress, section: "delivery" | "billing") => {
        setEditMode(true);
        const original = (addr as any)._original as ApiAddress | undefined;
        setSelectedAddress(original || (addr as unknown as ApiAddress));
        setActiveSection(section);
        // Set form values from the address data
        const source = original || (addr as unknown as ApiAddress);
        const map: Partial<FormData> = {
            name: (source.name as string) || "",
            email_address: (source.email_address as string) || "",
            mobile_number: (source.mobile_number as string) || "",
            pincode: (source.pincode as string) || "",
            address_line_1: (source.address_line_1 as string) || "",
            address_line_2: (source.address_line_2 as string | null) || "",
        };
        (Object.keys(map) as (keyof FormData)[]).forEach((k) => setValue(k, map[k]!));
        setOpenDialog(true);
    };

    const handleDelete = (addr: ListAddress, section: "delivery" | "billing") => {
        const original = (addr as any)._original as ApiAddress | undefined;
        setSelectedAddress(original || (addr as unknown as ApiAddress));
        setActiveSection(section);
        setDeleteConfirm(true);
    };

    const handleSave = (data: FormData) => {
        setIsLoading(true);
        const payload: ApiAddress = {
            ...data,
            type: activeSection === "delivery" ? "shipping" : "billing",
        } as unknown as ApiAddress;

        const url = editMode
            ? `/v1/customer/address/update-by-id/${selectedAddress?.id}`
            : `/v1/customer/address/add/`;

        axiosInstance
            .post(url, payload)
            .then((response) => {
                if (response.data.success) {
                    toast.success(response.data.message || "Address saved successfully");
                    fetchData();
                    setOpenDialog(false);
                }
            })
            .catch((error) => {
                console.error(error);
                applyServerValidationErrors(error, setError, "Failed to save address. Please try again.");
            })
            .finally(() => setIsLoading(false));
    };

    const handleSaveAllDetails = async (deliveryData: FormData, billingData?: FormData) => {
        try {
            setIsLoading(true);

            const normalizePayload = (data: FormData) => ({
                ...data,
                address_line_2: data.address_line_2 ?? "",
            });

            const requests = [
                axiosInstance.post(`/v1/customer/address/add/`, {
                    ...normalizePayload(deliveryData),
                    type: "shipping",
                }),
            ];

            if (!billingSame && billingData) {
                requests.push(
                    axiosInstance.post(`/v1/customer/address/add/`, {
                        ...normalizePayload(billingData),
                        type: "billing",
                    })
                );
            }

            await Promise.all(requests);
            toast.success("Address details saved successfully");
            fetchData();
            resetDelivery(createDefaultAddressValues());
            resetBilling(createDefaultAddressValues());
            reset(createDefaultAddressValues());
            setBillingSame(true);
        } catch (error: any) {
            console.error("Failed to save address details:", error);
            applyServerValidationErrors(error, getSettersForRequest(error), "Failed to save address details. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleInlineSave = async () => {
        const deliveryValid = await triggerDelivery();
        if (!deliveryValid) {
            return;
        }

        const deliveryData = getDeliveryValues();
        let billingData: FormData | undefined;

        if (!billingSame) {
            const billingValid = await triggerBilling();
            if (!billingValid) {
                return;
            }
            billingData = getBillingValues();
        }

        await handleSaveAllDetails(deliveryData, billingData);
    };

    const handleConfirmDelete = () => {
        if (!selectedAddress?.id) return;
        setIsLoading(true);
        axiosInstance
            .delete(`/v1/customer/address/delete-by-id/${selectedAddress.id}`)
            .then((response) => {
                if (response.data.success) {
                    toast.success(response.data.message || "Address deleted successfully");
                    fetchData();
                    setDeleteConfirm(false);
                }
            })
            .catch((error) => {
                console.error(error);
            })
            .finally(() => setIsLoading(false));
    };


    // ---------- ORDER DATA ----------
    const [orderSummary, setOrderSummary] = useState<{ id: number; name: string; qty: number; image: string }[]>([]);
    const [pricing, setPricing] = useState({
        totalWeight: "1,100 kg",
        totalMRP: 0,
        discount: 0,
        cgst: 0,
        sgst: 0,
        coupon: 0,
        delivery: 0,
        subtotal: 0,
        promoDiscount: 0,
        finalAmount: 0,
        is_promo_code: false,
        promo_id: null as number | null,
        promo_code: null as { promocode: string;[key: string]: any } | null,
    });

    const mapAddressForStorage = (addr?: ApiAddress | null) => {
        if (!addr) return null;
        return {
            id: addr.id,
            name: addr.name || "",
            email: addr.email_address || "",
            phone: addr.mobile_number || "",
            addressLine1: addr.address_line_1 || "",
            addressLine2: addr.address_line_2 || "",
            district: addr.district || "",
            taluka: addr.taluka || "",
            state: addr.state || "",
            pincode: addr.pincode || "",
            gst: addr.gst || "",
            label: addr.label || "",
            type: addr.type || "",
            default: !!addr.default,
        };
    };

    const parseNumber = (value: unknown): number => {
        if (typeof value === "number" && Number.isFinite(value)) return value;
        if (typeof value === "string") {
            const parsed = parseFloat(value);
            return Number.isFinite(parsed) ? parsed : 0;
        }
        return 0;
    };

    // ---------- HANDLERS ----------
    // no-op: inline form state is handled by react-hook-form

    const handleBillingSameToggle = (checked: boolean | "indeterminate") => {
        const isSame = !!checked && checked !== "indeterminate";
        setBillingSame(isSame);
        if (isSame) {
            const deliveryValues = getDeliveryValues();
            resetBilling(deliveryValues);
        }
    };

    // ---------- PLACE ORDER HANDLER ----------
    const handlePlaceOrder = async () => {
        try {
            // Validate that delivery address is selected
            if (!selectedDeliveryAddressId) {
                toast.error("Please select a delivery address");
                return;
            }

            // Validate billing address if not same as shipping
            if (!billingSame && !selectedBillingAddressId) {
                toast.error("Please select a billing address");
                return;
            }

            // Get checkout data from localStorage
            const checkoutDataStr = localStorage.getItem("checkoutData");
            if (!checkoutDataStr) {
                toast.error("Order data not found. Please go back to cart.");
                return;
            }

            const checkoutData = JSON.parse(checkoutDataStr);

            // Build product_list from checkoutData.products
            const productList: { id: number; quantity: number }[] = [];
            if (checkoutData.products && Array.isArray(checkoutData.products)) {
                checkoutData.products.forEach((product: any) => {
                    if (product.id && product.quantity) {
                        productList.push({
                            id: product.id,
                            quantity: product.quantity,
                        });
                    }
                });
            }

            if (productList.length === 0) {
                toast.error("No products found in order. Please go back to cart.");
                return;
            }

            // Build payload
            const payloadValue = {
                product_list: productList,
                address: selectedDeliveryAddressId,
                billing: billingSame ? selectedDeliveryAddressId : selectedBillingAddressId,
                type: "delivery",
                is_billing_ship: billingSame, // true if billing same as shipping
            };

            setIsLoading(true);

            // Call place-order API
            const response = await axiosInstance.post(`/v1/orders/place-order`, payloadValue);

            if (response.data.success) {
                const responseData = response.data.data || {};
                const deliveryAddress = deliveryAddresses.find((a) => a.id === selectedDeliveryAddressId) || null;
                const billingAddress = billingSame
                    ? deliveryAddress
                    : billingAddresses.find((a) => a.id === selectedBillingAddressId) || null;

                const paymentPageData = {
                    orderSummary,
                    addresses: {
                        delivery: mapAddressForStorage(deliveryAddress),
                        billing: mapAddressForStorage(billingAddress),
                        billingSame,
                    },
                    pricing: {
                        totalWeight: responseData.total_weight ?? pricing.totalWeight,
                        totalMRP: parseNumber(responseData.total_mrp ?? responseData.totalMRP),
                        discount: parseNumber(responseData.discount),
                        cgst: parseNumber(responseData.cgst),
                        sgst: parseNumber(responseData.sgst),
                        promoDiscount: parseNumber(responseData.promoDiscount ?? responseData.promo_discount),
                        shipping: parseNumber(responseData.shipping),
                        subtotal: parseNumber(responseData.subTotal ?? responseData.subtotal ?? pricing.subtotal),
                        totalTax: parseNumber(responseData.totalTax ?? responseData.total_tax),
                        finalAmount: parseNumber(responseData.totalAmount ?? responseData.finalAmount ?? pricing.finalAmount),
                    },
                    paymentDetails: responseData.payment_details || null,
                    raw: responseData,
                };

                try {
                    localStorage.setItem("orderConfirmationData", JSON.stringify(paymentPageData));
                } catch (storageError) {
                    console.error("Failed to store order confirmation data:", storageError);
                }

                toast.success(response.data.message || "Order placed successfully!");
                // Navigate to payment page on success
                router.push("/carts/payment");
            } else {
                toast.error(response.data.message || "Failed to place order");
            }
        } catch (error: any) {
            console.error("Place order API failed:", error);
            toast.error(error?.response?.data?.message || "Failed to place order. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    // ---------- DATA ----------
    const fetchData = () => {
        setIsLoading(true);
        axiosInstance
            .get(`/v1/customer/address/get-all/`)
            .then((response) => {
                if (response.data.success) {
                    const all: ApiAddress[] = response.data.data.data || [];
                    const billing = all.filter((a) => a.type?.toLowerCase() === "billing");
                    const shipping = all.filter((a) => a.type?.toLowerCase() === "shipping");
                    setBillingAddresses(billing);
                    setDeliveryAddresses(shipping);

                    // Set selected delivery address ID (default one or first one)
                    const defaultDelivery = shipping.find((a) => a.default) || shipping[0];
                    if (defaultDelivery) {
                        setSelectedDeliveryAddressId(defaultDelivery.id);
                    }

                    // Set selected billing address ID (default one or first one)
                    const defaultBilling = billing.find((a) => a.default) || billing[0];
                    if (defaultBilling) {
                        setSelectedBillingAddressId(defaultBilling.id);
                    }
                }
            })
            .catch((error) => {
                console.error(error);
                toast.error("Failed to fetch addresses. Please try again.");
            })
            .finally(() => setIsLoading(false));
    };

    useEffect(() => {
        fetchData();

        // Load checkout data from localStorage
        try {
            const checkoutDataStr = localStorage.getItem("checkoutData");
            if (checkoutDataStr) {
                const checkoutData = JSON.parse(checkoutDataStr);

                // Set product details for order summary
                if (checkoutData.products && Array.isArray(checkoutData.products)) {
                    setOrderSummary(
                        checkoutData.products.map((p: any) => ({
                            id: p.id,
                            name: p.name || "Product",
                            qty: p.quantity || 1,
                            image: p.primary_image || p.image || "/placeholder.png",
                        }))
                    );
                }

                // Set pricing details from checkout API response
                if (checkoutData.pricing) {
                    const subtotal = checkoutData.pricing.subtotal || 0;
                    const baseAmount = subtotal / 1.18;
                    const cgst = Math.round(baseAmount * 0.09);
                    const sgst = Math.round(baseAmount * 0.09);

                    setPricing((prev) => ({
                        ...prev,
                        totalMRP: subtotal,
                        subtotal: subtotal,
                        promoDiscount: checkoutData.pricing.promoDiscount || 0,
                        coupon: checkoutData.pricing.promoDiscount || 0,
                        finalAmount: checkoutData.pricing.finalAmount || 0,
                        cgst,
                        sgst,
                        is_promo_code: checkoutData.pricing.is_promo_code || false,
                        promo_id: checkoutData.pricing.promo_id || null,
                        promo_code: checkoutData.pricing.promo_code || null,
                    }));
                }
            }
        } catch (error) {
            console.error("Error loading checkout data:", error);
        }
    }, []);

    // ---------- HELPER COMPONENTS ----------
    const AddressFields = ({ formControl }: { formControl: Control<FormData> }) => (
        <div className="grid md:grid-cols-2 gap-4">
            <div>
                <RHFInput control={formControl} name="name" label="Full Name" placeholder="Full Name" />
            </div>
            <div>
                <RHFInput control={formControl} name="email_address" label="Email ID" placeholder="Email" />
            </div>
            <div>
                <RHFInput control={formControl} name="mobile_number" label="Mobile Number" placeholder="Mobile" />
            </div>
            <div>
                <RHFInput control={formControl} name="address_line_1" label="Society Address" placeholder="Society Address" />
            </div>
            <div>
                <RHFInput control={formControl} name="address_line_2" label="Local Address" placeholder="Local Address" />
            </div>
            {/* <div>
                <RHFInput control={control} name={`${type}.landmark`} label="Landmark (Optional)" placeholder="Landmark (Optional)" mandatory={false} />
            </div> */}
            <div>
                <RHFInput control={formControl} name="pincode" label="Postal Code" placeholder="Postal Code" />
            </div>
            {/* <div>
                <RHFInput control={control} name={`city`} label="City" placeholder="City" />
            </div> */}
            {/* <div className="md:col-span-2">
                <RHFInput control={control} name={`state`} label="State" placeholder="State" />
            </div> */}
        </div>
    );



    // ---------- RENDER ----------
    return (
        <>
            {isLoading && <CartSkeleton />}
            {!isLoading && (
              <>
            <section className="w-full bg-gray-50 relative pb-32 md:pb-0 lg:py-4 md:px-5 lg:px-20">
                {/* Mobile Header */}
                <div className="lg:hidden flex px-6 py-5 border-b border-gray-50 items-center justify-between sticky top-0 bg-white z-[30]">
                    <div className="flex items-center gap-3">
                        <button onClick={() => router.back()} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                            <ArrowLeft size={18} className="text-gray-900" />
                        </button>
                        <h2
                            style={{ fontFamily: 'Pangram', fontWeight: 500, fontSize: '18px', lineHeight: '155%', color: '#1F2A37', verticalAlign: 'middle' }}
                        >
                            Select Address
                        </h2>
                    </div>
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Steps 2/5</span>
                </div>

                <div className="lg:max-w-[1440px] mx-auto p-4 md:p-0">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        {/* LEFT SIDE FORM */}
                        {deliveryAddresses.length === 0 && billingAddresses.length === 0 ? (

                            <div className="col-span-12 md:col-span-8 flex-1 space-y-4 bg-white p-4 rounded-lg">
                                <h2 className="text-lg font-semibold  text-mono">Add Delivery & Billing Address</h2>

                                {/* Delivery Address + inline Billing */}
                                <Card className="p-4  rounded-xl border shadow-sm">
                                    <h3 className="font-semibold mb-4  text-mono">Delivery Address</h3>
                                    <AddressFields formControl={deliveryControl} />

                                    {/* Billing same toggle */}
                                    <div className="flex items-center gap-2 mt-4">
                                        <Checkbox checked={billingSame} onCheckedChange={handleBillingSameToggle} id="billingSame" />
                                        <label htmlFor="billingSame" className="text-sm  text-mono">
                                            Billing Address is same as the Delivery Address
                                        </label>
                                    </div>

                                    {/* Inline Billing section */}
                                    {!billingSame && (
                                        <div className="mt-6 border-t pt-4">
                                            <h3 className="font-semibold mb-4  text-mono">Billing Address</h3>
                                            <AddressFields formControl={billingControl} />
                                        </div>
                                    )}
                                </Card>





                                <div className="mt-6">
                                    <Button
                                        onClick={handleInlineSave}
                                        disabled={isLoading || (billingSame ? !isDeliveryValid : !(isDeliveryValid && isBillingValid))}
                                        className="bg-primary cursor-pointer text-white hover:bg-primary/90 w-[300px]"
                                    >
                                        Save All Details
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className=" col-span-12 md:col-span-8 flex-1 space-y-4   rounded-lg">

                                    <SavedAddressList
                                        title="Delivery Address"
                                        addresses={deliveryAddresses.map((a, idx) => ({
                                            id: a.id,
                                            label: a.name || a.label || `Address ${idx + 1}`,
                                            address: `${a.address_line_1 || ""}${a.address_line_2 ? ", " + a.address_line_2 : ""}`,
                                            city: `${a.taluka || ""}${a.district ? ", " + a.district : ""}${a.state ? ", " + a.state : ""}${a.pincode ? ", " + a.pincode : ""}`,
                                            gst: a.gst || "",
                                            phone: a.mobile_number || "",
                                            default: a.id === selectedDeliveryAddressId,
                                            // include original fields for edit/delete
                                            _original: a,
                                        })) as any}
                                        type="delivery"
                                        onAddNew={handleAddNew}
                                        onEdit={handleEdit}
                                        onDelete={handleDelete}
                                        onSetDefault={handleDefaultChange}
                                    />

                                    {/* Billing same toggle for saved addresses */}
                                    <Card className="p-5 bg-white border-none mb-4">
                                        <div className="flex items-center gap-2">
                                            <Checkbox 
                                                checked={billingSame} 
                                                onCheckedChange={handleBillingSameToggle} 
                                                id="billingSameSaved" 
                                            />
                                            <label htmlFor="billingSameSaved" className="text-sm font-medium text-gray-700">
                                                Billing Address is same as the Delivery Address
                                            </label>
                                        </div>
                                    </Card>

                                    {!billingSame && (
                                        <SavedAddressList
                                            title="Billing Address"
                                            addresses={billingAddresses.map((a, idx) => ({
                                                id: a.id,
                                                label: a.name || a.label || `Address ${idx + 1}`,
                                                address: `${a.address_line_1 || ""}${a.address_line_2 ? ", " + a.address_line_2 : ""}`,
                                                city: `${a.taluka || ""}${a.district ? ", " + a.district : ""}${a.state ? ", " + a.state : ""}${a.pincode ? ", " + a.pincode : ""}`,
                                                gst: a.gst || "",
                                                phone: a.mobile_number || "",
                                                default: a.id === selectedBillingAddressId,
                                                // include original fields for edit/delete
                                                _original: a,
                                            })) as any}
                                            type="billing"
                                            onAddNew={handleAddNew}
                                            onEdit={handleEdit}
                                            onDelete={handleDelete}
                                            onSetDefault={handleDefaultChange}
                                        />
                                    )}
                                </div>
                            </>
                        )}






                        {/* RIGHT SIDE ORDER SUMMARY */}
                        <div className="col-span-12 md:col-span-4 space-y-0">
                            {/* Order Items */}
                            <Card className="p-2 bg-white border-none mb-4">
                                <h3 className="text-xl font-bold text-[#1F2A37] mb-2">Order Summary</h3>
                                <div className="w-full mb-2" />

                                <div className="divide-y divide-gray-50 space-y-0">
                                    {orderSummary.length > 0 ? (
                                        orderSummary.map((item, index) => (
                                            <div key={item.id} className={`flex gap-4 items-center py-4 ${index === 0 ? 'pt-0' : ''}`}>
                                                <div className="relative w-20 h-20 flex-shrink-0">
                                                    <img
                                                        src={item.image}
                                                        alt={item.name}
                                                        className="w-full h-full rounded-xl object-cover border border-gray-50 shadow-sm"
                                                    />
                                                </div>
                                                <div className="flex-1 space-y-1">
                                                    <p className="text-[15px] font-bold text-[#1F2A37] leading-tight line-clamp-2">
                                                        {item.name}
                                                    </p>
                                                    <p className="text-sm text-gray-400 font-medium tracking-tight">
                                                        Qty. (Box): {item.qty}
                                                    </p>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="py-10 text-center">
                                            <p className="text-sm text-gray-400 italic">No products in order</p>
                                        </div>
                                    )}
                                </div>
                            </Card>

                            {/* Pricing Details */}
                            <Card className="p-2 bg-white border-none mb-4">
                                <h3 className="font-semibold text-gray-800">Pricing Details</h3>
                                <div className="w-full border-t border-gray-200 " />
                                <CardContent className="p-0 space-y-2 text-sm text-gray-700">
                                    <div className="flex justify-between">
                                        <span>Subtotal</span>
                                        <span className="font-medium">₹{pricing.subtotal.toLocaleString()}</span>
                                    </div>
                                    {pricing.discount > 0 && (
                                        <div className="flex justify-between text-green-600">
                                            <span>Discount</span>
                                            <span>-₹{pricing.discount.toLocaleString()}</span>
                                        </div>
                                    )}
                                    {pricing.promoDiscount > 0 && (
                                        <div className="flex justify-between text-green-600">
                                            <span>
                                                Coupon Discount
                                                {pricing.promo_code?.promocode && (
                                                    <span className="text-blue-600 text-xs ml-1">
                                                        ({pricing.promo_code.promocode})
                                                    </span>
                                                )}
                                            </span>
                                            <span>-₹{pricing.promoDiscount.toLocaleString()}</span>
                                        </div>
                                    )}
                                    {pricing.cgst > 0 && (
                                        <div className="flex justify-between">
                                            <span>Incl. CGST</span>
                                            <span>₹{pricing.cgst.toLocaleString()}</span>
                                        </div>
                                    )}
                                    {pricing.sgst > 0 && (
                                        <div className="flex justify-between">
                                            <span>Incl. SGST</span>
                                            <span>₹{pricing.sgst.toLocaleString()}</span>
                                        </div>
                                    )}
                                    {pricing.delivery > 0 && (
                                        <div className="flex justify-between">
                                            <span className="flex items-center gap-1">
                                                Delivery Charges
                                                <Info size={14} className="text-gray-400 cursor-pointer" />
                                            </span>
                                            <span>₹{pricing.delivery.toLocaleString()}</span>
                                        </div>
                                    )}
                                    <div className="w-full border-t border-gray-200 my-2" />
                             <div className="flex justify-between items-start text-base font-semibold">
  {/* Left Title */}
  <span>Total Payable</span>

  {/* Right Price + Tax */}
  <div className="flex flex-col items-end">
    <span className="text-lg font-bold">
      ₹{pricing.finalAmount.toLocaleString()}
    </span>
    <span className="text-xs text-muted-foreground">
      Inclusive of all taxes
    </span>
  </div>
</div>
                                    <Button
                                        onClick={handlePlaceOrder}
                                        disabled={isLoading || !selectedDeliveryAddressId}
                                        className="hidden lg:flex items-center cursor-pointer justify-center gap-2 w-full mt-3  text-white font-medium bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isLoading ? "Placing Order..." : "Select Address"}
                                    </Button>
                                </CardContent>
                            </Card>
                            <Card className="p-4 bg-white shadow-sm border-none">
                                <CardContent className="p-2 ">
                                    <h2 className="text-lg font-semibold text-gray-900 mb-4  text-mono">
                                        Instructions
                                    </h2>
                                    <div className="border-t border-gray-200 mb-4"></div>
                                    <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                                        {instructions.map((item, index) => (
                                            <li key={index} className="leading-relaxed  text-mono">
                                                {item}
                                            </li>
                                        ))}
                                    </ol>
                                </CardContent>
                            </Card>
                        </div>
                    <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-6 py-4 z-[100] shadow-[0_-8px_30px_rgba(0,0,0,0.08)] flex items-center justify-between gap-4">
                        <div className="flex flex-col">
                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Payable</span>
                            <span className="text-xl font-bold text-gray-900 leading-none">₹{pricing.finalAmount.toLocaleString()}</span>
                        </div>
                        <Button
                            onClick={handlePlaceOrder}
                            disabled={isLoading || !selectedDeliveryAddressId}
                            className="bg-primary hover:bg-primary/90 text-white font-bold h-12 px-8 rounded-xl shadow-lg shadow-primary/20 active:scale-95 transition-all text-sm uppercase tracking-wider"
                        >
                            {isLoading ? "Placing..." : "Select Address"}
                        </Button>
                    </div>
                </div>
            </div>
        </section>



            {/* ADD / EDIT DIALOG */}
            <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                <DialogContent className=" max-w-3xl sm:max-w-3xl w-full m-0 p-6 rounded-xl border-none bg-white  h-[500px] overflow-y-auto">
                    <form
                        onSubmit={handleSubmit(handleSave as any)}
                        className="space-y-6"
                    >
                        {/* Header */}
                        <DialogHeader className="border-b pb-4 px-0">
                            <div className="flex items-center justify-between">
                                <DialogTitle className="text-xl font-bold text-[#1F2A37]">
                                    {editMode
                                        ? `Edit ${selectedAddress?.label || "Address"}`
                                        : "Add New Address"}
                                </DialogTitle>
                            </div>
                        </DialogHeader>

                        {/* Form Body */}
                        <div className="px-0 py-0 space-y-0">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
                                <RHFInput
                                    control={control}
                                    name="name"
                                    label="Full Name"
                                    placeholder="Shivani Pawar"
                                    mandatory={true}
                                />
                                <RHFInput
                                    control={control}
                                    name="email_address"
                                    label="Email ID"
                                    placeholder="shivani.neuromonk@gmail.com"
                                    mandatory={true}
                                />
                                <RHFInput
                                    control={control}
                                    name="mobile_number"
                                    label="Mobile Number"
                                    placeholder="Enter 10 digit number"
                                    mandatory={true}
                                />
                                <RHFInput
                                    control={control}
                                    name="pincode"
                                    label="Postal Code (Pincode)"
                                    placeholder="6-digit Pincode"
                                    mandatory={true}
                                />
                                <div className="md:col-span-2">
                                    <RHFInput
                                        control={control}
                                        name="address_line_1"
                                        label="Address Line 1"
                                        placeholder="Society, Building Name, Street"
                                        mandatory={true}
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <RHFInput
                                        control={control}
                                        name="address_line_2"
                                        label="Address Line 2 (Optional)"
                                        placeholder="Area, Landmark, Nearby location"
                                        mandatory={false}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Footer Actions */}
                        <div className="flex justify-end items-center gap-4 border-t px-0 py-6 mt-4">
                            <DialogClose asChild>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="px-10 h-11 border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors rounded-lg"
                                >
                                    Cancel
                                </Button>
                            </DialogClose>
                            <Button
                                // disabled={!isValid || isLoading}
                                type="submit"
                                className="px-12 h-11 bg-[#FA8128] hover:bg-[#E67E22] text-white font-bold rounded-lg shadow-md transition-all active:scale-95"
                            >
                                {isLoading ? "Saving..." : editMode ? "Update Address" : "Save Address"}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* DELETE CONFIRMATION DIALOG */}
            <Dialog open={deleteConfirm} onOpenChange={setDeleteConfirm}>
                <DialogContent className=" m-0 p-6 rounded-xl border-none bg-white max-w-md w-full">
                    <DialogHeader className="border-b pb-4">
                        <div className="flex items-center justify-between">
                            <DialogTitle>Delete {activeSection === "delivery" ? "Delivery" : "Billing"} Address</DialogTitle>

                        </div>
                    </DialogHeader>
                    <p className="text-sm font-semibold text-muted-foreground text-mono mt-2">
                        Are you sure you want to delete this delivery address?
                    </p>
                    <DialogFooter className="flex flex-col sm:flex-row gap-3 mt-6">
                        <DialogClose asChild>
                            <Button type="button" variant="outline" className="w-full sm:w-1/2">
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button
                            variant="destructive"
                            className="w-full sm:w-1/2 bg-primary hover:bg-primary/90 text-white font-medium"
                            onClick={handleConfirmDelete}
                        >
                            Yes, Delete
                        </Button>
                    </DialogFooter>

                </DialogContent>
            </Dialog>
              </>
            )}
        </>
    );
}
