/**
 * Strip the brand from Sanity SEO meta titles.
 *
 * The site's title template already appends " | GetGo Travel" (BRAND_NAME),
 * so a meta title that ends with it shows the brand twice on Google.
 * Removes a trailing " | GetGo Travel" (also " - " / " – " / " — ") from
 * `seo.metaTitle` on every document, drafts included.
 *
 * Usage:
 *   pnpm exec dotenvx run -f .env.production -- tsx scripts/strip-brand-from-meta-titles.ts            # dry run
 *   pnpm exec dotenvx run -f .env.production -- tsx scripts/strip-brand-from-meta-titles.ts --confirm  # write
 */
import { createClient } from "next-sanity"
import { BRAND_NAME } from "../src/lib/constants"

const confirm = process.argv.includes("--confirm")
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
const token = process.env.SANITY_API_TOKEN

if (!projectId || !token) {
  console.error("Needs NEXT_PUBLIC_SANITY_PROJECT_ID and SANITY_API_TOKEN (write access).")
  process.exit(1)
}

const client = createClient({ projectId, dataset, token, apiVersion: "2024-01-01", useCdn: false })

const escaped = BRAND_NAME.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
const suffix = new RegExp(`\\s*[|\\-–—]\\s*${escaped}\\s*$`)

type Doc = { _id: string; _type: string; metaTitle: string }

async function main() {
  const docs = await client.fetch<Doc[]>(
    `*[defined(seo.metaTitle) && seo.metaTitle match $brand]{_id, _type, "metaTitle": seo.metaTitle}`,
    { brand: `*${BRAND_NAME}*` },
  )

  const changes = docs
    .map((doc) => ({ ...doc, next: doc.metaTitle.replace(suffix, "").trim() }))
    .filter((doc) => doc.next !== doc.metaTitle)
  const untouched = docs.filter((doc) => !suffix.test(doc.metaTitle))

  console.log(`${docs.length} meta titles mention ${BRAND_NAME}; ${changes.length} end with it.`)
  for (const doc of changes.slice(0, 5)) console.log(`  ${doc._type}: "${doc.metaTitle}" -> "${doc.next}"`)
  if (untouched.length) {
    console.log(`${untouched.length} mention the brand elsewhere (left as is):`)
    for (const doc of untouched) console.log(`  ${doc._id}: "${doc.metaTitle}"`)
  }

  if (!confirm) {
    console.log("Dry run. Re-run with --confirm to write.")
    return
  }

  for (let i = 0; i < changes.length; i += 100) {
    const tx = client.transaction()
    for (const doc of changes.slice(i, i + 100)) tx.patch(doc._id, { set: { "seo.metaTitle": doc.next } })
    await tx.commit({ visibility: "async" })
    console.log(`Patched ${Math.min(i + 100, changes.length)} / ${changes.length}`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
