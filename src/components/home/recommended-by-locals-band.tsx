import { RecommendedByLocalsSection } from "@/components/home/recommended-by-locals-section"
import { isSanityConfigured } from "@/sanity/lib/client"
import { getCachedSiteSettings } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"

/** Server wrapper so the team-photo read streams on its own. */
export async function RecommendedByLocalsBand({ locale }: { locale: string }) {
  const siteSettings = await getCachedSiteSettings(locale)

  const teamImageUrl =
    isSanityConfigured && siteSettings?.aboutImage
      ? urlFor(siteSettings.aboutImage).width(960).height(720).auto("format").quality(80).url()
      : null

  return (
    <RecommendedByLocalsSection
      usps={siteSettings?.usps ?? []}
      imageUrl={teamImageUrl}
      imageLqip={siteSettings?.aboutLqip as string | undefined}
      imageAlt={siteSettings?.aboutImage?.alt}
    />
  )
}
