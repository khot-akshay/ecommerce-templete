"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { useForm, SubmitHandler, set } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import RHFInput from "@/components/hooks/RHFInput"
import axiosInstance from "@/config/service/axios"
import { toast } from "react-toastify"
import { useSelector, useDispatch } from 'react-redux';
import { actions as cartAction } from '@/store/userAccount';
import { useCartSync } from '@/hooks/useCartSync';
import { useSpaceSync } from '@/hooks/useSpaceSync';
import { MoveRight } from "lucide-react"
type LoginFormProps = {
  onForgotPassword: () => void
  onLoginWithOTP?: () => void
  onLoginSuccess?: () => void
  userType?: "customer" | "architect"
  onOpenRegister?: () => void
  onSwitchUserType?: (userType: "customer" | "architect") => void
}

// Form data type
type LoginFormData = {
  emailOrMobile: string
  password: string
}

// Yup validation schema
const schema = yup.object().shape({
  emailOrMobile: yup
    .string()
    .required("Email ID or Mobile is required.")
    .test(
      "email-or-mobile",
      "Enter a valid email or 10-digit mobile.",
      (value) => {
        if (!value) return false
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        const isMobile = /^\d{10}$/.test(value)
        return isEmail || isMobile
      }
    ),
  password: yup
    .string()
    .required("Password is required")
    // .min(6, "Password must be at least 6 characters")
    .min(8, 'Password must be at least 8 characters long.')
    .max(16, 'Password must not exceed 16 characters.')
    .test(
      'password-complexity',
      'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.',
      value => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>])/.test(value)
    )
})


const LoginForm: React.FC<LoginFormProps> = ({ onForgotPassword, onLoginWithOTP, onLoginSuccess, userType = "customer", onOpenRegister, onSwitchUserType }) => {

  const [loading, setLoading] = React.useState(false)
  const dispatch = useDispatch();
  const { syncCartOnLogin } = useCartSync();
  const { syncSpacesOnLogin } = useSpaceSync();
  const { control, handleSubmit, watch, setError, formState: { errors } } = useForm<LoginFormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      emailOrMobile: "",
      password: "",
    },
  })


  const onSubmit: SubmitHandler<LoginFormData> = async (data) => {
    try {
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.emailOrMobile)
      const payload = isEmail
        ? { email: data.emailOrMobile, password: data.password, login_type: 'email', type: 'password', user_type: userType }
        : { mobile: data.emailOrMobile, password: data.password, login_type: 'mobile', type: 'password', user_type: userType }
      setLoading(true)

      const res = await axiosInstance.post(`/v1/customer/login-customer`, payload)

      if (res.data.success) {
        setLoading(false)
        localStorage.setItem('accessToken', res.data.data.token)
        dispatch(cartAction.setAccessToken(res.data.data.token));
        dispatch(cartAction.setLoginStatus(true));
        toast.success(res.data?.message);

        // Backup guest cart and guest spaces BEFORE sync so we can restore after logout
        try {
          const guestCartMolla = localStorage.getItem('molla-cart');
          if (guestCartMolla) {
            localStorage.setItem('guest_cart_backup', guestCartMolla);
          }
          const persistRootRaw = localStorage.getItem('persist:root');
          if (persistRootRaw) {
            const persistRoot = JSON.parse(persistRootRaw);
            if (persistRoot.cartlist) {
              // cartlist is stringified inside persist:root
              localStorage.setItem('guest_cartlist_backup', persistRoot.cartlist);
            }
          }
          const guestSpacesRaw = localStorage.getItem('guest_spaces');
          if (guestSpacesRaw) {
            localStorage.setItem('guest_spaces_backup', guestSpacesRaw);
          }
        } catch (e) {
          console.error('Error backing up guest data before sync:', e);
        }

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
    } catch (error: any) {
      if (error) {
        const status = error.response?.status
        const apiMessage = error.response?.data?.message || "Something went wrong"
        const fieldErrors = error.response?.data?.data
        const emailError =
          Array.isArray(fieldErrors?.email) ? fieldErrors.email[0] : fieldErrors?.email
        const mobileError =
          Array.isArray(fieldErrors?.mobile) ? fieldErrors.mobile[0] : fieldErrors?.mobile
        const passwordError =
          Array.isArray(fieldErrors?.password) ? fieldErrors.password[0] : fieldErrors?.password
        setLoading(false)

        if (status === 412 || emailError || mobileError) {
          setError("emailOrMobile", {
            type: "manual",
            message: emailError || mobileError || apiMessage,
          })
        } else if (status === 401 || passwordError) {
          setError("password", {
            type: "manual",
            message: passwordError || apiMessage,
          })
        } else {
          setLoading(false)

          console.error("Login failed:", error)
        }
      }
    }
  }



  return (
    <>
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-semibold">Login Now</h2>
          <p className="text-sm text-gray-600">Welcome back! Please log in.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Email / Mobile */}
          <RHFInput
            control={control}
            name="emailOrMobile"
            label="Email ID / Mobile Number"
            placeholder="Enter your email or mobile"
          />

          {/* Password with toggle */}
          <RHFInput
            control={control}
            name="password"
            label="Password"
            placeholder="Password"
            inputType="password"
          />

          <div className="flex justify-between text-sm">
            <button
              type="button"
              className="text-foreground font-medium hover:underline cursor-pointer"
              onClick={onForgotPassword}
            >
              Forgot Password?
            </button>
            {onLoginWithOTP && (
              <button
                type="button"
                className="text-primary font-medium cursor-pointer"
                onClick={onLoginWithOTP}
              >
                Login With OTP
              </button>
            )}
          </div>

          <Button type="submit" className="w-full cursor-pointer bg-primary hover:bg-primary/90 text-white" disabled={loading}>
            {loading ? 'Logging...' : `Login As ${userType === 'architect' ? 'Architect' : 'Customer'}`}
          </Button>
        </form>

        <p className="text-sm text-center text-foreground">
          Don&apos;t have an account?{" "}
          <button
            onClick={() => {
              if (onOpenRegister) {
                onOpenRegister();
              }
            }}
            className="text-primary font-medium hover:underline cursor-pointer"
          >
            Register Now
          </button>
        </p>
        <p className="text-sm text-center text-foreground">
          Login As{" "}
          <button
            onClick={() => {
              const newUserType = userType === 'architect' ? 'customer' : 'architect';
              if (onSwitchUserType) {
                onSwitchUserType(newUserType);
              }
            }}
            className="text-primary font-medium hover:underline cursor-pointer"
          >
            {userType === 'architect' ? 'Customer' : 'Architect'}
          </button>
        </p>


      </div>



    </>
  )
}

export default LoginForm
