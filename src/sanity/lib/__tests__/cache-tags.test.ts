import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { schemaTypes } from "@/sanity/schemas"
import { CACHE_TAGS, TAGS_BY_TYPE, tagsForType } from "../cache-tags"

const documentTypes = schemaTypes.filter((t) => t.type === "document").map((t) => t.name)

describe("tagsForType()", () => {
  it.each(documentTypes)("maps schema document type %s", (type) => {
    expect(Object.hasOwn(TAGS_BY_TYPE, type)).toBe(true)
  })

  it("only maps to tags that fetches can use", () => {
    for (const tags of Object.values(TAGS_BY_TYPE)) {
      for (const tag of tags) expect(CACHE_TAGS).toContain(tag)
    }
  })

  it("revalidates pages that dereference a blog author", () => {
    expect(tagsForType("blogAuthor")).toEqual(["blogAuthor"])
  })

  it("revalidates nothing for unknown types (no catch-all tag)", () => {
    expect(tagsForType("sanity.imageAsset")).toEqual([])
  })

  it("is tracked by the Sanity webhook filter for every type that revalidates something", () => {
    const script = readFileSync(
      path.resolve(__dirname, "../../../../scripts/setup-sanity-revalidate-webhook.mjs"),
      "utf8",
    )
    const block = script.match(/const TRACKED_TYPES = \[([\s\S]*?)\]/)?.[1] ?? ""
    const tracked = [...block.matchAll(/"([^"]+)"/g)].map((m) => m[1])

    const revalidating = Object.entries(TAGS_BY_TYPE)
      .filter(([, tags]) => tags.length > 0)
      .map(([type]) => type)
    expect(tracked).toEqual(expect.arrayContaining(revalidating))
  })
})
