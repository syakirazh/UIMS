import { useSyncExternalStore } from 'react'
import { loadTheme, saveTheme } from './storage'

// Light or dark. Each person's choice is kept in their own browser; without one, UIMS follows the
// device. index.css holds the colours, and public/theme.js sets the theme before the page is drawn.
export const THEMES = ['light', 'dark', 'system']

const root = document.documentElement
const device = window.matchMedia?.('(prefers-color-scheme: dark)')
const listeners = new Set()

const getChoice = () => {
  const saved = loadTheme()
  return THEMES.includes(saved) ? saved : 'system'
}
const isDark = () => root.dataset.theme === 'dark'

function refresh(choice = getChoice()) {
  const theme = choice === 'dark' || (choice === 'system' && device?.matches) ? 'dark' : 'light'
  if (root.dataset.theme !== theme) {
    // Everything changes at once: colours that fade can be left behind, for example in a background tab
    root.dataset.switching = ''
    root.dataset.theme = theme
    void root.offsetHeight // applies the new colours before fading is allowed again
    delete root.dataset.switching
  }
  listeners.forEach((tell) => tell())
}

// The device changed, or another tab did
device?.addEventListener('change', () => refresh())
window.addEventListener('storage', () => refresh())

export function setTheme(choice) {
  saveTheme(choice)
  refresh(choice) // also works for this visit when storage is blocked
}

const subscribe = (tell) => { listeners.add(tell); return () => listeners.delete(tell) }

export function useTheme() {
  return { choice: useSyncExternalStore(subscribe, getChoice), dark: useSyncExternalStore(subscribe, isDark), setTheme }
}
