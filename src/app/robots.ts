import type { MetadataRoute } from "next"
import { BASE_URL } from "@/lib/constants"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // /search?q= is an unbounded set of thin, near-duplicate pages. The
        // page also sends robots: noindex; this keeps crawlers off the URLs
        // in the first place.
        disallow: ["/studio/", "/api/", "/_next/", "/search"],
      },
      {
        userAgent: "GPTBot",
        allow: "/",
      },
      {
        userAgent: "ClaudeBot",
        allow: "/",
      },
      {
        userAgent: "PerplexityBot",
        allow: "/",
      },
      {
        userAgent: "Google-Extended",
        allow: "/",
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  }
}
