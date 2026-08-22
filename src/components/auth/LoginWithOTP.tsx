"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import RHFOTPInput from "@/components/hooks/RHFOTPInput"
import { useForm, SubmitHandler } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import axiosInstance from "@/config/service/axios"
import { ChevronLeft } from "lucide-react"
import { toast } from "react-toastify"
import RHFInput from "../hooks/RHFInput"
import { useSelector, useDispatch } from 'react-redux';
import { actions as cartAction } from '@/store/userAccount';
import { useCartSync } from '@/hooks/useCartSync';
import { useSpaceSync } from '@/hooks/useSpaceSync';
type LoginOTPFormData = {
  mobileOrEmail: string
  otp?: string
}

type LoginWithOTPDialogProps = {
  onSwitchToLogin?: () => void
  onSwitchToRegister?: () => void
  onLoginSuccess?: () => void
  onLoginWithOTP?: () => void
  userType?: "customer" | "architect"
}

// Regex for email or 10-digit mobile
const mobileOrEmailRegex = /^([^\s@]+@[^\s@]+\.[^\s@]+|\d{10})$/

// Yup validation schema
const schema = yup.object().shape({
  mobileOrEmail: yup
    .string()
    .required("Email ID or Mobile is required.")
    .matches(mobileOrEmailRegex, "Enter a valid email or 10-digit mobil.e"),
  otp: yup.string().when("otpSent", {
    is: true,
    then: yup.string().required("OTP is required.").length(4, "OTP must be 4 digits."),
  }),
})

export default function LoginWithOTPDialog({
  onSwitchToLogin,
  onSwitchToRegister,
  onLoginSuccess,
  userType = "customer",
}: LoginWithOTPDialogProps) {
  const [otpSent, setOtpSent] = React.useState(false)
  const [resendCount, setResendCount] = React.useState(0)
  const [loading, setLoading] = React.useState(false)
  const [resendData, setResendData] = React.useState({})
  const dispatch = useDispatch();
  const { syncCartOnLogin } = useCartSync();
  const { syncSpacesOnLogin } = useSpaceSync();

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<LoginOTPFormData>({
    resolver: yupResolver(schema),
    defaultValues: { mobileOrEmail: "", otp: "" },
  })

  // --- Main Submit ---
  const onSubmit: SubmitHandler<LoginOTPFormData> = async (data) => {
    setLoading(true)
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.mobileOrEmail)

    try {
      if (!otpSent) {
        // SEND OTP
        const payload = isEmail
          ? { login_type: "email", email: data.mobileOrEmail, type: "otp", user_type: userType }
          : { login_type: "mobile", mobile: data.mobileOrEmail, type: "otp", user_type: userType }

        const resendPayload = isEmail
          ? { login_type: "email", email: data.mobileOrEmail, user_type: userType }
          : { login_type: "mobile", mobile: data.mobileOrEmail, user_type: userType }

        setResendData(resendPayload)

        const res = await axiosInstance.post("/v1/customer/login-customer", payload)

        if (res.data.success) {
          toast.success(res?.data?.message)
          setOtpSent(true)
        }
      } else {
        // VERIFY OTP
        const payload = isEmail
          ? { login_type: "email", email: data.mobileOrEmail, otp: data.otp, user_type: userType }
          : { login_type: "mobile", mobile: data.mobileOrEmail, otp: data.otp, user_type: userType }

        const res = await axiosInstance.post("/v1/customer/login-with-otp", payload)

        if (res.data.success) {
          toast.success(res.data?.message || "Logged in successfully!")
          dispatch(cartAction.setAccessToken(res.data.data.token));
          dispatch(cartAction.setLoginStatus(true));
          localStorage.setItem('accessToken', res.data.data.token)
          
          // Sync spaces first, then cart (spaces need to be synced before products can be associated)
          // Use setTimeout to ensure Redux state is updated first
          setTimeout(async () => {
            // Sync spaces first - this will also update cart items with new space IDs
            const syncResult = await syncSpacesOnLogin();
            const spaceIdMapping = syncResult?.spaceIdMapping || {};
            
            // Then sync cart - this will merge local and backend carts
            await syncCartOnLogin();
            
            // Refresh the page or trigger a reload to show updated data
            if (spaceIdMapping && Object.keys(spaceIdMapping).length > 0) {
              console.log("Spaces and products synced successfully");
            }
          }, 100);
          
          onLoginSuccess?.()
        }
      }
    } catch (error: any) {
      const status = error.response?.status
      const apiMessage = error.response?.data?.message || "Something went wrong"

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

  // --- Resend OTP ---
  const handleResetOTP = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post("/v1/customer/resend-otp", resendData)

      if (res.data.success) {
        toast.success(res.data?.message || "OTP resent successfully!")
        setResendCount((c) => c + 1)
      }
    } catch (error: any) {
      const status = error.response?.status
      const apiMessage = error.response?.data?.message || "Something went wrong"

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
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Login Via OTP</h2>
          <p className="text-sm text-gray-600">Enter your registered Email ID / Mobile Number.</p>
        </div>

        {/* Mobile / Email Input */}
        {!otpSent && (
          <RHFInput
            control={control}
            name="mobileOrEmail"
            label="Email ID / Mobile Number"
            placeholder="Enter your email id or mobile"
          />
        )}

        {/* OTP Input */}
        {otpSent && (
          <RHFOTPInput
            name="otp"
            control={control}
            handleResetOTP={handleResetOTP}
            resendCount={resendCount}
            otpCount={4}
            mandatory
            labelinput="Enter OTP"
          />
        )}

        <Button
          className="w-full bg-primary cursor-pointer hover:bg-primary/90 text-white"
          disabled={loading}
        >
          {loading ? (otpSent ? "Verifying..." : "Sending OTP...") : otpSent ? "VERIFY OTP" : "SEND OTP"}
        </Button>

        {/* Switch to Password Login */}
        {!otpSent && (
          <div className="flex justify-end text-sm">
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="text-primary font-medium cursor-pointer hover:underline"
            >
              Login With Password
            </button>
          </div>
        )}

        {/* Return to login */}
        {otpSent && (
          <p
            onClick={onSwitchToLogin}
            className="text-sm text-primary flex items-center justify-center cursor-pointer gap-1"
          >
            <ChevronLeft size={16} /> Return to Login
          </p>
        )}
      </form>
    </div>
  )
}
