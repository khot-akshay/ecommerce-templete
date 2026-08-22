"use client"

import * as React from "react"
import { useController } from "react-hook-form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Eye, EyeOff, Mail, Plus } from "lucide-react"

interface RHFInputProps {
  control: any
  name: string
  inputType?: "text" | "password" | "otp" | "refferal" | "newsletter"
  disabled?: boolean
  placeholder?: string
  rows?: number
  multiline?: boolean
  label: string
  mandatory?: boolean
  addbtn?: boolean
  label_footer?: string
  button_label?: string

  // handlers
  handlebtnclick?: () => void
  handleResend?: () => void
  handleReferralCode?: () => void
  handleForgotPass?: () => void

  // options
  resendValue?: number
  forgotpassword?: boolean
}

const RHFInput: React.FC<RHFInputProps> = ({
  control,
  name,
  label,
  placeholder,
  inputType = "text",
  mandatory = true,
  disabled,
  rows = 4,
  multiline = false,
  label_footer,
  addbtn = false,
  button_label,
  handlebtnclick,
  handleResend,
  handleReferralCode,
  handleForgotPass,
  resendValue = 0,
  forgotpassword = false,
}) => {
  const [showPassword, setShowPassword] = React.useState(false)
  const [expiryTime, setExpiryTime] = React.useState(
    new Date().getTime() + 2 * 60 * 1000
  )

  const calculateTimeLeft = () => {
    const difference = expiryTime - new Date().getTime()
    if (difference <= 0) return { minutes: 0, seconds: 0 }
    return {
      minutes: Math.floor(difference / 1000 / 60),
      seconds: Math.floor((difference / 1000) % 60),
    }
  }

  const [timeLeft, setTimeLeft] = React.useState(calculateTimeLeft())

  React.useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft())
    }, 1000)
    return () => clearInterval(timer)
  }, [expiryTime])

  const {
    field: { value, onChange },
    fieldState: { invalid, error },
  } = useController({
    name,
    control,
    defaultValue: "",
  })

  const handleSendButton = () => {
    if (handleResend) {
      handleResend()
      setExpiryTime(new Date().getTime() + 2 * 60 * 1000)
    }
  }

  return (
    <div className="w-full space-y-1">
      {/* Label */}
      {label && (
        <label
          htmlFor={name}
          className="block text-sm font-medium text-gray-700"
        >
          {label}
          {mandatory && <span className="text-red-600 ml-1">*</span>}
        </label>
      )}

      {/* Input */}
      <div className="relative">
        {multiline ? (
          <textarea
            id={name}
            value={value ?? ""}
            onChange={onChange}
            disabled={disabled}
            rows={rows}
            placeholder={placeholder || label}
            className={`w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all no-scrollbar outline-none ${invalid ? "border-red-500" : "border-gray-200"
              }`}
          />
        ) : (
          <Input
            id={name}
            value={value ?? ""}
            type={inputType === "password" && showPassword ? "text" : inputType}
            onChange={onChange}
            disabled={disabled}
            style={{ height: "40px" }}
            placeholder={placeholder || label}
            className={`pr-10 ${invalid ? "border-red-500" : ""}`}
          />
        )}

        {/* Password toggle */}
        {inputType === "password" && (
          <button
            type="button"
            onClick={() => setShowPassword((p) => !p)}
            className="absolute cursor-pointer right-2 top-1/2 -translate-y-1/2 text-gray-500"
          >
            {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
          </button>
        )}

        {/* OTP timer / resend */}
        {inputType === "otp" && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">
            {timeLeft.minutes === 0 && timeLeft.seconds === 0 ? (
              <Button
                variant="link"
                size="sm"
                onClick={handleSendButton}
                className="text-blue-600 cursor-pointer"
              >
                Resend OTP
              </Button>
            ) : (
              <span className="text-sm text-gray-500">
                Resend in {timeLeft.minutes}:
                {timeLeft.seconds < 10 ? `0${timeLeft.seconds}` : timeLeft.seconds}
              </span>
            )}
          </div>
        )}

        {/* Referral apply button */}
        {inputType === "refferal" && (
          <Button
            variant="link"
            size="sm"
            onClick={handleReferralCode}
            className="absolute cursor-pointer right-2 top-1/2 -translate-y-1/2 text-blue-600"
          >
            Apply
          </Button>
        )}

        {/* Newsletter input */}
        {inputType === "newsletter" && (
          <>
            <Mail className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500" />
            <Button
              type="submit"
              className="absolute cursor-pointer right-2 top-1/2 -translate-y-1/2 rounded-full bg-blue-600 text-white"
            >
              Submit
            </Button>
          </>
        )}
      </div>

      {/* Error */}
      {error && <p className="text-xs text-red-500">{error.message}</p>}

      {/* Footer text */}
      {label_footer && (
        <p className="text-xs text-muted-foreground">{label_footer}</p>
      )}

      {/* Add extra button */}
      {addbtn && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handlebtnclick}
          className="flex cursor-pointer items-center space-x-1 text-blue-600"
        >
          <Plus size={16} />
          <span>{button_label}</span>
        </Button>
      )}

      {/* Forgot password link */}
      {forgotpassword && handleForgotPass && (
        <button
          type="button"
          onClick={handleForgotPass}
          className="text-xs cursor-pointer text-blue-600 hover:underline"
        >
          Forgot Password?
        </button>
      )}
    </div>
  )
}

export default RHFInput
