'use client'

import { useSyncExternalStore } from 'react'
import { loadTheme, saveTheme } from './storage'

export const THEMES = ['light', 'dark', 'system'] as const
export type ThemeChoice = (typeof THEMES)[number]

const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined'
const listeners = new Set<() => void>()

const getDevice = () =>
  isBrowser && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null

const getChoice = (): ThemeChoice => {
  if (!isBrowser) return 'system'
  const saved = loadTheme()
  return THEMES.includes(saved as ThemeChoice) ? (saved as ThemeChoice) : 'system'
}

const resolveTheme = (choice: ThemeChoice): 'light' | 'dark' =>
  choice === 'dark' || (choice === 'system' && Boolean(getDevice()?.matches)) ? 'dark' : 'light'

const isDark = () => {
  if (!isBrowser) return false
  return document.documentElement.getAttribute('data-theme') === 'dark'
}

function applyTheme(choice: ThemeChoice = getChoice()) {
  if (!isBrowser) return
  const root = document.documentElement
  const nextTheme = resolveTheme(choice)
  root.setAttribute('data-theme', nextTheme)
  root.classList.toggle('dark', nextTheme === 'dark')
  root.style.colorScheme = nextTheme
  listeners.forEach((notify) => notify())
}

if (isBrowser) {
  applyTheme(getChoice())
  getDevice()?.addEventListener('change', () => applyTheme())
  window.addEventListener('storage', (event) => {
    if (event.key === 'uims.theme' || event.key === null) applyTheme()
  })
}

export function setTheme(choice: ThemeChoice) {
  saveTheme(choice)
  applyTheme(choice)
}

const subscribe = (notify: () => void) => {
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
  }
}

export function useTheme() {
  return {
    choice: useSyncExternalStore(subscribe, getChoice, () => 'system' as ThemeChoice),
    dark: useSyncExternalStore(subscribe, isDark, () => false),
    setTheme,
  }
}
