import { defineCliConfig } from "sanity/cli"
import { dataset, projectId } from "./src/sanity/env"

export default defineCliConfig({
  api: { projectId, dataset },
  // The Studio is embedded in the Next.js site (src/app/studio). Registering it
  // as an external studio makes the sanity.io dashboard link here instead of a
  // Sanity-hosted copy: `pnpm exec sanity deploy --external`.
  studioHost: "https://www.getgotravel.com.vn/studio",
  deployment: { appId: "w08zd7rruwfz6ujh24t6o77l" },
  typegen: {
    path: "src/sanity/lib/queries.ts",
    schema: "schema.json",
    generates: "src/sanity/types.generated.ts",
  },
  schemaExtraction: { workspace: "staging" },
})
