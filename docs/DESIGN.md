# Design Context

## Users
International travelers (Western, Asian) researching and booking Vietnam travel experiences — from Ha Long Bay cruises to guided tours and multi-destination packages. They arrive via search engines, typically on mobile, in a dreaming/research phase. The job to be done: confidently choose the right Vietnam travel experience without fear of scams or quality mismatch. Decision cycle spans 14-60 days across multiple sessions.

## Brand Personality
**Friendly, Authentic, Expert** — an approachable local guide who has sailed every vessel they recommend. Not a faceless booking engine, not a luxury concierge — a knowledgeable friend in Vietnam.

- **Voice**: Conversational but professional. Second person, present tense, active voice.
- **Tone**: Genuinely enthusiastic, grounded in specifics, never salesy.
- **CTAs**: Low-pressure. "Find your cruise", "Compare options", "Talk to our team."
- **Language**: Use "travelers/guests" not "tourists/customers." "Ha Long" not "Halong."

## Aesthetic Direction
**Editorial + Organic** — magazine-quality photography with natural textures, generous whitespace, and storytelling-first design. Inspired by Intrepid Travel / G Adventures: adventure travel with warm editorial photography and accessible luxury.

**Anti-references** (what we must NOT look like):
- Cheap Vietnamese tour sites: cluttered, blinking text, fake urgency, manipulated photos
- Generic Booking.com: too corporate, too data-heavy, no soul
- Over-designed agency sites: parallax overload, excessive animation, style over substance

**Theme**: Light mode only at launch. Photography-heavy content loses aspirational quality on dark backgrounds.

## Design Principles
1. **Trust through transparency** — Show real photos, honest descriptions (including limitations), transparent all-inclusive pricing. Let proof do the talking — never lean on "avoid scams" or "scam-free" framing.
2. **Let the destination sell itself** — Ha Long Bay is stunning. Get out of the way. Generous whitespace, full-bleed imagery, minimal UI chrome over photography.
3. **Mobile-first, always** — 60% of traffic is mobile. Sticky CTAs, sheet-based interactions, 44px touch targets, tap-to-call.
4. **Content over chrome** — Every UI element must serve the content. No decoration for decoration's sake. No cards-in-cards, no gratuitous gradients.
5. **Accessible by default** — WCAG 2.1 AA. Sufficient contrast on image overlays, keyboard navigation, `prefers-reduced-motion` fallbacks for all animations.

## Mobile
"Phones" means below Tailwind `lg` (1024px) — where the sticky price bar, the contact form's sticky submit and the laptop page zoom already switch. Desktop (`lg` and up) is unaffected by everything here; the header's burger and desktop nav still switch at `xl`.

- **App-style shell.** A bottom tab bar — Home, Explore, Saved, Contact — fixed to the bottom of every page, icon plus visible label, current tab in brand red. Saved opens the shortlist drawer with its count badge (there is no Saved page); Contact opens a bottom sheet with WhatsApp, email and call. Pages reserve room for the bar plus the iOS safe area, and sheets, drawers and the search palette open over it.
- **Bar hidden where the page owns the bottom of the screen:** cruise and tour detail pages (the sticky price bar stays) and `/contact` (the form's sticky submit).
- **Slim header.** Logo, language switcher and menu, with a full-width search field under them that opens the search palette, home included. The language switcher shows the locale code and a chevron ("EN ⌄"), not a globe; there is no currency selector. The header has no shadow until the page scrolls.
- **Header where there is no tab bar.** Cruise and tour detail pages and `/contact` have no Saved tab, so their header keeps a search icon and the saved heart (with its count) between the logo and the language switcher, and drops the search field row. This is the detail-page mockup's header. The logo shrinks on narrow phones to make room.
- **Search-first home, no hero.** No hero video on phones: the header's search field, then a text H1, then one row of four category icons (Tours, Cruises, Travel Tips, Explore), then swipeable product rails.
- **Category icons are real products only.** No tiles for services that don't exist yet, no "More" tile.
- **Rails** show one full card plus a peek of the next, swipe by hand, and never auto-advance. Each has a title and a "See all" link; an empty rail is not rendered.

## Motion & Interaction
**Warm & organic** — gentle easing, natural-feeling transitions, slight bounce on reveals. Handcrafted feel, not mechanical. Like the watercolor hero — organic, not corporate.

- Scroll reveals: Framer Motion FadeIn/StaggerChildren with soft easing
- Hover states: subtle scale/shadow shifts, not dramatic transforms
- Page transitions: quick fades, no heavy slide-ins
- Always respect `prefers-reduced-motion` — show content immediately, no animation

## Anti-AI-Slop Checklist
When reviewing or generating design, reject these tells of AI-generated work:
- Gradient text or glowing accents
- Glassmorphism / frosted glass cards
- Hero metrics grids (4 numbers in a row as the first thing you see)
- Identical card grids with no visual variation
- Generic system fonts where the brand font should be
- Dark mode with neon accents
- Decorative elements that serve no content purpose
- Bounce/elastic easing on every element

**The test:** If you showed this to someone and said "AI made this," would they believe you immediately? If yes, fix it.

## Color Palette
Copied from the live tokens in `src/app/globals.css` (`:root`, exposed to Tailwind in `@theme inline`). Values are open to revision during polish phases — change the token, then this table.

- Background: `--background` `oklch(0.985 0.002 247)` — near-white page ground. Cards and popovers sit on pure white `--card` / `--popover` `oklch(1 0 0)`.
- Text: `--foreground` `oklch(0.145 0.03 256)`; secondary text `--muted-foreground` `oklch(0.535 0.02 256)`.
- Primary: brand red `--primary` `oklch(0.568 0.208 27)` with white `--primary-foreground` — buttons, active nav, focus ring (`--ring`), icons on light tiles.
- Primary strong: `--primary-strong` `oklch(0.48 0.18 27)` — links and small red text on white (7.18:1, where `--primary` is 5.01:1).
- Neutral fills: `--secondary` / `--muted` / `--accent` `oklch(0.965 0.002 247)` — hover fills, chips, quiet panels.
- Borders: `--border` / `--input` `oklch(0.8 0.006 247)`.
- Destructive: `--destructive` `oklch(0.505 0.196 16)` — crimson-rose, deliberately off-hue from the brand red so invalid fields don't read as brand-highlighted.
- Ink: `--ink` `oklch(0.19 0.004 27)` — footer ground and dark text on warm panels.
- Golden Hour: `--golden-hour` `oklch(0.68 0.16 65)` — star ratings and warm icon accents.
- Warm Sand: `--warm-sand` `oklch(0.955 0.028 70)` — warm callouts, contact tiles, the enquiry receipt band.
- Success: `--success` `oklch(0.6 0.13 150)` — confirmations.
- Testimonial accent: `--testimonial-accent` `oklch(0.68 0.21 27)` — review-band headline and active carousel dot, on the dark photo overlay only, never on light backgrounds.
- Midnight Karst: `oklch(0.34 0.06 176)`, hardcoded in `hero-section.tsx` — the flat ground behind the hero video (`lg` and up), shown until the video plays or when it never does.
- Radius: `--radius` `0.625rem`.

Leftover teal from the old palette is still hardcoded in three places and is not a brand colour: `#0F766E` as the manifest `theme_color` and the global-error button, and an `emerald-600` route loading spinner.

## Typography
**Plus Jakarta Sans** (400, 500, 600, 700, 800) via `next/font/google` — body text, UI elements, navigation. **Lora** serif (400, 500, 600, 700) — hero headlines and editorial emphasis. The pairing gives editorial warmth (serif headlines) with clean readability (sans-serif body). CJK fallback via `:lang()` selectors (system fonts, no bandwidth overhead).
