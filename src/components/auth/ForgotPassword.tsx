"use client"

import * as React from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { useForm, SubmitHandler } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import RHFOTPInput from "@/components/hooks/RHFOTPInput"
import axiosInstance from "@/config/service/axios"
import { toast } from "react-toastify"
import RHFInput from "../hooks/RHFInput"
import { useDispatch } from 'react-redux';
import { actions as cartAction } from '@/store/userAccount';

type ForgotPasswordFormProps = {
  onBack: () => void
  onLoginSuccess?: () => void

}

type ForgotPasswordFormData = {
  mobileOrEmail: string
  otp: string
  newPassword: string
  confirmPassword: string
}

// regex for email or 10-digit mobile
const mobileOrEmailRegex = /^([^\s@]+@[^\s@]+\.[^\s@]+|\d{10})$/

// Dynamic schema factory - creates schema based on current step
const createSchema = (currentStep: "email" | "otp") => {
  return yup.object().shape({
    mobileOrEmail: yup
      .string()
      .required("Email ID or Mobile Number is required.")
      .matches(mobileOrEmailRegex, "Enter a valid Email ID or 10-digit Mobile Number."),
    // Only validate OTP and password fields when on OTP step
    // When on email step, these fields are completely optional and won't block submission
    otp: currentStep === "otp"
      ? yup
          .string()
          .required("OTP is required.")
          .length(4, "OTP must be 4 digits.")
      : yup.string().nullable().transform((value) => value || "").notRequired(),
    newPassword: currentStep === "otp"
      ? yup
          .string()
          .required("New password is required.")
          .min(8, "Password must be at least 8 characters long.")
          .max(16, "Password must not exceed 16 characters.")
          .matches(
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>])/,
            "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character."
          )
      : yup.string().nullable().transform((value) => value || "").notRequired(),
    confirmPassword: currentStep === "otp"
      ? yup
          .string()
          .required("Confirm password is required.")
          .oneOf([yup.ref("newPassword")], "Passwords must match.")
      : yup.string().nullable().transform((value) => value || "").notRequired(),
  }) as yup.ObjectSchema<ForgotPasswordFormData>
}

const ForgotPasswordForm: React.FC<ForgotPasswordFormProps> = ({ onBack, onLoginSuccess }) => {
  const [step, setStep] = React.useState<"email" | "otp">("email")
  const [loading, setLoading] = React.useState(false)
  const [resendCount, setResendCount] = React.useState(0)
  const [resendData, setResendData] = React.useState<{login_type: string, email?: string, mobile?: string}>({login_type: ""})
  const dispatch = useDispatch();

  // Create schema based on current step
  const schema = React.useMemo(() => createSchema(step), [step])
  
  // Create resolver based on schema
  const resolver = React.useMemo(() => yupResolver(schema), [schema])

  const {
    control,
    register,
    handleSubmit,
    setError,
    clearErrors,
    reset,
    trigger,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver,
    mode: "onChange", // Changed to onChange so validation fires on typing
    reValidateMode: "onChange",
    shouldFocusError: true,
    defaultValues: {
      mobileOrEmail: "",
      otp: "",
      newPassword: "",
      confirmPassword: "",
    },
  })

  // Clear errors and update validation when step changes
  React.useEffect(() => {
    if (step === "email") {
      // Clear password field errors when going back to email step
      clearErrors(["otp", "newPassword", "confirmPassword"])
    } else if (step === "otp") {
      // When moving to OTP step, trigger validation for those fields
      trigger("otp")
      trigger("newPassword")
      trigger("confirmPassword")
    }
  }, [step, clearErrors, trigger])

  const onSubmit: SubmitHandler<ForgotPasswordFormData> = async (data) => {
    // Skip yup validation for email step - we'll validate manually
    // This ensures the API call happens even if password fields fail validation
    setLoading(true)
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.mobileOrEmail)

    // Manual validation
    if (step === "email") {
      if (!data.mobileOrEmail) {
        setError("mobileOrEmail", { type: "manual", message: "Email ID or Mobile Number is required." })
        setLoading(false)
        return
      }
      if (!mobileOrEmailRegex.test(data.mobileOrEmail)) {
        setError("mobileOrEmail", { type: "manual", message: "Enter a valid Email ID or 10-digit Mobile Number." })
        setLoading(false)
        return
      }
    } else if (step === "otp") {
      if (!data.otp || data.otp.length !== 4) {
        setError("otp", { type: "manual", message: "OTP is required and must be 4 digits." })
        setLoading(false)
        return
      }
      if (
        !data.newPassword ||
        data.newPassword.length < 8 ||
        data.newPassword.length > 16 ||
        !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>])/.test(data.newPassword)
      ) {
        let message = "";
      
        if (!data.newPassword) {
          message = "New password is required.";
        } else if (data.newPassword.length < 8) {
          message = "Password must be at least 8 characters long.";
        } else if (data.newPassword.length > 16) {
          message = "Password must not exceed 16 characters.";
        } else {
          message =
            "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.";
        }
      
        setError("newPassword", { type: "manual", message });
        setLoading(false);
        return;
      }
      if (!data.confirmPassword) {
        setError("confirmPassword", { type: "manual", message: "Confirm password is required." })
        setLoading(false)
        return
      }
      if (data.newPassword !== data.confirmPassword) {
        setError("confirmPassword", { type: "manual", message: "Passwords must match." })
        setLoading(false)
        return
      }
    }

    try {
      if (step === "email") {
        // SEND OTP
        const payload = isEmail
          ? { login_type: "email", email: data.mobileOrEmail }
          : { login_type: "mobile", mobile: data.mobileOrEmail }

        setResendData(payload)

        const res = await axiosInstance.post("/v1/customer/forget-password", payload)

        if (res.data.success) {
          toast.success(res.data?.message || "OTP sent successfully!")
          setStep("otp")
        }
      } else if (step === "otp") {
        // RESET PASSWORD
        const payload = isEmail
          ? {
              login_type: "email",
              email: data.mobileOrEmail,
              otp: data.otp,
              password: data.newPassword,
            }
          : {
              login_type: "mobile",
              mobile: data.mobileOrEmail,
              otp: data.otp,
              password: data.newPassword,
            }

        const res = await axiosInstance.post("/v1/customer/reset-password", payload)

        if (res.data.success) {
          toast.success(res.data?.message || "Password reset successful!")
          dispatch(cartAction.setAccessToken(res.data.data.token));
          dispatch(cartAction.setLoginStatus(true));
          localStorage.setItem('accessToken', res.data.data.token)
          onLoginSuccess?.()
          onBack()
          reset()
          setStep("email")
        }
      }
    } catch (error: unknown) {
      type ApiError = { 
        response?: { 
          status?: number
          data?: { 
            message?: string
            data?: Record<string, string[]>
          }
        }
        message?: string
      }
      const apiError = error as ApiError
      const status = apiError.response?.status
      const responseData = apiError.response?.data
      const defaultMsg = responseData?.message || apiError.message || "Something went wrong"

      let apiMessage = defaultMsg
      if (responseData?.data) {
        const firstKey = Object.keys(responseData.data)[0]
        if (firstKey && Array.isArray(responseData.data[firstKey])) {
          apiMessage = responseData.data[firstKey][0]
        }
      }

      if (status === 400 || status === 412) {
        setError("mobileOrEmail", { type: "manual", message: apiMessage })
        toast.error(apiMessage)
      } else if (status === 401) {
        setError("otp", { type: "manual", message: apiMessage })
        toast.error(apiMessage)
      } else {
        toast.error(apiMessage)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleResendOTP = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post("/v1/customer/resend-otp", resendData)

      if (res.data.success) {
        toast.success(res.data?.message || "OTP resent successfully!")
        setResendCount((c) => c + 1)
      }
    } catch (error: unknown) {
      type ApiError = { 
        response?: { 
          status?: number
          data?: { 
            message?: string
          }
        }
      }
      const apiError = error as ApiError
      const status = apiError.response?.status
      const apiMessage = apiError.response?.data?.message || "Something went wrong"

      if (status === 412) {
        setError("mobileOrEmail", { type: "manual", message: apiMessage })
      } else if (status === 401) {
        setError("otp", { type: "manual", message: apiMessage })
      } else {
        toast.error(apiMessage)
      }
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 mb-2">
        {step !== "email" && (
          <button
            type="button"
            onClick={() => setStep("email")}
            className="text-gray-500 hover:text-gray-700"
          >
            <ArrowLeft size={20} />
          </button>
        )}
        <h2 className="text-xl font-semibold">
          {step === "email" ? "Forgot Password" : "Reset Password"}
        </h2>
      </div>
      <p className="text-sm text">
        {step === "email"
          ? `Enter the Email ID or Mobile Number to receive OTP.`
          : `Enter the OTP sent to your ${resendData?.login_type === "email" ? "Email ID" : "Mobile Number"}.`}
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {step === "email" && (
          <div>
            <Input
              type="text"
              placeholder="Email ID or Mobile Number*"
              {...register("mobileOrEmail")}
            />
            {errors.mobileOrEmail && (
              <p className="text-xs text-red-500 mt-1">{errors.mobileOrEmail.message}</p>
            )}
          </div>
        )}

        {step === "otp" && (
          <>
            <RHFOTPInput
              name="otp"
              control={control}
              otpCount={4}
              handleResetOTP={handleResendOTP}
              mandatory
              resendCount={resendCount}
              labelinput="Enter OTP"
            />

            <RHFInput
              control={control}
              name="newPassword"
              label=""
              placeholder="New Password"
              inputType="password"
              mandatory
            />

            <RHFInput
              control={control}
              name="confirmPassword"
              label=""
              placeholder="Confirm Password"
              inputType="password"
              mandatory
            />
          </>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="w-full bg-primary cursor-pointer hover:bg-primary/90 text-white flex items-center justify-center gap-2"
        >
          {loading
            ? "Loading..."
            : step === "email"
            ? "SEND OTP"
            : "RESET PASSWORD"}
        </Button>
      </form>

      <p className="text-sm text-center text-foreground">
        Remember your password?{" "}
        <button
          onClick={onBack}
          className="text-primary font-medium hover:underline cursor-pointer"
        >
          Login Now
        </button>
      </p>
    </div>
  )
}

export default ForgotPasswordForm
