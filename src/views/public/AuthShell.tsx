'use client'

import { useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import LogoLink from '@/components/layout/LogoLink'
import ThemeButton from '@/components/theme/ThemeButton'
import { useTheme } from '@/lib/theme'
import { usePageTitle } from '../../lib/usePageTitle'

const STORAGE_KEY = 'uims.authSplit'
const DEFAULT_SPLIT = 48
const MIN_SPLIT = 30
const MAX_SPLIT = 60

const clampSplit = (value: number) => Math.min(MAX_SPLIT, Math.max(MIN_SPLIT, value))

export default function AuthShell({ tabTitle, title, subtitle, children, footer }: any) {
  usePageTitle(tabTitle)
  const { dark } = useTheme()
  const containerRef = useRef<HTMLDivElement>(null)
  const [splitPct, setSplitPct] = useState(DEFAULT_SPLIT)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(STORAGE_KEY))
      if (Number.isFinite(saved) && saved >= MIN_SPLIT && saved <= MAX_SPLIT) {
        setSplitPct(saved)
      }
    } catch { /* ignore storage errors */ }
  }, [])

  useEffect(() => {
    if (!dragging) return undefined
    const handleMove = (event: PointerEvent) => {
      const rect = containerRef.current?.getBoundingClientRect()
      if (!rect || rect.width <= 0) return
      const next = clampSplit(((event.clientX - rect.left) / rect.width) * 100)
      setSplitPct(next)
    }
    const handleUp = () => {
      setDragging(false)
      setSplitPct((current) => {
        try { localStorage.setItem(STORAGE_KEY, String(Math.round(current * 10) / 10)) } catch { /* ignore */ }
        return current
      })
    }
    document.body.style.userSelect = 'none'
    document.body.style.cursor = 'col-resize'
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    return () => {
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
    }
  }, [dragging])

  return (
    <div
      ref={containerRef}
      className="min-h-dvh bg-canvas lg:flex lg:h-dvh lg:overflow-hidden"
    >
      {/* USAS navy brand panel, dark in both themes */}
      <div
        className="relative hidden shrink-0 flex-col justify-between overflow-hidden border-r border-white/10 bg-[#012951] p-10 text-white lg:flex xl:p-12"
        style={{ width: `${splitPct}%` }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: 'radial-gradient(55% 55% at 100% 0%, rgba(236, 195, 31, 0.16) 0%, transparent 65%)',
          }}
        />
        <div className="relative">
          <LogoLink variant="light" className="origin-left scale-125" />
        </div>
        <div className="relative max-w-md animate-fade-in">
          <div className="flex items-center gap-2.5">
            <img
              src="/usas-logo.png"
              alt="Universiti Sultan Azlan Shah crest"
              className="h-7 w-auto shrink-0 object-contain drop-shadow-sm"
            />
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#ecc31f]">
              Universiti Sultan Azlan Shah
            </p>
          </div>
          <h2 className="mt-3 font-display text-2xl font-bold leading-snug text-white sm:text-3xl">
            Industrial training, without the paperwork chase.
          </h2>
          <ul className="mt-6 space-y-3 text-sm text-white/75">
            <li className="flex items-center gap-2.5">
              <Check size={16} className="shrink-0 text-[#ecc31f]" />
              Browse verified host companies across Malaysia
            </li>
            <li className="flex items-center gap-2.5">
              <Check size={16} className="shrink-0 text-[#ecc31f]" />
              Track applications and supervisor feedback live
            </li>
            <li className="flex items-center gap-2.5">
              <Check size={16} className="shrink-0 text-[#ecc31f]" />
              Finish with official placement records
            </li>
          </ul>
        </div>
        <p className="relative text-xs text-white/50">
          © 2026 Universiti Sultan Azlan Shah
        </p>
      </div>

      {/* Draggable split handle (desktop only, double-click resets) */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize panel"
        aria-valuemin={MIN_SPLIT}
        aria-valuemax={MAX_SPLIT}
        aria-valuenow={Math.round(splitPct)}
        title="Drag to resize - Double-click to reset"
        onPointerDown={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDoubleClick={() => {
          setSplitPct(DEFAULT_SPLIT)
          try { localStorage.setItem(STORAGE_KEY, String(DEFAULT_SPLIT)) } catch { /* ignore */ }
        }}
        className="group relative z-10 -mx-1.5 hidden w-3 shrink-0 cursor-col-resize items-center justify-center lg:flex"
      >
        <span
          className={`h-full w-0.5 transition-colors duration-150 ${
            dragging ? 'bg-gold-500' : 'bg-transparent group-hover:bg-gold-500/70'
          }`}
        />
      </div>

      <div className="flex min-h-dvh min-w-0 flex-1 flex-col bg-surface px-6 py-5 transition-colors duration-300 sm:px-10 lg:h-dvh lg:overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <LogoLink variant={dark ? 'light' : 'dark'} />
          </div>
          <ThemeButton className="ml-auto" />
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm animate-fade-in py-4">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-[26px]">{title}</h1>
            {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
            <div className="mt-6">{children}</div>
            {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
          </div>
        </div>
      </div>
    </div>
  )
}
