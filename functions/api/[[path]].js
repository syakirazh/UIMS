// Runs on Cloudflare: passes /api requests from the website to the UIMS server, so the browser
// only ever talks to one address. Settings, kept in the Cloudflare project:
//   API_ORIGIN   the server's address, e.g. https://server.example.com
//   PROXY_KEY    secret. The server knows its SHA-256 hash and refuses requests without it.
const PASSED_ON = ['Accept', 'Content-Type', 'Cookie', 'X-UIMS']
const MAX_BYTES = 1_100_000 // a resume is at most 1 MB

const refuse = (status, error) => Response.json({ result: { ok: false, error } }, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
})

export async function onRequest({ request, env }) {
  const { origin, pathname, search } = new URL(request.url)
  if (!['GET', 'HEAD', 'POST'].includes(request.method)) return refuse(405, 'This request is not allowed.')
  // A browser names the website a POST comes from. Other websites may not send any.
  if (request.method === 'POST' && (request.headers.get('Origin') ?? origin) !== origin) return refuse(403, 'This request is not allowed.')
  if (Number(request.headers.get('Content-Length')) > MAX_BYTES) return refuse(413, 'This is too large. A resume must be under 1 MB.')

  const headers = new Headers()
  for (const name of PASSED_ON) {
    const value = request.headers.get(name)
    if (value !== null) headers.set(name, value)
  }
  headers.set('X-Proxy-Key', env.PROXY_KEY)
  headers.set('X-Visitor-Address', request.headers.get('CF-Connecting-IP') || '')
  try {
    return await fetch(env.API_ORIGIN + pathname + search, {
      method: request.method, headers, body: request.body, redirect: 'manual', duplex: 'half',
    })
  } catch (error) {
    console.error(JSON.stringify({ message: 'server did not answer', error: String(error), path: pathname }))
    return refuse(502, 'The UIMS server did not answer. Try again in a moment.')
  }
}
