export interface EmailNotificationPayload {
  to: string
  subject: string
  bodyText: string
  category: 'application_status' | 'resume_review' | 'placement_confirmed' | 'evaluation_recorded' | 'account'
}

export interface EmailDispatchResult {
  sent: boolean
  provider: 'resend' | 'console'
  error?: string
}

// Resend when RESEND_API_KEY is set; otherwise log metadata only, for local dev.
export async function sendEmailNotification(payload: EmailNotificationPayload): Promise<EmailDispatchResult> {
  const apiKey = process.env.RESEND_API_KEY
  const fromAddress = process.env.EMAIL_FROM || 'UIMS USAS <no-reply@uims.usas.edu.my>'

  if (!apiKey) {
    console.info(`[email:dev] category=${payload.category} subject="${payload.subject}"`)
    return { sent: true, provider: 'console' }
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [payload.to],
        subject: payload.subject,
        text: payload.bodyText,
      }),
      signal: AbortSignal.timeout(10_000),
    })

    if (!response.ok) {
      return { sent: false, provider: 'resend', error: `Resend responded with HTTP ${response.status}` }
    }
    return { sent: true, provider: 'resend' }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown email dispatch error'
    return { sent: false, provider: 'resend', error: message }
  }
}
