import { defineQuery } from "next-sanity"

// TypeGen constraint: only plain string-literal consts work inside
// defineQuery() template interpolation — no function calls, ternaries,
// or concatenation. Stick to `${CONST_NAME}` with top-level consts.

const PRODUCT_LIST_TRANSLATION_FIELDS = "name, description, groupSize, highlights"

const CRUISE_DETAIL_TRANSLATION_FIELDS = `
  name, description, groupSize, priceNote, highlights, fullDescription,
  itinerary[]{ dayNumber, title, description, meals, activities },
  bookingFeatures,
  amenities[]{ category, items },
  includes, excludes, importantInfo, childPolicy, cancellationTerms,
  cabinTypes[]{ ..., bedType, viewType, hasBalcony, "imageLqip": image.asset->metadata.lqip }, seo
`

const TOUR_DETAIL_TRANSLATION_FIELDS =
  "name, description, fullDescription, groupSize, priceNote, highlights, includes, excludes, importantInfo, childPolicy, cancellationTerms, itinerary, seo"

const BLOG_LIST_TRANSLATION_FIELDS = "title, excerpt, readTime"

const BLOG_DETAIL_TRANSLATION_FIELDS = "title, excerpt, body, readTime, seo"

const TEAM_MEMBER_TRANSLATION_FIELDS = "name, role, bio"

const RELATED_PRODUCT_TRANSLATION_FIELDS = "name, description"

const GUIDE_LIST_TRANSLATION_FIELDS = "title, excerpt"

const GUIDE_DETAIL_TRANSLATION_FIELDS = "title, excerpt, body, tableOfContents, seo"

const SEARCH_PRODUCT_TRANSLATION_FIELDS = '"title": name, "summary": description'

export const CRUISES_QUERY =
  defineQuery(`*[_type == "cruise"] | order(isFeatured desc, internalName asc) {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  cruiseArea, regions, launchYear, cabinCount, durationDays, durationNights, price, rating, reviewCount, isFeatured, badge, bestFor,
  ...coalesce(
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

export const FEATURED_CRUISES_QUERY =
  defineQuery(`*[_type == "cruise" && isFeatured == true] | order(internalName asc) [0...3] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  cruiseArea, regions, durationDays, durationNights, price, rating, reviewCount, badge, bestFor,
  ...coalesce(
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

export const CRUISE_BY_SLUG_QUERY = defineQuery(`*[_type == "cruise" && slug.current == $slug][0] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  gallery[]{ ..., "lqip": asset->metadata.lqip },
  cruiseArea, regions, departurePoints, launchYear, cabinCount, durationDays, durationNights, price, rating, reviewCount, isFeatured, badge, bestFor,
  routeMap{ ..., "lqip": asset->metadata.lqip, "dimensions": asset->metadata.dimensions{ width, height } },
  relatedGuides[]->{ _id, "slug": slug.current,
    ...coalesce(
      *[_type == "guideTranslation" && guide._ref == ^._id && language == $language][0] { title },
      *[_type == "guideTranslation" && guide._ref == ^._id && language == "en"][0] { title },
      { "title": internalName }
    )
  },
  ...coalesce(
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${CRUISE_DETAIL_TRANSLATION_FIELDS} },
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${CRUISE_DETAIL_TRANSLATION_FIELDS} }
  )
}`)

export const CRUISE_SLUGS_QUERY = defineQuery(
  `*[_type == "cruise"] { "slug": slug.current, _updatedAt }`,
)

export const BLOG_POSTS_QUERY =
  defineQuery(`*[_type == "blogPost"] | order(featured desc, publishedAt desc) {
  _id, "slug": slug.current, featuredImage, "featuredImageLqip": featuredImage.asset->metadata.lqip,
  publishedAt, category, featured, regions,
  "author": author->{
    name, "slug": slug.current, photo, "photoLqip": photo.asset->metadata.lqip,
    "sameAs": socialLinks[].url
  },
  ...coalesce(
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == $language][0] { ${BLOG_LIST_TRANSLATION_FIELDS} },
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == "en"][0] { ${BLOG_LIST_TRANSLATION_FIELDS} },
    { "title": internalName }
  )
}`)

export const BLOG_POST_BY_SLUG_QUERY =
  defineQuery(`*[_type == "blogPost" && slug.current == $slug][0] {
  _id, _updatedAt, "slug": slug.current, featuredImage, "featuredImageLqip": featuredImage.asset->metadata.lqip,
  publishedAt, category, featured, regions,
  relatedProducts[]->{ _type, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
    ...coalesce(
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      { "name": internalName }
    )
  },
  "author": author->{
    name, "slug": slug.current, photo, "photoLqip": photo.asset->metadata.lqip,
    bio, credentials,
    "sameAs": socialLinks[].url
  },
  ...coalesce(
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == $language][0] { ${BLOG_DETAIL_TRANSLATION_FIELDS} },
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == "en"][0] { ${BLOG_DETAIL_TRANSLATION_FIELDS} },
    { "title": internalName }
  )
}`)

export const BLOG_SLUGS_QUERY = defineQuery(
  `*[_type == "blogPost"] { "slug": slug.current, _updatedAt }`,
)

export const GUIDES_QUERY =
  defineQuery(`*[_type == "guide"] | order(isFeatured desc, lastReviewed desc) {
  _id, "slug": slug.current, mainImage, "mainImageLqip": mainImage.asset->metadata.lqip,
  regions, isFeatured, lastReviewed,
  ...coalesce(
    *[_type == "guideTranslation" && guide._ref == ^._id && language == $language][0] { ${GUIDE_LIST_TRANSLATION_FIELDS} },
    *[_type == "guideTranslation" && guide._ref == ^._id && language == "en"][0] { ${GUIDE_LIST_TRANSLATION_FIELDS} },
    { "title": internalName, "excerpt": null }
  )
}`)

// Homepage guide band. Same ordering as GUIDES_QUERY (editorial picks first,
// then most recently reviewed) capped at the nine cards the three-row grid shows.
export const HOME_GUIDES_QUERY =
  defineQuery(`*[_type == "guide"] | order(isFeatured desc, lastReviewed desc) [0...9] {
  _id, "slug": slug.current, mainImage, "mainImageLqip": mainImage.asset->metadata.lqip,
  ...coalesce(
    *[_type == "guideTranslation" && guide._ref == ^._id && language == $language][0] { ${GUIDE_LIST_TRANSLATION_FIELDS} },
    *[_type == "guideTranslation" && guide._ref == ^._id && language == "en"][0] { ${GUIDE_LIST_TRANSLATION_FIELDS} },
    { "title": internalName, "excerpt": null }
  )
}`)

export const GUIDE_BY_SLUG_QUERY = defineQuery(`*[_type == "guide" && slug.current == $slug][0] {
  _id, _updatedAt, "slug": slug.current, mainImage, "mainImageLqip": mainImage.asset->metadata.lqip,
  regions, isFeatured, lastReviewed,
  relatedProducts[]->{ _type, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
    ...coalesce(
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      { "name": internalName }
    )
  },
  relatedGuides[]->{ _id, "slug": slug.current, mainImage, "mainImageLqip": mainImage.asset->metadata.lqip,
    ...coalesce(
      *[_type == "guideTranslation" && guide._ref == ^._id && language == $language][0] { ${GUIDE_LIST_TRANSLATION_FIELDS} },
      *[_type == "guideTranslation" && guide._ref == ^._id && language == "en"][0] { ${GUIDE_LIST_TRANSLATION_FIELDS} },
      { "title": internalName, "excerpt": null }
    )
  },
  ...coalesce(
    *[_type == "guideTranslation" && guide._ref == ^._id && language == $language][0] { ${GUIDE_DETAIL_TRANSLATION_FIELDS} },
    *[_type == "guideTranslation" && guide._ref == ^._id && language == "en"][0] { ${GUIDE_DETAIL_TRANSLATION_FIELDS} },
    { "title": internalName, "body": null, "excerpt": null, "tableOfContents": null, "seo": null }
  )
}`)

export const GUIDE_SLUGS_QUERY = defineQuery(
  `*[_type == "guide"] { "slug": slug.current, _updatedAt }`,
)

const FAQ_TRANSLATION_FIELDS = "question, answer"

export const FAQ_ENTRIES_QUERY =
  defineQuery(`*[_type == "faqEntry"] | order(category asc, order asc, internalName asc) {
  _id,
  category,
  order,
  isFeatured,
  ...coalesce(
    *[_type == "faqEntryTranslation" && faqEntry._ref == ^._id && language == $language][0] { ${FAQ_TRANSLATION_FIELDS} },
    *[_type == "faqEntryTranslation" && faqEntry._ref == ^._id && language == "en"][0] { ${FAQ_TRANSLATION_FIELDS} },
    { "question": internalName, "answer": null }
  )
}`)

export const TEAM_MEMBERS_QUERY =
  defineQuery(`*[_type == "teamMember"] | order(order asc, internalName asc) {
  _id, photo, "photoLqip": photo.asset->metadata.lqip,
  ...coalesce(
    *[_type == "teamMemberTranslation" && teamMember._ref == ^._id && language == $language][0] { ${TEAM_MEMBER_TRANSLATION_FIELDS} },
    *[_type == "teamMemberTranslation" && teamMember._ref == ^._id && language == "en"][0] { ${TEAM_MEMBER_TRANSLATION_FIELDS} },
    { "name": internalName, "role": null, "bio": null }
  )
}`)

export const FEATURED_EXTERNAL_REVIEWS_QUERY =
  defineQuery(`*[_type == "externalReview" && featured == true] | order(order asc, reviewerName asc) {
  _id, platform, reviewerName, rating, text, reviewDate, platformUrl
}`)

export const TOURS_QUERY =
  defineQuery(`*[_type == "tour"] | order(isFeatured desc, durationDays asc, internalName asc) {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  durationDays, durationNights, price, rating, reviewCount, isFeatured, regions, countries, tourType, badge, bestFor,
  ...coalesce(
    *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

export const FEATURED_TOURS_QUERY =
  defineQuery(`*[_type == "tour" && isFeatured == true] | order(internalName asc) [0...3] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, durationDays, durationNights, price, rating, reviewCount, regions, countries, badge, bestFor,
  ...coalesce(
    *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

// Homepage "favorite experiences" rails. Grouped into north/central/south by
// `groupToursByMacroRegion` (src/lib/macro-regions.ts), and on phones into the
// rails of src/lib/home-rails.ts, which take the first N of each — so the sort
// order here IS the per-rail ranking: editorial picks first, then rating. The
// [0...60] cap bounds the homepage payload (3 bands x 12 cards, with overlap
// between bands). `departurePoints` feeds the phone Hanoi rail, `isFeatured`
// the phone multi-day rail.
export const HOME_FEATURED_TOURS_QUERY =
  defineQuery(`*[_type == "tour"] | order(isFeatured desc, rating desc, internalName asc) [0...60] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  durationDays, durationNights, price, rating, reviewCount, isFeatured, regions, departurePoints, countries, tourType, badge, bestFor,
  ...coalesce(
    *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

// Cruise rail of the homepage "favorite experiences" section. Same ranking rule
// as HOME_FEATURED_TOURS_QUERY (editorial picks first, then rating), but cruises
// sit outside the region bands as one rail of 8. The cap here is wider than 8
// because the phone rail keeps only Ha Long and Lan Ha Bay cruises
// (src/lib/home-rails.ts) and still needs 8 after filtering; the desktop rail
// takes the first 8 as before.
export const HOME_FEATURED_CRUISES_QUERY =
  defineQuery(`*[_type == "cruise"] | order(isFeatured desc, rating desc, internalName asc) [0...24] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  cruiseArea, regions, durationDays, durationNights, price, rating, reviewCount, badge, bestFor,
  ...coalesce(
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

export const TOUR_BY_SLUG_QUERY = defineQuery(`*[_type == "tour" && slug.current == $slug][0] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, gallery[]{ ..., "lqip": asset->metadata.lqip },
  durationDays, durationNights, price, rating, reviewCount, isFeatured, regions, departurePoints, countries, tourType, badge, bestFor,
  tripMap{ ..., "lqip": asset->metadata.lqip, "dimensions": asset->metadata.dimensions{ width, height } },
  relatedGuides[]->{ _id, "slug": slug.current,
    ...coalesce(
      *[_type == "guideTranslation" && guide._ref == ^._id && language == $language][0] { title },
      *[_type == "guideTranslation" && guide._ref == ^._id && language == "en"][0] { title },
      { "title": internalName }
    )
  },
  ...coalesce(
    *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ${TOUR_DETAIL_TRANSLATION_FIELDS} },
    *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ${TOUR_DETAIL_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

export const TOUR_SLUGS_QUERY = defineQuery(
  `*[_type == "tour"] { "slug": slug.current, _updatedAt }`,
)

export const RELATED_CRUISES_QUERY =
  defineQuery(`*[_type == "cruise" && slug.current != $slug] | order(isFeatured desc, internalName asc) [0...3] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  cruiseArea, regions, durationDays, durationNights, price, rating, reviewCount, badge, bestFor,
  ...coalesce(
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

export const RELATED_TOURS_QUERY =
  defineQuery(`*[_type == "tour" && slug.current != $slug && ($region == "" || $region in regions)] | order(isFeatured desc, durationDays asc, internalName asc) [0...3] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  durationDays, durationNights, price, rating, reviewCount, isFeatured, regions, countries, tourType, badge, bestFor,
  ...coalesce(
    *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

export const SITE_SETTINGS_QUERY = defineQuery(`coalesce(
  *[_type == "siteSettings" && _id == "siteSettings-" + $language][0],
  *[_type == "siteSettings" && _id == "siteSettings-en"][0],
  *[_type == "siteSettings" && _id == "siteSettings"][0]
) {
  heroImage, "heroLqip": heroImage.asset->metadata.lqip,
  ogImage, aboutImage, "aboutLqip": aboutImage.asset->metadata.lqip, cruisePlaceholderImage, "cruisePlaceholderLqip": cruisePlaceholderImage.asset->metadata.lqip,
  reviewsBackgroundImage, "reviewsBackgroundLqip": reviewsBackgroundImage.asset->metadata.lqip,
  stats, usps,
  contactEmail, contactPhone, officeAddress, operatingHours, socialLinks, ratingValue, ratingCount, bestRating
}`)

// Flat, locale-resolved index for the site search palette and /search page.
// Fetched once per locale and matched in memory (src/lib/search.ts) — the
// catalog is small enough that per-keystroke round trips would be pure waste,
// and in-memory matching is what makes diacritic folding and token reordering
// possible at all. Keep the projection lean: everything here ships to the
// browser on the first palette open.
export const SEARCH_INDEX_QUERY = defineQuery(`{
  "cruises": *[_type == "cruise" && defined(slug.current)] | order(isFeatured desc, internalName asc) {
    "id": _id, "kind": "cruise", "slug": slug.current,
    "area": cruiseArea, regions, durationDays, durationNights, price, isFeatured, searchKeywords,
    ...coalesce(
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${SEARCH_PRODUCT_TRANSLATION_FIELDS} },
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${SEARCH_PRODUCT_TRANSLATION_FIELDS} },
      { "title": internalName, "summary": null }
    )
  },
  "tours": *[_type == "tour" && defined(slug.current)] | order(isFeatured desc, internalName asc) {
    "id": _id, "kind": "tour", "slug": slug.current,
    "area": null, regions, durationDays, durationNights, price, isFeatured, searchKeywords,
    ...coalesce(
      *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ${SEARCH_PRODUCT_TRANSLATION_FIELDS} },
      *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ${SEARCH_PRODUCT_TRANSLATION_FIELDS} },
      { "title": internalName, "summary": null }
    )
  },
  "guides": *[_type == "guide" && defined(slug.current)] | order(isFeatured desc, lastReviewed desc) {
    "id": _id, "kind": "guide", "slug": slug.current,
    "area": null, regions, "durationDays": null, "durationNights": null, "price": null, isFeatured, searchKeywords,
    ...coalesce(
      *[_type == "guideTranslation" && guide._ref == ^._id && language == $language][0] { title, "summary": excerpt },
      *[_type == "guideTranslation" && guide._ref == ^._id && language == "en"][0] { title, "summary": excerpt },
      { "title": internalName, "summary": null }
    )
  },
  "posts": *[_type == "blogPost" && defined(slug.current)] | order(publishedAt desc) {
    "id": _id, "kind": "blog", "slug": slug.current,
    "area": null, regions, "durationDays": null, "durationNights": null, "price": null,
    "isFeatured": featured, searchKeywords,
    ...coalesce(
      *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == $language][0] { title, "summary": excerpt },
      *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == "en"][0] { title, "summary": excerpt },
      { "title": internalName, "summary": null }
    )
  }
}`)

// Card payload for the /search results grid, keyed by the IDs that matched.
// Deliberately NOT part of SEARCH_INDEX_QUERY: images and rich fields would
// bloat the corpus every palette user downloads, while only the handful of
// documents actually shown on a results page need them.
export const SEARCH_CARDS_QUERY = defineQuery(`*[_id in $ids] {
  _id, _type, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  durationDays, durationNights, price, rating, reviewCount, badge, bestFor, regions, cruiseArea,
  ...select(
    _type == "cruise" => coalesce(
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
      { "name": internalName }
    ),
    _type == "tour" => coalesce(
      *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
      *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
      { "name": internalName }
    ),
    { "name": internalName }
  )
}`)
