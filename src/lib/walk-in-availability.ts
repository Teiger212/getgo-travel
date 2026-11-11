// The walk-in form's only destination is the n8n webhook (which feeds Twenty).
// Until that backend runs, production hides the form instead of letting staff
// submit leads that can't be delivered. It comes back on its own once both
// env vars are set. Local dev always shows it; previews 404 /staff anyway.

type Env = Record<string, string | undefined>

export function isWalkInConfigured(env: Env = process.env): boolean {
  return Boolean(env.N8N_WALKIN_WEBHOOK_URL?.trim() && env.N8N_WALKIN_SECRET?.trim())
}

export function isWalkInAvailable(env: Env = process.env): boolean {
  return env.VERCEL_ENV !== "production" || isWalkInConfigured(env)
}
