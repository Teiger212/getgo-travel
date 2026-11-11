/**
 * Quarantined E2E tests: stale against the current UI, excluded from runs
 * until fixed or deleted. Tracked in #15; remove an entry once its test passes.
 * playwright.config.ts turns this list into a grepInvert pattern.
 *
 * Cap: 36 stale entries + the 4 CI-only entries at the end (second-strike
 * policy, D6 in docs/research/cicd-best-practice.md). Don't grow past 40.
 */
export const QUARANTINED: ReadonlyArray<{ file: string; title: string }> = [
  { file: "blog-filters.spec.ts", title: "Blog filters empty state when no posts match filter" },
  { file: "blog-filters.spec.ts", title: "Blog filters region pre-select from URL" },
  { file: "contact-form.spec.ts", title: "Contact Form all form fields are accessible" },
  { file: "contact-form.spec.ts", title: "Contact Form displays product context banner" },
  { file: "contact-form.spec.ts", title: "Contact Form form has proper labels" },
  { file: "contact-form.spec.ts", title: "Contact Form shows invalid email error" },
  { file: "contact-form.spec.ts", title: "Contact Form shows message length error" },
  {
    file: "contact-form.spec.ts",
    title: "Contact Form shows validation errors on empty submission",
  },
  { file: "contact-form.spec.ts", title: "Contact Form submit button is present and enabled" },
  {
    file: "contact-prefill.spec.ts",
    title: "Contact Form Pre-Fill from Booking pre-fill with URL-encoded special characters",
  },
  {
    file: "contact-prefill.spec.ts",
    title:
      "Contact Form Pre-Fill from Booking pre-fill with all booking params shows banner and details",
  },
  {
    file: "contact-prefill.spec.ts",
    title:
      "Contact Form Pre-Fill from Booking pre-fill with product only shows banner without details",
  },
  { file: "cruise-filters.spec.ts", title: "Cruise Filters clear filters resets URL" },
  {
    file: "cruise-filters.spec.ts",
    title: "Cruise Filters duration filter updates URL via checkbox and narrows the grid",
  },
  {
    file: "cruise-filters.spec.ts",
    title: "Cruise Filters location filter updates URL via checkbox",
  },
  {
    file: "cruise-filters.spec.ts",
    title: "Cruise Filters rating filter updates URL via checkbox",
  },
  {
    file: "guides.spec.ts",
    title: "Guides section cruise detail page shows the related-guides CTA linking to the hub",
  },
  {
    file: "hero-guided-selector.spec.ts",
    title: "HeroGuidedSelector advances to step 2 on selection",
  },
  {
    file: "hero-guided-selector.spec.ts",
    title: "HeroGuidedSelector advances to step 3 on step 2 selection",
  },
  {
    file: "hero-guided-selector.spec.ts",
    title: "HeroGuidedSelector back button returns to previous step",
  },
  {
    file: "hero-guided-selector.spec.ts",
    title: "HeroGuidedSelector long trip routes to /tours with params",
  },
  {
    file: "hero-guided-selector.spec.ts",
    title: "HeroGuidedSelector medium trip routes to /tours with params",
  },
  { file: "hero-guided-selector.spec.ts", title: "HeroGuidedSelector renders step 1 on homepage" },
  {
    file: "hero-guided-selector.spec.ts",
    title: "HeroGuidedSelector short trip routes to /cruises with params",
  },
  {
    file: "hero-guided-selector.spec.ts",
    title: "HeroGuidedSelector shows finding trips spinner before navigation",
  },
  { file: "i18n.spec.ts", title: "i18n Language Switcher locale switching preserves route path" },
  { file: "image-gallery.spec.ts", title: "Image Gallery Lightbox closes lightbox" },
  { file: "image-gallery.spec.ts", title: "Image Gallery Lightbox keyboard navigation works" },
  { file: "image-gallery.spec.ts", title: "Image Gallery Lightbox navigates to next image" },
  { file: "image-gallery.spec.ts", title: "Image Gallery Lightbox navigates to previous image" },
  { file: "image-gallery.spec.ts", title: "Image Gallery Lightbox opens lightbox from main image" },
  {
    file: "mobile.spec.ts",
    title: "Mobile Components StickyMobileCTA hidden before scroll, visible after scroll",
  },
  {
    file: "mobile.spec.ts",
    title: "Mobile Components hero section renders stacked layout on mobile",
  },
  { file: "seo.spec.ts", title: "SEO Metadata cruises listing has canonical URL" },
  {
    file: "tour-grid.spec.ts",
    title: "Tour Grid Filters duration filter updates URL via checkbox",
  },
  { file: "tour-grid.spec.ts", title: "Tour Grid Filters region filter updates URL via checkbox" },
  // CI-only: fail or flake on GitHub runners, pass locally (2026-11-11, #15).
  { file: "cruise-filters.spec.ts", title: "Cruise Filters sort filter updates URL" },
  {
    file: "i18n.spec.ts",
    title: "i18n Language Switcher disabled locale routes render content",
  },
  { file: "mobile.spec.ts", title: "Mobile Components mobile nav drawer shows accessible state" },
  {
    file: "shortlist-flow.spec.ts",
    title: "Shortlist user flow header badge + drawer render Vietnamese labels on /vi/ locale",
  },
]
