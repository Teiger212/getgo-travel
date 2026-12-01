import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { AboutCtaBand } from "@/components/about/about-cta-band"
import { AboutHero } from "@/components/about/about-hero"
import { TeamSection } from "@/components/about/team-section"
import { RecommendedByLocalsSection } from "@/components/home/recommended-by-locals-section"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { BRAND_EMAIL, BRAND_NAME } from "@/lib/constants"
import { buildPageMetadata } from "@/lib/i18n-metadata"
import {
  buildJsonLdGraph,
  generateOrganizationJsonLd,
  generatePersonJsonLd,
} from "@/lib/structured-data"

import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { SITE_SETTINGS_QUERY, TEAM_MEMBERS_QUERY } from "@/sanity/lib/queries"
import type { SanitySiteSettings, SanityTeamMember } from "@/sanity/types"

export const revalidate = 86400 // 24 hours

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({
    path: "/about",
    locale,
    titleKey: "aboutMetaTitle",
    descriptionKey: "aboutDescription",
    brandName: BRAND_NAME,
  })
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [t, tc, nt, sanityTeam, settings] = await Promise.all([
    getTranslations("about"),
    getTranslations("common"),
    getTranslations("nav"),
    sanityFetch<SanityTeamMember[]>({
      query: TEAM_MEMBERS_QUERY,
      params: { language: locale },
      tags: ["teamMember"],
    }),
    sanityFetch<SanitySiteSettings | null>({
      query: SITE_SETTINGS_QUERY,
      params: { language: locale },
      tags: ["siteSettings"],
    }),
  ])

  const team = (sanityTeam ?? []).length > 0 ? sanityTeam : null
  const usps = settings?.usps?.length ? settings.usps : null
  const teamImage = settings?.aboutImage
    ? urlFor(settings.aboutImage).width(1000).height(750).auto("format").quality(80).url()
    : null

  return (
    <main>
      <JsonLdScript
        data={buildJsonLdGraph(
          generateOrganizationJsonLd({
            socialLinks:
              settings?.socialLinks?.filter((l): l is typeof l & { url: string } => !!l.url) ??
              undefined,
            locale,
            ratingValue: settings?.ratingValue,
            ratingCount: settings?.ratingCount,
            bestRating: settings?.bestRating,
            brandName: BRAND_NAME,
            email: BRAND_EMAIL,
          }),
          ...(team ? generatePersonJsonLd(team.map((m) => ({ name: m.name, role: m.role }))) : []),
        )}
        scriptKey="graph"
      />

      <AboutHero
        breadcrumbs={
          <Breadcrumbs
            items={[{ label: nt("home"), href: "/" }, { label: nt("about") }]}
            locale={locale}
            className="mb-5"
          />
        }
      />

      <div className="py-10 sm:py-12">
        <RecommendedByLocalsSection
          usps={usps ?? []}
          showCta={false}
          variant="cards"
          align="center"
        />
      </div>

      {team && (
        <div className="bg-[#faf9fb] py-10 sm:py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <TeamSection
              team={team}
              title={t("meetTheTeam")}
              subtitle={t("meetTheTeamDescription")}
              photoPlaceholder={tc("photo")}
            />
          </div>
        </div>
      )}

      <AboutCtaBand />
    </main>
  )
}
