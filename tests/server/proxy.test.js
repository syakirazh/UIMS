// @vitest-environment node
// The published server only answers requests that came through our own website
import { expect, it } from 'vitest'
import { hashToken } from '../../server/passwords.js'
import { startServer } from './start.js'

const server = startServer({ proxyKeyHash: hashToken('the-shared-key'), secure: true })

it('refuses requests that did not come through the website', async () => {
  const { request } = server.browser()
  expect((await request('/state')).status).toBe(403)
  expect((await request('/state', { headers: { 'X-Proxy-Key': 'wrong' } })).status).toBe(403)
  expect((await request('/state', { headers: { 'X-Proxy-Key': 'the-shared-key' } })).status).toBe(200)
})

it('sends the cookie over https only, and counts attempts per visitor', async () => {
  const browser = server.browser()
  const login = (address, password) => browser.request('/login', {
    body: { id: 'I21200001', password }, headers: { 'X-Proxy-Key': 'the-shared-key', 'X-Visitor-Address': address },
  })
  for (let i = 0; i < 10; i += 1) await login('10.0.0.1', 'guess')
  expect((await login('10.0.0.1', 'uims2026')).result.ok).toBe(false)
  expect((await login('10.0.0.2', 'uims2026')).result.ok).toBe(true)
  expect(browser.setCookie).toMatch(/Secure/)
})
