// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { onRequest } from '../functions/api/[[path]].js'

describe('Cloudflare /api proxy security checks', () => {
  it('rejects disallowed HTTP methods', async () => {
    const res = await onRequest({
      request: new Request('https://uims.example/api/state', { method: 'DELETE' }),
      env: { API_ORIGIN: 'http://127.0.0.1:4000', PROXY_KEY: 'test-key' },
    })
    expect(res.status).toBe(405)
  })

  it('rejects cross-origin POST requests', async () => {
    const res = await onRequest({
      request: new Request('https://uims.example/api/login', {
        method: 'POST',
        headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
        body: '{}',
      }),
      env: { API_ORIGIN: 'http://127.0.0.1:4000', PROXY_KEY: 'test-key' },
    })
    expect(res.status).toBe(403)
  })

  it('rejects payloads exceeding 1 MB resume limit', async () => {
    const res = await onRequest({
      request: new Request('https://uims.example/api/resume', {
        method: 'POST',
        headers: {
          Origin: 'https://uims.example',
          'X-UIMS': '1',
          'Content-Type': 'application/pdf',
          'Content-Length': String(2_000_000),
        },
        body: 'x',
      }),
      env: { API_ORIGIN: 'http://127.0.0.1:4000', PROXY_KEY: 'test-key' },
    })
    expect(res.status).toBe(413)
  })
})
