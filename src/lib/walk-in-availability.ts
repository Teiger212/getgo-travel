// Walk-ins go to the n8n webhook (which feeds Twenty) when it is configured,
// and otherwise to the team inbox by email, through the contact form's Resend
// sender. Production hides the form only when neither can deliver. Local dev
// always shows it; previews 404 /staff anyway.

type Env = Record<string, string | undefined>

export function isWalkInConfigured(env: Env = process.env): boolean {
  return Boolean(env.N8N_WALKIN_WEBHOOK_URL?.trim() && env.N8N_WALKIN_SECRET?.trim())
}

/** The same two variables `submitContactEnquiryByEmail` needs to send. */
export function isWalkInEmailConfigured(env: Env = process.env): boolean {
  return Boolean(env.RESEND_API_KEY?.trim() && env.RESEND_FROM_EMAIL?.trim())
}

export function isWalkInAvailable(env: Env = process.env): boolean {
  return env.VERCEL_ENV !== "production" || isWalkInConfigured(env) || isWalkInEmailConfigured(env)
}
