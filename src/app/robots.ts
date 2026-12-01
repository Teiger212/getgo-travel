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
        // Never disallow /_next/: Google needs its scripts, styles and
        // /_next/image files to render pages.
        disallow: ["/studio/", "/api/", "/search"],
        // AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended…) fall
        // under this group. Don't give them their own group: a named group
        // replaces this one, dropping the disallows above for that bot.
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  }
}
