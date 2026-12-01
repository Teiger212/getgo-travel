import { type SentryBuildOptions, withSentryConfig } from "@sentry/nextjs/config"
import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"
import { productionOnly } from "./src/lib/env"

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts")

const isDev = process.env.NODE_ENV !== "production"

const nextConfig: NextConfig = {
  // Force-include the @fontsource font files used by src/lib/og-template.tsx
  // in every opengraph-image serverless function trace. Next.js's static
  // analysis can't follow the dynamic `lora-${subset}-700-normal.woff` paths
  // into node_modules, so without this, the function deploys without the
  // font files, readFileSync hits ENOENT, and the OG endpoint 500s.
  outputFileTracingIncludes: {
    "**/opengraph-image*": [
      "./node_modules/@fontsource/lora/files/lora-latin-700-normal.woff",
      "./node_modules/@fontsource/lora/files/lora-latin-ext-700-normal.woff",
      "./node_modules/@fontsource/lora/files/lora-vietnamese-700-normal.woff",
      "./node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff",
      "./node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-ext-500-normal.woff",
      "./node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-vietnamese-500-normal.woff",
    ],
  },
  // Rewrites barrel imports into per-symbol deep imports so a single icon or
  // motion primitive does not drag its package's whole index into the bundle.
  // `lucide-react` is on Next's built-in list already; these are not.
  experimental: {
    optimizePackageImports: [
      "framer-motion",
      "embla-carousel-react",
      "radix-ui",
      "@icons-pack/react-simple-icons",
    ],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // Next 16 only serves qualities declared here — an undeclared value 400s and
    // the image disappears. 65 is for photographs under a heavy wash, 80 for hero
    // art read directly, 100 for the listing banners, whose left half is now only
    // 80% washed so the photograph is read at close to full contrast.
    qualities: [65, 75, 80, 100],
    remotePatterns: [
      { protocol: "https", hostname: "cdn.sanity.io" },
      // YouTube poster stills for the facade embed (src/components/shared/youtube-embed.tsx).
      // Routed through /_next/image so the bytes come from our own origin and the
      // `img-src 'self'` CSP directive stays untouched.
      { protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" },
    ],
  },
  async headers() {
    return [
      {
        // Public files get `max-age=0` by default, so every visit re-checks the
        // hero loop. Rename the file when re-encoding: caches keep it 30 days.
        source: "/videos/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/((?!studio).*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              // React dev mode and Turbopack HMR need eval(); production never does.
              `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://www.googletagmanager.com https://www.google-analytics.com https://va.vercel-scripts.com`,
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https://cdn.sanity.io https://images.unsplash.com https://images.pexels.com https://www.google-analytics.com https://www.googletagmanager.com",
              "font-src 'self'",
              "connect-src 'self' https://*.sanity.io https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.google.com https://stats.g.doubleclick.net https://va.vercel-scripts.com https://*.sentry.io https://*.ingest.sentry.io https://*.ingest.us.sentry.io https://*.ingest.de.sentry.io",
              // Session Replay compresses recordings in a blob: worker.
              "worker-src 'self' blob:",
              "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://www.google.com",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },
        ],
      },
    ]
  },
}

// Sentry build-time options. Naming is bundler-agnostic — @sentry/nextjs v10
// detects Turbopack vs Webpack automatically; these options apply to both.
// Source maps and releases go to Sentry only from Vercel Production builds, the
// only ones that can decrypt the token (#21). Blanking the token isn't enough:
// the bundler plugin falls back to process.env.SENTRY_AUTH_TOKEN, which holds
// the literal "encrypted:…" string on previews and CI, so switch the work off.
const isProductionBuild = process.env.VERCEL_ENV === "production"

const sentryBuildOptions: SentryBuildOptions = {
  sourcemaps: { disable: !isProductionBuild },
  release: { create: isProductionBuild },
  telemetry: false,
  // Org/project come from env so we never hard-code account identifiers in the repo.
  org: productionOnly(process.env.SENTRY_ORG, process.env.VERCEL_ENV),
  project: productionOnly(process.env.SENTRY_PROJECT, process.env.VERCEL_ENV),
  authToken: productionOnly(process.env.SENTRY_AUTH_TOKEN, process.env.VERCEL_ENV),
  silent: !process.env.CI,
  widenClientFileUpload: true,
  // Tunnel Sentry requests through our own route to sidestep ad blockers.
  tunnelRoute: "/monitoring",
  // Webpack-specific options. Not used at runtime on Turbopack, but preserved
  // so any future fallback build keeps the same behavior.
  webpack: {
    treeshake: { removeDebugLogging: true },
  },
}

export default withSentryConfig(withNextIntl(nextConfig), sentryBuildOptions)
