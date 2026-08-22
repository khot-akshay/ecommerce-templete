"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Eye, EyeOff } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import RHFInput from "@/components/hooks/RHFInput"
import { useForm, SubmitHandler } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import axiosInstance from "@/config/service/axios"
import { Separator } from "@radix-ui/react-dropdown-menu"
import ForgotPasswordDialog from "@/components/auth/ForgotPassword"
import ForgotPasswordForm from "@/components/auth/ForgotPassword"
import LoginForm from "@/components/auth/Login"
import LoginWithOTPDialog from "@/components/auth/LoginWithOTP"
import RegisterDialog from "@/components/auth/Register"
import regexData from "@/components/regex.json";

type LoginDialogProps = {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  userType?: "customer" | "architect"
  onSwitchUserType?: (userType: "customer" | "architect") => void
}

type FormValues = {
  email: string
  password: string
}

// Yup validation schema
const schema = yup.object().shape({
  email: yup.string().required("Email ID is required.")
    .matches(
      new RegExp(regexData.validate.email),
      "Email Id is invalid."
    ).email("Email Id is invalid."),
  password: yup
    .string()
    .required("Password is required")
    .min(6, "Password must be at least 6 characters"),
})

export default function LoginDialog(props: LoginDialogProps) {
  const isControlled =
    typeof props.open === "boolean" && typeof props.onOpenChange === "function"
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false)

  const open = isControlled ? props.open : uncontrolledOpen
  const onOpenChange = isControlled ? props.onOpenChange! : setUncontrolledOpen
  const userType = props.userType ?? "customer"

  const [showPassword, setShowPassword] = React.useState(false)

  const { control, handleSubmit, } = useForm<FormValues>({
    resolver: yupResolver(schema),
    defaultValues: {
      email: "",
      password: "",
    },
  })
  const [openForgot, setOpenForgot] = React.useState(false)
  const [loginotp, setLoginOTP] = React.useState(false)
  const [openRegister, setOpenRegister] = React.useState(false)

  React.useEffect(() => {
    if (!open) {
      setOpenForgot(false)
      setLoginOTP(false)
    }
  }, [open])


  const handlecomp = (type: string) => {
    if (type === 'forgot') setOpenForgot(true)
    if (type === 'login-otp') setLoginOTP(true)

  }


  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        {!isControlled && (
          <DialogTrigger asChild>
            <Button variant="outline">Login</Button>
          </DialogTrigger>
        )}

        <DialogContent className="m-0 p-0 rounded-xl border-none max-w-full w-full" style={{ width: "800px", maxWidth: "95vw" }}>
          <div className="grid md:grid-cols-2 h-full">
            {/* Left Image */}
            <div className="hidden md:block w-full h-full">
              <img src="/login-img.png" alt="Login Banner" className="h-full w-full object-cover" />
            </div>

            {/* Right Form */}
            <div className="p-4 flex flex-col justify-between h-full">


              <div className="space-y-5">
                {openForgot ? (
                  <ForgotPasswordForm onBack={() => setOpenForgot(false)} onLoginSuccess={() => onOpenChange(false)} />
                ) : loginotp ? (
                  <LoginWithOTPDialog
                    userType={userType}
                    onSwitchToLogin={() => setLoginOTP(false)} // Go back to password login
                    onLoginSuccess={() => onOpenChange(false)} // Close popup after OTP login
                  />
                ) : (
                  <LoginForm
                    userType={userType}
                    onForgotPassword={() => setOpenForgot(true)}
                    onLoginWithOTP={() => setLoginOTP(true)} // Open OTP login
                    onLoginSuccess={() => onOpenChange(false)} // Close popup on success
                    onOpenRegister={() => { setOpenRegister(true); onOpenChange(false); }}
                    onSwitchUserType={props.onSwitchUserType}
                  />
                )}
              </div>





              {/* <div>
                <Separator className="w-full h-px bg-[#cdd6ea] mb-3" />
                <div className="w-full text-muted-foreground font-medium text-sm flex items-center justify-center gap-2">
                  OR Continue With
                  <img src="https://www.svgrepo.com/show/355037/google.svg" alt="Google" className="w-5 h-5" />
                </div>
              </div> */}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Standalone Register Dialog controlled here so Login can close when it opens */}
      <RegisterDialog
        open={openRegister}
        onOpenChange={setOpenRegister}
        userType={userType}
        onLoginSuccess={() => setOpenRegister(false)}
        onSwitchToLogin={() => {
          setOpenRegister(false);
          onOpenChange(true);
        }}
        onSwitchUserType={(newUserType) => {
          // Update userType in parent component if callback is provided
          if (props.onSwitchUserType) {
            props.onSwitchUserType(newUserType);
          }
        }}
      />

    </>
  )
}
