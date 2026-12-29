'use client'

import { useEffect, useState } from 'react'

const DEFAULT_STEPS = [
  'Connecting to USAS portal...',
  'Checking your session...',
  'Preparing your workspace...',
]

export default function LoadingScreen({ steps = DEFAULT_STEPS }: { steps?: string[] }) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (steps.length <= 1) return undefined
    const timer = setInterval(() => {
      setStep((prev) => (prev + 1) % steps.length)
    }, 1600)
    return () => clearInterval(timer)
  }, [steps.length])

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[100svh] flex-col items-center justify-center bg-canvas px-4 text-center transition-colors duration-200"
    >
      <div className="flex h-12 w-12 shrink-0 aspect-square items-center justify-center rounded-xl bg-[#012951] shadow-[var(--shadow-card)] animate-pulse">
        <img
          src="/uims-brand-mark.svg"
          alt="USAS Internship"
          className="h-7 w-7 shrink-0"
        />
      </div>
      <p className="mt-3 text-sm font-semibold tracking-tight text-ink">USAS Internship</p>
      <div className="mt-3.5 h-1 w-40 overflow-hidden rounded-full bg-line">
        <div className="h-full w-2/5 rounded-full bg-gold-500 animate-loader-slide" />
      </div>
      <p key={step} className="mt-2.5 text-xs text-muted animate-fade-in">
        {steps[step]}
      </p>
    </div>
  )
}
