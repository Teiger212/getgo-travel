import { describe, expect, it } from "vitest"
import { isWalkInAvailable, isWalkInConfigured } from "@/lib/walk-in-availability"

const backend = { N8N_WALKIN_WEBHOOK_URL: "https://n8n.example/hook", N8N_WALKIN_SECRET: "s" }

describe("isWalkInConfigured", () => {
  it("needs both the webhook URL and the secret", () => {
    expect(isWalkInConfigured(backend)).toBe(true)
    expect(isWalkInConfigured({ N8N_WALKIN_WEBHOOK_URL: backend.N8N_WALKIN_WEBHOOK_URL })).toBe(
      false,
    )
    expect(isWalkInConfigured({ N8N_WALKIN_SECRET: "s" })).toBe(false)
    expect(isWalkInConfigured({ N8N_WALKIN_WEBHOOK_URL: " ", N8N_WALKIN_SECRET: " " })).toBe(false)
  })
})

describe("isWalkInAvailable", () => {
  it("hides the form in production until the backend is configured", () => {
    expect(isWalkInAvailable({ VERCEL_ENV: "production" })).toBe(false)
    expect(isWalkInAvailable({ VERCEL_ENV: "production", ...backend })).toBe(true)
  })

  it("always shows it outside production", () => {
    expect(isWalkInAvailable({})).toBe(true)
  })
})
