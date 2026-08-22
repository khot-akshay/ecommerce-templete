"use client"

import * as React from "react"

type Step = {
  id: string
  label: string
}

type StepperProps = {
  steps: Step[]
  currentStepIndex: number
  className?: string
}

export function Stepper({ steps, currentStepIndex, className }: StepperProps) {
  return (
    <nav className={`w-full ${className || ""}`} aria-label="Progress">
      <ol className="flex items-center justify-center w-full">
        {steps.map((step, index) => {
          const isActive = index === currentStepIndex
          const isCompleted = index < currentStepIndex
          const isHighlighted = index <= currentStepIndex // current + previous

          return (
            <li key={step.id} className="flex items-center">
              <div className="flex items-center gap-2">
                <span
                  className={`flex items-center justify-center w-6 h-6 rounded-full border text-[11px] transition-colors duration-200
                    ${
                      isCompleted
                        ? "bg-primary border-primary text-primary-foreground"
                        : isActive
                        ? "border-primary text-primary"
                        : "border-muted-foreground/40 text-muted-foreground"
                    }`}
                  aria-hidden="true"
                >
                  {isCompleted ? (
                    // check icon
                    <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5">
                      <path d="M16.25 6.25L8.125 14.375L3.75 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    <span className="leading-none">{index + 1}</span>
                  )}
                </span>

                <span
                  className={`text-sm font-medium transition-colors duration-200 ${
                    isHighlighted ? "text-primary font-semibold" : "text-muted-foreground"
                  }`}
                >
                  {step.label}
                </span>
              </div>

              {index !== steps.length - 1 && (
                <span
                  className={`mx-3 w-12 sm:w-20 h-[2px] transition-colors duration-200 ${
                    isHighlighted ? "bg-primary" : "bg-muted-foreground/30"
                  }`}
                ></span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export default Stepper
