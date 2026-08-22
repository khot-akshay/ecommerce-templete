"use client"

import * as React from "react"
import Login from "./Login"
import LoginWithOTP from "./LoginWithOTP"
import Register from "./Register"
import ForgotPassword from "./ForgotPassword"

type AuthType = 'login' | 'login-otp' | 'register' | 'forgot-password'

type AuthManagerProps = {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  defaultAuthType?: AuthType
}

export default function AuthManager(props: AuthManagerProps) {
  const [authType, setAuthType] = React.useState<AuthType>(props.defaultAuthType || 'login')
  const [isOpen, setIsOpen] = React.useState(props.open || false)

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open)
    props.onOpenChange?.(open)
  }

  const switchToLogin = () => setAuthType('login')
  const switchToLoginOTP = () => setAuthType('login-otp')
  const switchToRegister = () => setAuthType('register')
  const switchToForgotPassword = () => setAuthType('forgot-password')

  const renderAuthComponent = () => {
    switch (authType) {
      case 'login':
        return (
          <Login
            open={isOpen}
            onOpenChange={handleOpenChange}
            onSwitchToOTP={switchToLoginOTP}
            onSwitchToRegister={switchToRegister}
            onSwitchToForgotPassword={switchToForgotPassword}
          />
        )
      case 'login-otp':
        return (
          <LoginWithOTP
            open={isOpen}
            onOpenChange={handleOpenChange}
            onSwitchToLogin={switchToLogin}
            onSwitchToRegister={switchToRegister}
          />
        )
      case 'register':
        return (
          <Register
            open={isOpen}
            onOpenChange={handleOpenChange}
            onSwitchToLogin={switchToLogin}
            onSwitchToLoginOTP={switchToLoginOTP}
          />
        )
      case 'forgot-password':
        return (
          <ForgotPassword
            open={isOpen}
            onOpenChange={handleOpenChange}
            onSwitchToLogin={switchToLogin}
          />
        )
      default:
        return null
    }
  }

  return renderAuthComponent()
}

// Usage example:
// <AuthManager defaultAuthType="login" />
// <AuthManager open={isOpen} onOpenChange={setIsOpen} defaultAuthType="register" />
