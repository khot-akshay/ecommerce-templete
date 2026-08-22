"use client"

import React, { useState, useEffect } from "react"
import { useController, Controller } from "react-hook-form"
import OTPInput from "react-otp-input"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface RHFOTPInputProps {
  name: string
  control: any
  handleResetOTP: () => void
  resendCount: number
  otpCount?: number
  mandatory?: boolean
  labelinput?: string
}

const RHFOTPInput: React.FC<RHFOTPInputProps> = ({
  control,
  name,
  handleResetOTP,
  resendCount,
  otpCount = 6,
  mandatory,
  labelinput,
}) => {
  const {
    field: { value, onChange },
    fieldState: { invalid, error },
  } = useController({
    name,
    control,
    defaultValue: "",
  })

  const [expiryTime, setExpiryTime] = useState(
    new Date().getTime() +  60 * 1000
  )
  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft())

  function calculateTimeLeft() {
    const difference = expiryTime - new Date().getTime()
    if (difference <= 0) return { minutes: 0, seconds: 0 }

    return {
      minutes: Math.floor(difference / 1000 / 60),
      seconds: Math.floor((difference / 1000) % 60),
    }
  }

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft())
    }, 1000)
    return () => clearInterval(timer)
  }, [expiryTime, resendCount])

  useEffect(() => {
    setExpiryTime(new Date().getTime() +  60 * 1000)
  }, [resendCount])

  const handleNumericChange = (otp: string) => {
    const numericOtp = otp.replace(/[^0-9]/g, "")
    onChange(numericOtp)
  }

  return (
    <div className="w-full">
      

      <Controller
        name={name}
        control={control}
        render={({ field }) => (
            <OTPInput
            value={field.value}
            numInputs={otpCount}
            renderInput={(props) => (
              <input
                {...props}
                maxLength={1}
                className={cn(
                  "rounded-lg border border-muted-foreground bg-background text-xl text-center font-semibold tracking-widest outline-none transition",
                  "focus:ring-2 focus:ring-primary focus:border-primary",
                  invalid && "border-destructive"
                )}
              />
            )}
            inputStyle={{
              width: "2.7rem",   // same as w-12
              height: "2.7rem",  // same as h-12
            }}
            containerStyle="flex gap-3 justify-center"
            shouldAutoFocus={false}
            onChange={handleNumericChange}
          />
          
        )}
      />

      {invalid && (
        <p className="mt-1 text-xs flex item-center justify-center font-medium text-red-500">
          {error?.message || "Invalid OTP"}
        </p>
      )}

      {timeLeft.minutes === 0 && timeLeft.seconds === 0 ? (
        <div className="flex justify-start mt-3">
         Don’t receive the code? &nbsp; <Button
            variant="link"
            className="text-primary p-0 h-auto cursor-pointer"
            onClick={handleResetOTP}
          >
           Resend Code
          </Button>
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground text-center">
          Don’t receive the code? Resend OTP in {timeLeft.minutes}:
          {timeLeft.seconds < 10 ? `0${timeLeft.seconds}` : timeLeft.seconds}
        </p>
      )}
    </div>
  )
}

export default RHFOTPInput
