// Runs before every test file: gives the tests a browser-like page and resets it after each test
import 'fake-indexeddb/auto'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

// The server tests run without a page
if (typeof window !== 'undefined') {
  window.scrollTo = vi.fn()
  URL.createObjectURL = () => 'blob:test'

  afterEach(() => {
    cleanup()
    localStorage.clear()
    sessionStorage.clear()
    window.history.replaceState(null, '', '/')
  })
}
