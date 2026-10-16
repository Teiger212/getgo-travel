import type { SanityClient } from "next-sanity"
import { createClient } from "next-sanity"
import { apiVersion, dataset, projectId } from "../env"

export const isSanityConfigured = !!projectId

export const client = isSanityConfigured
  ? createClient({
      projectId,
      dataset,
      apiVersion,
      // Every read is server-side and already cached by Next (ISR + tags), so the
      // Sanity API CDN adds no speed — only staleness. On publish, the webhook
      // revalidates a tag and Next refetches immediately; through the CDN that
      // refetch can land before the CDN purges and pin the old document in
      // Next's cache for the page's whole revalidate window (up to 4h).
      useCdn: false,
    })
  : null

export const sanityWriteClient: SanityClient | null =
  isSanityConfigured && process.env.SANITY_API_TOKEN
    ? createClient({
        projectId,
        dataset,
        apiVersion,
        useCdn: false,
        token: process.env.SANITY_API_TOKEN,
        perspective: "published",
      })
    : null
