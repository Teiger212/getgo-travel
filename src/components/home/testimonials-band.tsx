import { TestimonialsSection } from "@/components/home/testimonials-section"
import { getCachedFeaturedReviews } from "@/sanity/lib/fetch"

/** Server wrapper so the reviews read streams on its own. */
export async function TestimonialsBand() {
  const reviews = await getCachedFeaturedReviews()
  return <TestimonialsSection reviews={reviews ?? []} />
}
