/**
 * Apply reviewed copy rewrites to Sanity.
 *
 * Input: JSON arrays of `{ id, path, old, new }` (a GROQ patch path such as
 * `description` or `itinerary[_key=="day-1"].activities[_key=="a1"].activity`).
 * Each field is checked against `old` first; a mismatch skips that entry, so
 * edits made in Studio since the export are never overwritten.
 *
 * Usage:
 *   pnpm exec dotenvx run -f .env.production -- tsx scripts/apply-copy-rewrites.ts <file.json>...            # dry run
 *   pnpm exec dotenvx run -f .env.production -- tsx scripts/apply-copy-rewrites.ts <file.json>... --confirm  # write
 */
import { readFileSync } from "node:fs"
import { createClient } from "next-sanity"

type Rewrite = { id: string; path: string; old: string; new: string }

const args = process.argv.slice(2)
const confirm = args.includes("--confirm")
const files = args.filter((arg) => !arg.startsWith("--"))
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
const token = process.env.SANITY_API_TOKEN

if (!projectId || !token || files.length === 0) {
  console.error("Needs NEXT_PUBLIC_SANITY_PROJECT_ID, SANITY_API_TOKEN and at least one JSON file.")
  process.exit(1)
}

const client = createClient({ projectId, dataset, token, apiVersion: "2024-01-01", useCdn: false })

/** Read a patch path (`a.b[2].c[_key=="x"].d`) out of a document. */
function resolve(doc: unknown, path: string): unknown {
  let value = doc
  for (const [, name, index, key] of path.matchAll(/([^.[\]]+)|\[(\d+)\]|\[_key=="([^"]+)"\]/g)) {
    if (value == null) return undefined
    if (name !== undefined) value = (value as Record<string, unknown>)[name]
    else if (index !== undefined) value = (value as unknown[])[Number(index)]
    else value = (value as { _key?: string }[]).find((item) => item._key === key)
  }
  return value
}

async function main() {
  const rewrites: Rewrite[] = files.flatMap((file) => JSON.parse(readFileSync(file, "utf8")))
  const ready: Rewrite[] = []
  for (const rewrite of rewrites) {
    const doc = await client.getDocument(rewrite.id)
    const current = resolve(doc, rewrite.path)
    if (current === rewrite.old) ready.push(rewrite)
    else console.log(`SKIP (changed since export) ${rewrite.id} ${rewrite.path}`)
  }
  console.log(`${dataset}: ${ready.length} of ${rewrites.length} rewrites match their current text.`)

  if (!confirm) {
    console.log("Dry run. Re-run with --confirm to write.")
    return
  }
  for (let i = 0; i < ready.length; i += 50) {
    const tx = client.transaction()
    for (const rewrite of ready.slice(i, i + 50)) {
      tx.patch(rewrite.id, { set: { [rewrite.path]: rewrite.new } })
    }
    await tx.commit({ visibility: "async" })
  }
  console.log(`Wrote ${ready.length}.`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
