import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { setTheme } from '../src/lib/theme'

const shown = () => document.documentElement.dataset.theme
const saved = () => localStorage.getItem('uims.theme')

beforeEach(() => {
  localStorage.clear()
  setTheme('light')
})

describe('theme state and bootstrap', () => {
  it('switches between light and dark and persists to localStorage', () => {
    expect([shown(), saved()]).toEqual(['light', 'light'])
    setTheme('dark')
    expect([shown(), saved()]).toEqual(['dark', 'dark'])
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    setTheme('light')
    expect([shown(), saved()]).toEqual(['light', 'light'])
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('has the synchronous bootstrap script in public/uims-theme-bootstrap.js', () => {
    const script = readFileSync('public/uims-theme-bootstrap.js', 'utf8')
    expect(script).toContain('uims.theme')
    expect(script).toContain('data-theme')
  })
})
