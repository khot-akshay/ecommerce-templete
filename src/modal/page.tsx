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
import { Separator } from "@radix-ui/react-dropdown-menu"
import { useForm, SubmitHandler } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import RHFInput from "@/components/hooks/RHFInput"
import axiosInstance from "../config/service/axios"
import regexData from "@/components/regex.json";

type LoginDialogProps = {
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

type FormValues = {
  email: string
  password: string
}

const schema = yup.object().shape({
  email: yup
    .string()
    .required("Email ID is required.")
     .matches(
        new RegExp(regexData.validate.email),
        "Email Id is invalid."
      )
    .email("Enter a valid email id."),
  password: yup
    .string()
    .required("Password is required.")
    .min(6, "Password must be at least 6 characters."),
})

export default function LoginDialog(props: LoginDialogProps) {
  const isControlled =
    typeof props.open === "boolean" && typeof props.onOpenChange === "function"
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false)

  const open = isControlled ? (props.open as boolean) : uncontrolledOpen
  const onOpenChange = isControlled
    ? (props.onOpenChange as (open: boolean) => void)
    : setUncontrolledOpen

  const [showPassword, setShowPassword] = React.useState(false)

  const { control, handleSubmit } = useForm<FormValues>({
    resolver: yupResolver(schema),
    defaultValues: {
      email: "",
      password: "",
    },
  })

  const onSubmit: SubmitHandler<FormValues> = async (data) => {
    try {
      const obj = { email: data.email, password: data.password }
      const res = await axiosInstance.post(`/v1/customer/login-customer`, obj)

      if (res.data.success) {
        console.log("Login success:", res.data)
        // TODO: save token, dispatch, redirect
      }
    } catch (error) {
      console.error("Login failed:", error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {!isControlled && (
        <DialogTrigger asChild>
          <Button variant="outline">Login</Button>
        </DialogTrigger>
      )}

      <DialogContent
        className="m-0 p-0 rounded-xl border-none max-w-full w-full"
        style={{ width: "800px", maxWidth: "95vw" }}
      >
        <div className="grid md:grid-cols-2 h-full">
          {/* Left image */}
          <div className="hidden md:block w-full h-full">
            <img
              src="/login-img.png"
              alt="Login Banner"
              className="h-full w-full object-cover"
            />
          </div>

          {/* Right form */}
          <div className="p-4 flex flex-col justify-between h-full">
            <div className="space-y-5">
              <div>
                <DialogTitle className="text-xl font-semibold">
                  Login Now
                </DialogTitle>
                <DialogDescription>
                  Welcome back! Please log in.
                </DialogDescription>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <RHFInput
                  control={control}
                  name="email"
                  type="text"
                  labelinput="Email"
                  mandatory
                  placeholder="Enter your email"
                />

                <div className="relative">
                  <RHFInput
                    control={control}
                    name="password"
                    type={showPassword ? "text" : "password"}
                    labelinput="Password"
                    mandatory
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-9 text-gray-500"
                  >
                    {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                </div>

                <div className="flex justify-between text-sm">
                  <button
                    type="button"
                    className="text-foreground font-medium hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                  <button
                    type="button"
                    className="text-primary font-medium cursor-pointer"
                  >
                    Login With OTP
                  </button>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-primary cursor-pointer hover:bg-primary/90 text-white"
                >
                  Login As Architect
                </Button>
              </form>

              <p className="text-sm text-center text-foreground">
                Don’t have an account?{" "}
                <button className="text-primary font-medium hover:underline cursor-pointer">
                  Register Now
                </button>
              </p>
            </div>

            {/* Footer */}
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
  )
}
