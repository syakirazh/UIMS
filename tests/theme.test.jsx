// Light and dark theme: the button on every page, the choice on My Profile, and what is remembered
import { readFileSync } from 'node:fs'
import { BrowserRouter } from 'react-router-dom'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { ToastProvider } from '../src/components/Toast'
import { AppProvider } from '../src/context/AppContext'
import { initialData } from '../src/data/mockData'
import { setTheme } from '../src/lib/theme'

const user = userEvent.setup()
const shown = () => document.documentElement.dataset.theme
const saved = () => localStorage.getItem('uims.theme')

function open(path, username) {
  const account = initialData.users.find((u) => u.username === username)
  if (account) sessionStorage.setItem('uims.userId', account.user_id)
  window.history.replaceState(null, '', path)
  return render(<BrowserRouter><AppProvider><ToastProvider><App /></ToastProvider></AppProvider></BrowserRouter>)
}

beforeEach(() => { act(() => setTheme('light')); localStorage.clear() })

describe('theme button', () => {
  it.each([
    ['/', undefined], ['/login', undefined], ['/register', undefined],
    ['/app', 'aisyah'], ['/app', 'rahman'], ['/app', 'admin'],
  ])('switches %s to dark and back (%s)', async (path, username) => {
    open(path, username)
    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
    expect([shown(), saved()]).toEqual(['dark', 'dark'])
    await user.click(screen.getByRole('button', { name: 'Switch to light theme' }))
    expect([shown(), saved()]).toEqual(['light', 'light'])
  })

  it('follows a change made in another tab', () => {
    open('/login')
    localStorage.setItem('uims.theme', 'dark')
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: 'uims.theme' })) })
    expect(shown()).toBe('dark')
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeTruthy()
  })

  it('still works for the visit when the browser blocks storage', async () => {
    open('/login')
    const blocked = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
    blocked.mockRestore()
    expect(shown()).toBe('dark')
  })
})

describe('theme on My Profile', () => {
  it.each(['aisyah', 'rahman', 'admin'])('lets %s choose', async (username) => {
    open('/app/profile', username)
    expect(screen.getByRole('radio', { name: 'Same as device' }).checked).toBe(true)
    await user.click(screen.getByRole('radio', { name: 'Dark' }))
    expect([shown(), saved()]).toEqual(['dark', 'dark'])
    expect(screen.getByRole('radio', { name: 'Dark' }).checked).toBe(true)
    await user.click(screen.getByRole('radio', { name: 'Same as device' }))
    expect([shown(), saved()]).toEqual(['light', 'system'])
  })
})

// public/theme.js runs before the app and repeats its rule, so check the two agree
describe('theme before the page is drawn', () => {
  const start = (choice, deviceIsDark) => {
    if (choice) localStorage.setItem('uims.theme', choice)
    new Function('matchMedia', readFileSync('public/theme.js', 'utf8'))(() => ({ matches: deviceIsDark }))
    return shown()
  }
  it.each([
    [null, false, 'light'], [null, true, 'dark'], ['system', true, 'dark'], ['system', false, 'light'],
    ['light', true, 'light'], ['dark', false, 'dark'],
  ])('choice %s, dark device %s: %s', (choice, deviceIsDark, expected) => {
    expect(start(choice, deviceIsDark)).toBe(expected)
  })
})
