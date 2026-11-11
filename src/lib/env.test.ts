import { describe, expect, it } from "vitest"
import { decrypted, productionOnly } from "./env"

describe("decrypted", () => {
  it("returns a plain value unchanged", () => {
    expect(decrypted("https://abc@o1.ingest.us.sentry.io/2")).toBe(
      "https://abc@o1.ingest.us.sentry.io/2",
    )
  })

  it("treats a value dotenvx could not decrypt as unset", () => {
    expect(decrypted("encrypted:BIQWuEQzt3Cnhi5R8")).toBeUndefined()
  })

  it("treats empty and missing values as unset", () => {
    expect(decrypted("")).toBeUndefined()
    expect(decrypted(undefined)).toBeUndefined()
  })
})

describe("productionOnly", () => {
  it("returns the value on Vercel production", () => {
    expect(productionOnly("G-ABC123", "production")).toBe("G-ABC123")
  })

  it("hides the value on previews, CI and local builds", () => {
    expect(productionOnly("G-ABC123", "preview")).toBeUndefined()
    expect(productionOnly("G-ABC123", "development")).toBeUndefined()
    expect(productionOnly("G-ABC123", undefined)).toBeUndefined()
  })

  it("hides an undecrypted value even on production", () => {
    expect(productionOnly("encrypted:BCZ6K0cO", "production")).toBeUndefined()
  })
})
