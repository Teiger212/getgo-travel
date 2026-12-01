/**
 * Audit Sanity content for competitor mentions and outbound links.
 *
 * Content rule (CLAUDE.md): never name or link another agency, tour
 * operator, OTA or cruise-booking site. Exits 1 on any hit, so it can gate
 * imports and content sweeps.
 *
 * Usage: pnpm exec tsx scripts/audit-competitor-mentions.ts [--dataset staging]
 * Reads the public dataset; no token needed.
 */
import { createClient } from "next-sanity"

/** Competitor names and domains. Add new ones as they turn up. */
const COMPETITORS = [
  /vietnam\s*escape(\s*tours)?/i,
  /escape\s*sails/i,
  /tony\s*travel/i,
  /vietnamescapetours/i,
]

/**
 * Products we resell that a competitor operates. Their own docs may name the
 * operator and its boat as plain facts; links are still flagged. Matched
 * against the Sanity document ID (parent and every translation).
 */
const OPERATED_BY_COMPETITOR = [
  "vietnamescape-halong-bay-luxury-cruise", // Escape Sails, Vietnam Escape Tours
  "vietnamescape-luxury-lan-ha-bay-day-cruise", // Escape Sails, Vietnam Escape Tours
  "indochina-halong-bay-luxury-cruise", // Escape Sails (staging copy)
]

/** Any outbound link that is not ours is suspect in product copy. */
const EXTERNAL_LINK = /https?:\/\/(?!(?:www\.)?getgotravel\.com\.vn)(?!cdn\.sanity\.io)[^\s)"'\]]+/i

/** Fields that legitimately hold outbound links. */
const ALLOWED_LINK_FIELDS = new Set(["platformUrl"])

const datasetArg = process.argv.indexOf("--dataset")
const dataset = datasetArg > -1 ? process.argv[datasetArg + 1] : "production"
const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "d5dxb0ck",
  dataset,
  apiVersion: "2024-01-01",
  useCdn: false,
})

type Hit = { id: string; path: string; match: string; text: string }

function walk(value: unknown, path: string, id: string, hits: Hit[]) {
  if (typeof value === "string") {
    const operatedByCompetitor = OPERATED_BY_COMPETITOR.some((product) => id.includes(product))
    const patterns = operatedByCompetitor ? [EXTERNAL_LINK] : [...COMPETITORS, EXTERNAL_LINK]
    for (const pattern of patterns) {
      const match = value.match(pattern)
      if (match) {
        hits.push({ id, path, match: match[0], text: value.slice(0, 120).replace(/\s+/g, " ") })
        return
      }
    }
  } else if (Array.isArray(value)) {
    value.forEach((item, i) => walk(item, `${path}[${i}]`, id, hits))
  } else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      // Review links point at our own TripAdvisor / Google profiles.
      if (key.startsWith("_") || ALLOWED_LINK_FIELDS.has(key)) continue
      walk(child, path ? `${path}.${key}` : key, id, hits)
    }
  }
}

async function main() {
  const docs = await client.fetch<Record<string, unknown>[]>(
    `*[!(_type match "sanity.*") && !(_type match "system.*") && !(_id in path("drafts.**"))]`,
  )
  const hits: Hit[] = []
  for (const doc of docs) walk(doc, "", String(doc._id), hits)

  if (hits.length === 0) {
    console.log(`No competitor mentions in ${docs.length} documents (${dataset}).`)
    return
  }
  console.log(`${hits.length} competitor mentions or outbound links (${dataset}):`)
  for (const hit of hits) console.log(`  ${hit.id} ${hit.path}: "${hit.match}" — ${hit.text}`)
  process.exitCode = 1
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
