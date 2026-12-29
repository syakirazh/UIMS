import { NextResponse } from 'next/server'

const startedAt = Date.now()

export async function GET() {
  const uptimeSeconds = Math.floor((Date.now() - startedAt) / 1000)
  const useServer = process.env.NEXT_PUBLIC_USE_SERVER === 'true'

  return NextResponse.json(
    {
      status: 'ok',
      service: 'uims-web',
      mode: useServer ? 'server' : 'demo',
      uptimeSeconds,
      timestamp: new Date().toISOString(),
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  )
}
