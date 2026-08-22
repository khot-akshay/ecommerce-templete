"use client"

import * as React from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Eye, EyeOff } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Separator } from "@radix-ui/react-dropdown-menu"
import { useForm, SubmitHandler } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import RHFAutocomplete from "../hooks/RHFAutocomplete"
import RHFOTPInput from "../hooks/RHFOTPInput"
import RHFInput from "../hooks/RHFInput"
import axiosInstance from "@/config/service/axios"
import { useEffect } from "react"
import { toast } from "react-toastify"
import { useDispatch } from 'react-redux'
import { actions as cartAction } from '@/store/userAccount'
import regexData from "../regex.json"

type RegisterDialogProps = {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onSwitchToLogin?: () => void
  onSwitchToLoginOTP?: () => void
  onLoginSuccess?: () => void
  userType?: "customer" | "architect"
  onSwitchUserType?: (userType: "customer" | "architect") => void
}

type FormValues = {
  firstName: string
  lastName: string
  email: string
  mobile: string
  city: unknown
  otp: string
  password: string
  confirmPassword: string
}

// Dynamic schema factory - creates schema based on current step
const createRegisterSchema = (isOtpStep: boolean) => {
  return yup.object().shape({
    firstName: isOtpStep
      ? yup.string().nullable().transform((value) => value || "").notRequired()
      : yup
        .string()
        .required("First Name is required.")
        .min(3, "First Name must be at least 3 characters long.")
        .max(20, "First Name must not exceed 20 characters.")
        .matches(
          new RegExp(regexData.validate.onlyAlphabets),
          "First Name should contain only alphabets."
        ),
    lastName: isOtpStep
      ? yup.string().nullable().transform((value) => value || "").notRequired()
      : yup
        .string()
        .required("Last Name is required.")
        .min(1, "Last Name is required.")
        .max(20, "Last Name must not exceed 20 characters.")
        .matches(
          new RegExp(regexData.validate.onlyAlphabets),
          "Last Name should contain only alphabets."
        ),
    email: isOtpStep
      ? yup.string().nullable().transform((value) => value || "").notRequired()
      : yup
        .string()
        .required("Email ID is required.")
        .matches(
          new RegExp(regexData.validate.email),
          "Email Id is invalid."
        ),
    mobile: isOtpStep
      ? yup.string().nullable().transform((value) => value || "").notRequired()
      : yup
        .string()
        .required("Mobile Number is required.")
        .min(10, "Mobile Number must be exactly 10 digits.")
        .max(10, "Mobile Number must be exactly 10 digits.")
        .matches(
          /^[0-9]{10}$/,
          "Please enter a valid 10-digit Mobile Number."
        ),
    city: isOtpStep
      ? yup.mixed().nullable().notRequired()
      : yup
        .mixed()
        .required("City is required.")
        .test(
          "city-selected",
          "Please select a city.",
          (value) => {
            if (typeof value === "string") return value.length > 0
            if (typeof value === "object" && value !== null) {
              return (
                (value as { passValue?: string; value?: string })
                  .passValue !== undefined ||
                (value as { passValue?: string; value?: string })
                  .value !== undefined
              )
            }
            return false
          }
        ),
    otp: isOtpStep
      ? yup
        .string()
        .required("OTP is required.")
        .length(4, "OTP must be 4 digits.")
        .matches(/^[0-9]+$/, "OTP must contain only numbers.")
      : yup.string().nullable().transform((value) => value || "").notRequired(),
    password: isOtpStep
      ? yup
        .string()
        .required("Password is required.")
        .min(8, "Password must be at least 8 characters long.")
        .max(16, "Password must not exceed 16 characters.")
        .matches(
          new RegExp(regexData.validate.password),
          "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character."
        )
      : yup.string().nullable().transform((value) => value || "").notRequired(),
    confirmPassword: isOtpStep
      ? yup
        .string()
        .required("Please confirm your password.")
        .oneOf([yup.ref("password")], "Passwords do not match.")
      : yup.string().nullable().transform((value) => value || "").notRequired(),
  }) as yup.ObjectSchema<FormValues>
}

const RegisterDialog: React.FC<RegisterDialogProps> = (props) => {
  const isControlled =
    typeof props.open === "boolean" && typeof props.onOpenChange === "function"
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false)
  const open = isControlled ? (props.open as boolean) : uncontrolledOpen
  const onOpenChange = isControlled
    ? (props.onOpenChange as (open: boolean) => void)
    : setUncontrolledOpen
  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false)
  const dispatch = useDispatch();

  const [isOtpStep, setIsOtpStep] = React.useState(false)
  const [resendCount, setResendCount] = React.useState(0)
  const [submitting, setSubmitting] = React.useState(false)
  const [customerId, setCustomerId] = React.useState<string | number | null>(null)
  const userType = props.userType ?? "customer"
  const [isFirmStep, setIsFirmStep] = React.useState(false)
  const [openFirm, setOpenFirm] = React.useState(false)
  const [openOtp, setOpenOtp] = React.useState(false)
  const [basicDetails, setBasicDetails] = React.useState<
    | {
      first_name: string
      last_name: string
      email: string
      mobile: string
      city?: string
    }
    | null
  >(null)

  // Create schema based on current step
  const schema = React.useMemo(() => createRegisterSchema(isOtpStep), [isOtpStep])

  // Create resolver based on schema
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const resolver = React.useMemo(() => yupResolver(schema) as any, [schema])

  const { control, register, handleSubmit, watch, setError, clearErrors, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver,
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      mobile: "",
      city: "",
      otp: "",
      password: "",
      confirmPassword: "",
    },
    shouldUnregister: true,
  })

  // Clear errors and update validation when step changes, and reset state on dialog open
  React.useEffect(() => {
    if (!isOtpStep) {
      clearErrors(["otp", "password", "confirmPassword"])
    } else {
      clearErrors(["firstName", "lastName", "email", "mobile", "city"])
    }
  }, [isOtpStep, clearErrors])

  React.useEffect(() => {
    if (open) {
      setIsOtpStep(false)
      setIsFirmStep(false)
      setCustomerId(null)
      setBasicDetails(null)
      reset()
    }
  }, [open, reset])

  // Password watched for confirm password validation (handled by schema)

  const sendOtpAfterFirm = async () => {
    try {
      setSubmitting(true)
      if (!basicDetails) {
        toast.error("Missing basic details. Please restart registration.")
        return
      }

      // Validate firm form fields
      const firmValues = getFirmValues()
      if (!firmValues.firmName || !firmValues.projectType || !firmValues.projectCount) {
        toast.error("Please fill all required firm details.")
        return
      }

      // Combine basic details (first form) with firm details (second form)
      const payload = {
        // First form data
        first_name: basicDetails.first_name,
        last_name: basicDetails.last_name,
        email: basicDetails.email,
        mobile: basicDetails.mobile,
        city: basicDetails.city,
        // Second form data
        firm_name: firmValues.firmName,
        projects_id: firmValues.projectType,
        no_of_project: firmValues.projectCount,
        remark: firmValues.remarks || "",
      }

      const res = await axiosInstance.post(`/v1/customer/register-architech`, payload)
      if (res?.data?.success) {
        setCustomerId(res.data.data.customer_id)
        toast.success("OTP sent to your contact.")
        setOpenFirm(false)
        setIsOtpStep(true)
        setOpenOtp(true)
      }
    } catch (error: unknown) {
      type ApiError = { response?: { data?: { message?: string } } }
      const message = (error as ApiError)?.response?.data?.message || "Unable to send OTP"
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }
  const [firmForm, setFirmForm] = React.useState({
    firmName: "",
    projectType: "",
    projectCount: "",
    remarks: "",
    imageFile: undefined as File | undefined,
  })

  // Projects state for dropdown
  const [projects, setProjects] = React.useState<Array<{ label: string; value: string; passValue: string }>>([])

  // Separate form control for project selection in firm form
  const { control: firmControl, setValue: setFirmValue, watch: watchFirm, getValues: getFirmValues } = useForm({
    defaultValues: {
      projectType: "",
      firmName: "",
      projectCount: "",
      remarks: "",
    },
  })

  // Watch the project type value from control and sync with firmForm
  const watchedProjectType = watchFirm("projectType")
  React.useEffect(() => {
    if (watchedProjectType && typeof watchedProjectType === 'object') {
      const projectObj = watchedProjectType as { passValue?: string; value?: string } | string
      const projectId = (typeof projectObj === 'object' && (projectObj?.passValue || projectObj?.value)) || projectObj
      setFirmForm(prev => {
        const newProjectId = String(projectId)
        if (prev.projectType !== newProjectId) {
          return { ...prev, projectType: newProjectId }
        }
        return prev
      })
    }
  }, [watchedProjectType])

  // Reset firm form and control when dialog closes
  React.useEffect(() => {
    if (!openFirm) {
      setFirmForm({
        firmName: "",
        projectType: "",
        projectCount: "",
        remarks: "",
        imageFile: undefined,
      })
      setFirmValue("projectType", "")
    }
  }, [openFirm, setFirmValue])

  const onSubmit: SubmitHandler<FormValues> = async (data) => {
    try {
      setSubmitting(true)
      if (!isOtpStep) {
        // Step 1: If architect, go to firm details first. If customer, register and send OTP
        const cityInput = data.city as unknown as { passValue?: string } | string
        const cityForSubmit = typeof cityInput === "string" ? cityInput : cityInput?.passValue
        const payload = {
          first_name: data.firstName,
          last_name: data.lastName,
          email: data.email,
          mobile: data.mobile,
          city: cityForSubmit,
          // user_type: userType,
        }
        if (userType === "architect") {
          setBasicDetails(payload)
          setIsFirmStep(true)
          if (isControlled) onOpenChange(false)
          else setUncontrolledOpen(false)
          setOpenFirm(true)
          return
        }
        const res = await axiosInstance.post(`/v1/customer/register-customer`, payload)
        if (res?.data?.success) {
          setCustomerId(res.data.data.customer_id)
          setIsOtpStep(true)
          if (isControlled) onOpenChange(false)
          else setUncontrolledOpen(false)
          setOpenOtp(true)
        }
      } else {
        // Step 2: Verify OTP and set password (validation handled by schema)
        const verifyPayload = {
          id: customerId,
          otp: data.otp,
          password: data.password,
          // user_type: userType,
        }
        const res = await axiosInstance.post(`/v1/customer/check-otp-signup`, verifyPayload)
        if (res?.data?.success) {
          localStorage.setItem('accessToken', res.data.data.token)
          dispatch(cartAction.setAccessToken(res.data.data.token));
          dispatch(cartAction.setLoginStatus(true));
          toast.success(res.data?.message);
          props.onLoginSuccess?.()
          if (isControlled) onOpenChange(false)
          else setUncontrolledOpen(false)
          setOpenOtp(false)
          setOpenFirm(false)
        }
      }
    } catch (error: unknown) {
      type FieldErrors = Record<string, string | string[] | undefined>
      type ApiError = {
        response?: {
          data?: {
            message?: string
            data?: FieldErrors
          }
        }
      }

      const apiError = (error as ApiError)?.response?.data
      const fieldErrors = apiError?.data ?? {}

      const firstFieldMessage = (value: string | string[] | undefined) => {
        if (Array.isArray(value)) return value[0]
        return value
      }

      // Prefer precise field level error if available
      const otpMessage = firstFieldMessage(fieldErrors.otp)
      const emailMessage = firstFieldMessage(fieldErrors.email)
      const fallbackMessage = apiError?.message || "Something went wrong"

      if (!isOtpStep) {
        setError("email", { message: emailMessage || fallbackMessage })
      } else {
        setError("otp", { message: otpMessage || fallbackMessage })
      }
    } finally {
      setSubmitting(false)
    }
  }

  const [city, setCity] = React.useState<Array<{ label: string; value: string; passValue: string }> | undefined>(undefined);

  const fetchCity = () => {
    axiosInstance
      .get(`/v1/pincodes/districts`)
      .then((response) => {
        if (response.data.success) {
          setCity(response?.data?.districts.map((e: { district: string }) => ({ label: e?.district, value: e?.district, passValue: e?.district })))

        }
      })
      .catch(() => {
        // ignore
      });
  };
  useEffect(() => {
    fetchCity();
  }, []);

  // Fetch projects for architect firm form
  const fetchProjects = React.useCallback(() => {
    axiosInstance
      .get(`/v1/projects/get-all`)
      .then((response) => {
        if (response.data.success) {
          // Map the projects data to the format expected by RHFAutocomplete
          const projectsData = response?.data?.data || response?.data?.projects || []
          const mappedProjects = projectsData.map((project: { name?: string; project_name?: string; title?: string; id?: string | number }) => ({
            label: project?.name || project?.project_name || project?.title || String(project?.id || ''),
            value: String(project?.id || ''),
            passValue: String(project?.id || ''),
          }))
          setProjects(mappedProjects)
        }
      })
      .catch((error) => {
        console.error("Failed to fetch projects:", error)
        toast.error("Failed to load projects")
      })
  }, [])

  // Fetch projects when firm dialog opens
  useEffect(() => {
    if (openFirm && projects.length === 0) {
      fetchProjects()
    }
  }, [openFirm, fetchProjects, projects.length])
  const handleResendOtp = async () => {
    try {
      setSubmitting(true)

      if (userType === "architect") {
        // For architect, use basicDetails and firmForm that were already saved
        if (!basicDetails) {
          toast.error("Missing basic details. Please restart registration.")
          return
        }

        const payload = {
          // First form data
          first_name: basicDetails.first_name,
          last_name: basicDetails.last_name,
          email: basicDetails.email,
          mobile: basicDetails.mobile,
          city: basicDetails.city,
          // Second form data
          firm_name: firmForm.firmName,
          projects_id: firmForm.projectType,
          no_of_project: firmForm.projectCount,
          remark: firmForm.remarks || "",
        }
        await axiosInstance.post(`/v1/customer/register-architech`, payload)
      } else {
        // For customer, use the original flow
        const watchedCity = watch("city") as unknown as { passValue?: string } | string
        const cityValue = typeof watchedCity === "string" ? watchedCity : watchedCity?.passValue
        const payload = {
          first_name: watch("firstName"),
          last_name: watch("lastName"),
          email: watch("email"),
          mobile: watch("mobile"),
          city: cityValue,
          user_type: userType,
        }
        await axiosInstance.post(`/v1/customer/register-customer`, payload)
      }

      setResendCount((c) => c + 1)
    } catch {
      // swallow, error shown by OTP field on next submit if needed
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        {!isControlled && (
          <DialogTrigger asChild>
            <Button variant="outline" className="cursor-pointer">Register</Button>
          </DialogTrigger>
        )}
        <DialogContent
          className="m-0 p-0 rounded-xl border-none max-w-full w-full"
          style={{ width: "800px", maxWidth: "95vw" }}
        >
          <div className="grid md:grid-cols-2 h-full">
            {/* Left image (desktop only) */}
            <div className="hidden md:block w-full h-full">
              <img
                src="/login-img.png"
                alt="Register Banner"
                className="h-full object-fill"
              />
            </div>

            {/* Right form */}
            <div className="p-4 flex flex-col justify-between h-full">
              {/* Top section */}
              <div className="space-y-5">
                <div>
                  <DialogTitle className="text-xl font-semibold">
                    {userType === "architect" || isFirmStep ? "Register For Architect" : "Register Now"}
                  </DialogTitle>
                  <DialogDescription>
                    {userType === "architect" || isFirmStep
                      ? "Get professional access to exclusive collections!"
                      : "Start building your dream space with Buildmart!"}
                  </DialogDescription>
                </div>

                {!isFirmStep && (
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                    {/* Name fields */}
                    <div className="grid grid-cols-2 gap-3">
                      <RHFInput
                        control={control}
                        name="firstName"
                        label="First Name"
                        placeholder="First Name"
                        disabled={isOtpStep}
                      />
                      <RHFInput
                        control={control}
                        name="lastName"
                        label="Last Name"
                        placeholder="Last Name"
                        disabled={isOtpStep}
                      />
                    </div>
                    <RHFInput
                      control={control}
                      name="email"
                      label="Email Address"
                      placeholder="Email Address"
                      inputType="text"
                      disabled={isOtpStep}
                    />
                    <RHFInput
                      control={control}
                      name="mobile"
                      label="Mobile Number"
                      placeholder="Mobile Number"
                      disabled={isOtpStep}
                    />


                    <div>
                      <RHFAutocomplete
                        control={control}
                        name="city"
                        mandatory={!isOtpStep}
                        placeholder="Select City"
                        label="Select City"
                        options={city ?? []}
                        labelKey="city"
                        valueKey="id"
                        disabled={isOtpStep}
                        onChange={() => { /* no-op */ }}
                      />
                    </div>
                    {isOtpStep && (
                      <>
                        {/* OTP */}
                        <div className="mt-2">
                          <RHFOTPInput
                            control={control}
                            name="otp"
                            handleResetOTP={handleResendOtp}
                            resendCount={resendCount}
                            otpCount={4}
                            mandatory={true}
                          />
                          {errors.otp && (
                            <p className="text-sm text-red-500 mt-1">{String(errors.otp.message)}</p>
                          )}
                        </div>

                        <RHFInput
                          control={control}
                          name="password"
                          label="Password"
                          placeholder="Password"
                          inputType="password"
                        />
                        <RHFInput
                          control={control}
                          name="confirmPassword"
                          label="Confirm Password"
                          placeholder="Confirm Password"
                          inputType="password"
                        />
                      </>
                    )}

                    {/* Register button */}
                    <Button
                      type="submit"
                      disabled={isSubmitting || submitting}
                      className="w-full cursor-pointer bg-primary hover:bg-primary/90 text-white"
                    >
                      {isOtpStep ? "VERIFY & CREATE ACCOUNT" : "CREATE ACCOUNT"}
                    </Button>
                  </form>
                )}

                <p className="text-sm text-center text-foreground">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={props.onSwitchToLogin}
                    className="text-primary font-medium hover:underline cursor-pointer"
                  >
                    Login Now
                  </button>
                </p>

                {!isFirmStep && (
                  <p className="text-sm text-center text-foreground">
                    Register As{" "}
                    <button
                      type="button"
                      onClick={() => {
                        const newUserType = userType === 'architect' ? 'customer' : 'architect';
                        if (props.onSwitchUserType) {
                          props.onSwitchUserType(newUserType);
                        }
                      }}
                      className="text-primary font-medium hover:underline cursor-pointer"
                    >
                      {userType === 'architect' ? 'Customer' : 'Architect'}
                    </button>
                  </p>
                )}
              </div>

              {/* Footer section */}
              {/* <div>
              <Separator className="w-full h-px bg-[#cdd6ea] mb-3" />
              <div className="w-full text-muted-foreground font-medium text-sm flex items-center justify-center gap-2">
                OR Continue With
                <img
                  src="https://www.svgrepo.com/show/355037/google.svg"
                  alt="Google"
                  className="w-5 h-5"
                />
              </div>
            </div> */}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Architect Firm Details Dialog */}
      {openFirm && (
        <Dialog open={openFirm} onOpenChange={setOpenFirm}>
          <DialogContent className="m-0 p-0 rounded-xl border-none max-w-full w-full" style={{ width: "800px", maxWidth: "95vw" }}>
            <div className="grid md:grid-cols-2 h-full">
              <div className="hidden md:block w-full h-full">
                <img src="/login-img.png" alt="Register Banner" className="h-full w-full object-cover" />
              </div>
              <div className="p-4 flex flex-col justify-between h-full">
                <div className="space-y-5">
                  <div>
                    <DialogTitle className="text-xl font-semibold">Register For Architect</DialogTitle>
                    <DialogDescription>Get professional access to exclusive collections!</DialogDescription>
                  </div>
                  <form className="space-y-4">
                    <RHFInput
                      control={firmControl}
                      name="firmName"
                      label="Firm Name"
                      placeholder="Firm Name*"
                    />
                    <div>
                      <RHFAutocomplete
                        control={firmControl}
                        name="projectType"
                        placeholder="Type Of Project*"
                        options={projects}
                        labelKey="label"
                        valueKey="value"
                        mandatory={true}
                        onChange={() => { /* no-op */ }}
                        onSelect={(selectedOption: { passValue?: string; value?: string } | string) => {
                          const projectObj = selectedOption as { passValue?: string; value?: string } | string
                          const projectId = (typeof projectObj === 'object' && (projectObj?.passValue || projectObj?.value)) || projectObj
                          setFirmValue("projectType", String(projectId))
                        }}
                      />
                    </div>
                    <RHFInput
                      control={firmControl}
                      name="projectCount"
                      label="No. of Projects"
                      placeholder="No. of Projects*"
                    />
                    <RHFInput
                      control={firmControl}
                      name="remarks"
                      label="Remarks"
                      placeholder="Remarks"
                      mandatory={false}
                    />
                    <input id="firmImage" type="file" accept="image/*" onChange={(e) => setFirmForm({ ...firmForm, imageFile: e.target.files?.[0] })} />
                    <Button type="button" onClick={sendOtpAfterFirm} disabled={isSubmitting || submitting} className="w-full bg-primary cursor-pointer hover:bg-primary/90 text-white">Continue</Button>
                  </form>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* OTP + Password Dialog */}
      {openOtp && (
        <Dialog open={openOtp} onOpenChange={setOpenOtp}>
          <DialogContent className="m-0 p-0 rounded-xl border-none max-w-full w-full" style={{ width: "800px", maxWidth: "95vw" }}>
            <div className="grid md:grid-cols-2 h-full">
              <div className="hidden md:block w-full h-full">
                <img src="/login-img.png" alt="Register Banner" className="h-full w-full object-cover" />
              </div>
              <div className="p-4 flex flex-col justify-between h-full">
                <div className="space-y-5">
                  <div>
                    <DialogTitle className="text-xl font-semibold">Verify & Create Account</DialogTitle>
                    <DialogDescription>Enter the OTP sent to your email/mobile and set a password.</DialogDescription>
                  </div>

                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                    <div className="mt-2">
                      <RHFOTPInput control={control} name="otp" handleResetOTP={handleResendOtp} resendCount={resendCount} otpCount={4} mandatory={true} />
                      {/* {errors.otp && (
                  <p className="text-sm text-red-500 mt-1">{String(errors.otp.message)}</p>
                )} */}
                    </div>

                    <RHFInput
                      control={control}
                      name="password"
                      label="Password"
                      placeholder="Password"
                      inputType="password"
                    />

                    <RHFInput
                      control={control}
                      name="confirmPassword"
                      label="Confirm Password"
                      placeholder="Confirm Password"
                      inputType="password"
                    />

                    <Button
                      type="submit"
                      disabled={isSubmitting || submitting}
                      className="w-full bg-primary cursor-pointer hover:bg-primary/90 text-white"
                    >
                      VERIFY & CREATE ACCOUNT
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
export default RegisterDialog
