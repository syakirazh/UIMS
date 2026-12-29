// Runs on Cloudflare: passes /api requests from the website to the UIMS server, so the browser
// only ever talks to one address. Settings, kept in the Cloudflare project:
//   API_ORIGIN   the server's address, e.g. https://server.example.com
//   PROXY_KEY    secret. The server knows its SHA-256 hash and refuses requests without it.
const PASSED_ON = ['Accept', 'Content-Type', 'Cookie', 'User-Agent', 'X-UIMS']
const MAX_BYTES = 1_100_000 // a resume is at most 1 MB

const refuse = (status, error) => Response.json({ result: { ok: false, error } }, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
})

export async function onRequest({ request, env }) {
  const { origin, pathname, search } = new URL(request.url)
  const hasBody = request.method === 'POST'
  if (!['GET', 'HEAD', 'POST'].includes(request.method)) return refuse(405, 'This request is not allowed.')
  if (!env.API_ORIGIN || !env.PROXY_KEY) {
    console.error(JSON.stringify({ message: 'missing proxy configuration', path: pathname }))
    return refuse(500, 'The UIMS server is not configured properly.')
  }
  // A browser names the website a POST comes from. Other websites may not send any.
  if (hasBody && (request.headers.get('Origin') ?? origin) !== origin) return refuse(403, 'This request is not allowed.')
  if (hasBody && request.headers.get('X-UIMS') !== '1') return refuse(403, 'This request is not allowed.')
  if (hasBody) {
    const rawLength = request.headers.get('Content-Length')
    if (rawLength !== null && (!/^\d+$/.test(rawLength.trim()) || Number(rawLength) > MAX_BYTES)) {
      return refuse(413, 'This is too large. A resume must be under 1 MB.')
    }
  }

  let targetOrigin
  try {
    targetOrigin = new URL(env.API_ORIGIN)
    const isLocalTest = targetOrigin.hostname === '127.0.0.1' || targetOrigin.hostname === 'localhost'
    if (targetOrigin.protocol !== 'https:' && !(isLocalTest && targetOrigin.protocol === 'http:')) {
      throw new Error('invalid scheme')
    }
  } catch {
    console.error(JSON.stringify({ message: 'invalid API_ORIGIN', path: pathname }))
    return refuse(500, 'The UIMS server is not configured properly.')
  }

  const headers = new Headers()
  for (const name of PASSED_ON) {
    const value = request.headers.get(name)
    if (value !== null) headers.set(name, value)
  }
  headers.set('X-Proxy-Key', env.PROXY_KEY)
  headers.set('X-Visitor-Address', request.headers.get('CF-Connecting-IP') || '')
  try {
    const upstream = await fetch(`${targetOrigin.origin}${pathname}${search}`, {
      method: request.method,
      headers,
      redirect: 'manual',
      ...(hasBody ? { body: request.body, duplex: 'half' } : {}),
      ...(pathname === '/api/events' ? {} : { signal: AbortSignal.timeout(30_000) }),
    })
    const outHeaders = new Headers(upstream.headers)
    if (!outHeaders.has('X-Content-Type-Options')) outHeaders.set('X-Content-Type-Options', 'nosniff')
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: outHeaders,
    })
  } catch (error) {
    console.error(JSON.stringify({ message: 'server did not answer', error: String(error), path: pathname }))
    return refuse(502, 'The UIMS server did not answer. Try again in a moment.')
  }
}
