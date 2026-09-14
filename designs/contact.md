# Contact Page — Teardown & Design Spec

Source reference: `https://meetup.travel/contact`
Captured: 2026-09-13 · live DOM + computed styles · viewports 1440×900 and 375×812.
Written in English to match `cruise-v2.md` / `tour-v2.md`.

**One-line thesis:** this is not a "contact us" page. It is a **lead-qualification form disguised as a contact page** — the entire layout exists to get a name + WhatsApp + trip brief into the sales pipeline, and every other element (hours, hotline, offices, trust cards) is placed to remove objections around that form.

---

## 1. Page anatomy (top → bottom)

| # | Block | Container | Notes |
|---|-------|-----------|-------|
| 0 | Breadcrumbs | `max-w-[1200px] px-4 pt-4 sm:px-6 lg:px-6 lg:pt-6` | `Homepage › Contact`, 10px mobile / 12px desktop |
| 1 | Hero (text only, no image) | `max-w-[1200px] px-6`, `pt-10 lg:pt-12 pb-2.5`, centered | eyebrow pill + h1 + subline |
| 2 | Deflection bar | same container, `mt-6` | "Still deciding?" → **Explore tour packages** — routes cold traffic away from the form |
| 3 | Quick-contact strip | `mt-[18px] grid 1 / sm:2 / lg:4` | Timezone · Working hours · Hotline (`tel:`) · Email (`mailto:`) |
| 4 | 2-column body | `mt-7 grid items-start gap-6 lg:grid-cols-[1fr_360px]` | left = form card, right = trust rail |
| 4a | └ Lead form card | `rounded-[18px] border bg-white`, heavy shadow | gradient header → proof strip → 3 field sections → submit footer |
| 4b | └ Trust rail | `aside grid gap-4 lg:sticky lg:top-5 lg:self-start` | expert photo card · "Why choose" CTA card · offices card |
| — | Page background | `bg-[#F5F9F8] pb-14` | mint-tinted page ground, white cards on top |

**No map. No office photos. No social icons. No FAQ. No live-chat widget.** Deliberate: every removed element is one more thing that could pull a lead out of the form.

**Structural fact:** the form is a *single* white card. Its internal sections are separated by `border-b border-[#EFF2F1]` hairlines and `px-8 py-5`, never by nested cards. Only the optional section gets a tint (`bg-[#F4F7F6]`). One card level — no cards-in-cards.

---

## 2. Desktop wireframe (1440px, container 1200 / content 1152)

```
   Homepage >  Contact                                             breadcrumb 12px
   +------------------------ max-w-1200 - px-24 ------------------------------+
   |                    ( * LOCAL EXPERT ADVICE )       pill, mint bg, 11px   |
   |        Going to Vietnam? Let a local expert handle it   h1 34px x-bold   |
   |                            ^^^^^^^^^^^^^ accent teal                     |
   |        Tell us about your trip and we'll take care of everything A to Z  |
   |                                           subline 15px/1.6, max-w 620    |
   | +-- r16 - white - border - shadow ---------------------- h=80 ---------+ |
   | | (!) Still deciding if Vietnam is for you?        [ Explore tour     ] | |
   | |     No need to get in touch yet - browse ready-made [ packages  -> ] | |
   | +----------------------------------------------------------------------+ |
   | +- TIMEZONE --+ +- WORKING HRS -+ +- HOTLINE ----+ +- EMAIL ----------+  |
   | | (o) GMT+7   | | (o) Mon-Fri   | | (o) +84 948..| | (o) Local-expert@|  |  h=92
   | +-------------+ +- 8:30-20:00 --+ +- tel: link --+ +- mailto: link ---+  |
   |                                                                          |
   | +--------- form card 768 ----------+   +---- rail 360 (sticky top 20) -+ |
   | | == gradient 135deg #2E8B86 -> #5BC4BF ==|   | == r16 white ========== | |
   | | | (FOR PLANNING YOUR NEXT TRIP)   |   | |  [ expert photo 4:3 ]     | |
   | | | Talk to a Vietnam local expert  |   | |   ~~ gradient scrim ~~    | |
   | | | Share your plans and a local... |   | |   Real local experts      | |
   | | +---------------------------------+   | +---------------------------+ |
   | | +- #E8F5F4 proof strip h=43 ------+   | | What we handle for you    | |
   | | | v Reply within 1 working day    |   | | - Full itinerary ...      | |
   | | | v Real local expert, not a bot  |   | | - Tours, hotels, transport| |
   | | | v Handled A to Z                |   | | - On-the-ground support   | |
   | | +---------------------------------+   | +---------------------------+ |
   | | +- S1 About you --- px-8 py-5 ----+   | == gradient card, white CTA == |
   | | | (icon) About you                |   | | THE MEETUP DIFFERENCE     | |
   | | |        So we know who we're...  |   | | Why choose Meetup?        | |
   | | | Your name *       [__________]  |   | | Local experts, honest...  | |
   | | | WhatsApp *      Email *         |   | | [ Why choose Meetup   -> ]| |
   | | | [VN +84|____]   [____________]  |   | +---------------------------+ |
   | | +- S2 Your trip ------------------+   | == r16 white ================ |
   | | | When will you come? *  How long*|   | | (pin) Our offices         | |
   | | | [date picker]          [select v]   | | Hanoi - 16th Floor...     | |
   | | | Number of travellers *          |   | | ------------------------- | |
   | | | [Adults 12+   (-) 1 (+)]        |   | | Ho Chi Minh City - 53...  | |
   | | | [Children <12 (-) 0 (+)]        |   | +---------------------------+ |
   | | | Travel style - budget pp/day *  |   +-------------------------------+ |
   | | | [(o) 4-Star from US$150 ]       |                                     |
   | | | [( ) 5-Star from US$180 ]       |                                     |
   | | | When are you planning to book? *|                                     |
   | | | [select v]                      |                                     |
   | | +- S3 tinted #F4F7F6 -------------+                                     |
   | | | (star) Help us tailor it better |  collapsed accordion                |
   | | |        Skip if you prefer... [OPTIONAL] v                             |
   | | +- footer border-t ---------------+                                     |
   | | | [    >  Send my trip details  ] |  h=52, full width                   |
   | | |  (lock) We respect your privacy |  11px muted                         |
   | | +---------------------------------+                                     |
   +--------------------------------------------------------------------------+
```

---

## 3. Design tokens observed (source site)

| Role | Value | Used for |
|------|-------|----------|
| Page ground | `#F5F9F8` | body behind cards |
| Card surface | `#FFFFFF` | all cards, inputs |
| Tint surface | `#E8F5F4` | eyebrow pill, proof strip, icon chips |
| Tint surface 2 | `#F4F7F6` | optional section, country-code button |
| Hairline (outer) | `#DCE6E4` | card borders, input borders |
| Hairline (inner) | `#EFF2F1` | form section dividers, list dividers |
| Brand deep | `#1F6F6B` | primary buttons, icons, labels |
| Brand mid | `#2E8B86` | hover, gradient start, selected border |
| Brand light | `#5BC4BF` | focus border, gradient end |
| Ink | `#1A2E2C` | headings, input text |
| Body | `#3D5450` | paragraphs |
| Muted | `#7A8B88` | hints, eyebrow labels |
| Warm bg / fg | `#FEF4E0` / `#B8860B` | deflection bar icon, optional-section icon |
| Error | `#E74C3C` | required `*`, error border, error text |

**Radius scale:** `10px` inputs · `11px` icon chips & style cards · `12px` submit & pills · `14px` quick-contact cards · `16px` rail cards & deflection bar · `18px` form card · `24px` pill button.

**Shadow scale:**
- ambient card — `0 4px 16px rgba(31,111,107,0.07)`
- gradient card — `0 12px 30px rgba(31,111,107,0.22)`
- form card — `0 24px 60px rgba(31,111,107,0.16), 0 4px 12px rgba(0,0,0,0.05)` ← deliberately the heaviest shadow on the page, so the form reads as the page's focal object

**Type scale:** h1 26 → 34px extrabold, tracking-tight, `leading-[1.12]` · form h2 23px · rail h3 17px · section title 15.5px bold · body 15px/1.6 · label 12.5px semibold · input 14px · hint & error 11.5px · eyebrow 10.5–11px bold uppercase `tracking-[0.06em]`–`[0.12em]`.

Source body font is **Inter**. GetGo uses Plus Jakarta Sans + Lora — see §8.

---

## 4. Form spec — field by field

| § | Field | Control | Req | Placeholder / options | Hint |
|---|-------|---------|-----|----------------------|------|
| 1 About you | Your name | `input[type=text]` | ✔ | `John Smith` | — |
| 1 | WhatsApp number | country-code popover + `input[type=tel]`, grid `[118px_1fr]` | ✔ | `999 888 222`, default VN +84 | "Our expert will contact you here" |
| 1 | Email | `input[type=email]` | ✔ | `you@email.com` | "Backup if we can't reach you by phone" |
| 2 Your trip | When will you come? | `input[type=date]`, `min` = today | ✔ | — | — |
| 2 | How long will you stay? | `select` | ✔ | Less than 4 days / 4–7 / 8–14 / More than 14 | — |
| 2 | Number of travellers | 2 stepper cards (Adults "Age 12+", Children "Under 12") | ✔ | defaults 1 / 0 | — |
| 2 | Travel style · budget pp/day (USD) | 2 radio cards | ✔ | 4-Star (from US$150) "Premium hotels, curated experiences" · 5-Star (from US$180) "Luxury resorts, private guides" | — |
| 2 | When are you planning to book? | `select` | ✔ | Within 1 week — ready to book now / Within 1 month / 1–3 months out / Just exploring options | — |
| 3 Optional | Any special occasion? | text | ✗ | `Honeymoon, anniversary, birthday...` | "We can arrange small surprises — flowers, cake…" |
| 3 | Anything we should know? | `textarea` `min-h-[70px] resize-y` | ✗ | `Dietary needs, mobility, family with toddlers…` | "Vegetarian, allergies, slow pace — anything helps" |
| 3 | Destinations or experiences? | text | ✗ | `Sapa, Hoi An, Ha Long Bay, food tours...` | "Or leave blank — your expert will suggest places" |
| — | honeypot | `input[name=website_url]`, `absolute -left-[9999px] size-px` | — | — | spam trap |

**Control geometry:** every input/select is `min-h-[46px] rounded-[10px] border-[1.5px] border-[#DCE6E4] px-3.5 py-3 text-[14px]`. Focus = `border-[#5BC4BF] ring-[3px] ring-[#5BC4BF]/20`. Submit `min-h-[52px] rounded-[12px]`, full width. Stepper buttons `size-[26px] rounded-full bg-[#E8F5F4]`, clamped at bounds via `disabled:opacity-40`.

**Radio card states:** idle `border-[#DCE6E4] bg-white` + ring `border-[#B5BFBB]` · hover `border-[#5BC4BF] bg-[#F2FAF9]` · selected `border-[#2E8B86] bg-[#E8F5F4]` with inner dot `size-2.5 rounded-full bg-[#1F6F6B]` inside an 18px ring.

**Country-code popover:** Base UI popover (`aria-haspopup="dialog"`, `aria-label="Select country calling code"`), panel ≈280×306, search input `Search country or code`, rows = flag + country name + dial code.

**Section header pattern:** `size-8 rounded-[9px]` icon chip (mint `#E8F5F4`/`#1F6F6B`; warm `#FEF4E0`/`#B8860B` for the optional section) + 15.5px bold title + 12px muted subtitle. Optional section header is a `<button>` toggling the body, with an `OPTIONAL` pill pushed right by `ml-auto`.

**Validation (observed):** client-side only, on submit, per field. No native `required` attributes — validation is fully JS-owned. Error border `#E74C3C`, message `<p class="mt-1 text-[11.5px] text-[#E74C3C]">`. Copy is human, not machine: "Name is required", "WhatsApp number is required", "Email is required", "Please pick a date", "Please choose an option".

---

## 5. UX logic — why it is arranged this way

1. **Qualify before contact.** The form never asks "how can we help?". It asks *dates → duration → party size → budget tier → booking intent* — exactly the five answers a sales team needs to route and price a lead. "When are you planning to book?" is pure lead scoring.
2. **Deflection before commitment.** The "Still deciding?" bar sits *above* the form on purpose: unqualified dreamers get sent to tour packages instead of filling the lead queue with junk.
3. **WhatsApp primary, email fallback.** Hint copy says it outright ("Our expert will contact you here" / "Backup if we can't reach you by phone"). Correct channel priority for inbound SEA travel.
4. **Effort laddering.** Every required field is a tap or a select — exactly *one* required free-text field (name). Everything needing prose lives behind the collapsed **OPTIONAL** accordion. Perceived effort stays low; depth stays available.
5. **Three-section chunking** with icon + subtitle ("About you / So we know who we're talking to") turns a 10-field form into three small asks and gives progress legibility without a progress bar.
6. **Promise placement.** The mint proof strip (Reply within 1 working day · Real local expert, not a bot · Handled A to Z) sits *between* the header and the first field — the response-time objection is answered at the moment of commitment.
7. **Budget as a choice, not a number.** "What's your budget?" is friction; two priced tier cards (US$150 / US$180 pp/day) qualify spend *and* anchor pricing in one gesture.
8. **The rail is objection handling, in order:** who am I talking to (expert photo) → what do I get (3 bullets) → why you, not the other site (CTA card) → are you real (two physical office addresses).
9. **Sticky rail, non-sticky submit.** Rail is `lg:sticky top-5` so trust stays on screen the whole scroll; nothing else is fixed, because the form *is* the page.
10. **Hotline and email are cards, not body text.** Real `tel:` / `mailto:` anchors with hover lift — escape hatches for people who will never fill a form.

---

## 6. Responsive behaviour

| Breakpoint | Behaviour |
|-----------|-----------|
| `<640` | all 1-col: quick-contact stacks, name/phone/email stack, date+duration stack, steppers stack, style cards stack |
| `≥640` (`sm`) | quick-contact 2-col; phone+email, date+duration, steppers, style cards → 2-col |
| `≥1024` (`lg`) | quick-contact 4-col; body becomes `[1fr_360px]`; rail becomes sticky |

Mobile source order = form first, rail after (plain DOM order, no `order` overrides). Total mobile page height ≈4960px at 375px.

**Two defects — do not copy:**
- Form sections keep `px-8` (32px) at 375px → the content column is only ~263px wide. Step down to `px-5` below `sm`.
- No mobile sticky submit. On a ~1.8k-px form the CTA is offscreen for the entire fill. GetGo's mobile-first rule (DESIGN.md §3) demands one.

---

## 7. Accessibility & SEO audit of the source

| Item | Source | Verdict |
|------|--------|---------|
| `h1` | "Going to Vietnam? Let a local expert handle it" | ✔ single, present |
| Heading order | h1 → h2 (form) → h3 (rail) | ✔ |
| `title` / `description` / `canonical` | present, canonical `/contact` | ✔ |
| JSON-LD | `TravelAgency` + `WebSite` (org level) | ⚠ no `ContactPage`, no `BreadcrumbList`, no `PostalAddress` despite showing two offices |
| `hreflang` | none | ✘ GetGo has 5 locales — must add |
| Label association | labels are `<span>`, no `<label for>` / `aria-labelledby` | ✘ |
| Error semantics | no `aria-invalid`, no `aria-describedby`, no `role="alert"`, no focus/scroll to first error | ✘ |
| Required semantics | visual `*` only, no `required` / `aria-required` | ✘ |
| Touch targets | inputs 46–48px, submit 52px, **steppers 26px** | ⚠ steppers fail 44px |
| Motion | hover translate/shadow only; no `prefers-reduced-motion` guard observed | ⚠ |
| Contrast | muted `#7A8B88` on white ≈3.6:1 at 11.5px | ⚠ fails AA for body text |

---

## 8. Adaptation plan for GetGo Travel

**Keep — the structure is right:**
- 2-col `[1fr_360px]` with sticky trust rail
- 3-section chunked form with icon headers + subtitles
- qualification fields: dates, duration, party size steppers, budget tier cards, booking intent
- collapsed OPTIONAL accordion holding all prose fields
- proof strip between form header and first field
- deflection bar above the form, pointing at the cruise/tour listings
- quick-contact 4-up strip with real `tel:` / `mailto:`
- honeypot + JS validation with human error copy

**Change:**

| Source | GetGo |
|--------|-------|
| `#1F6F6B` / `#2E8B86` / `#5BC4BF` teal ramp | Emerald Bay `oklch(0.465 0.1 175)` primary · Midnight Karst `oklch(0.34 0.06 176)` deep ink · Jade Mist `oklch(0.88 0.1 170)` tint surfaces |
| `#FEF4E0` / `#B8860B` warm | Warm Sand `oklch(0.95 0.04 85)` / Golden Hour `oklch(0.68 0.16 65)` |
| Inter | Plus Jakarta Sans body + **Lora for the h1** (editorial pairing per DESIGN.md) |
| Gradient form header + gradient CTA card | flat brand surface, or a *photographic* header. A 135° two-stop teal gradient is an AI-slop tell; DESIGN.md bans gratuitous gradients |
| `backdrop-blur` header badge | drop it — glassmorphism is on the anti-slop list |
| "travellers" | **"travelers"** per content rules |
| generic Vietnam copy | "Ha Long" wherever the bay is named — never "Halong" |
| no sticky mobile CTA | add `fixed bottom-0 lg:hidden` submit bar, ~72px, matching the cruise/tour pages |
| 26px steppers | 44px minimum |
| `<span>` labels | real `<label for>`, `aria-describedby` hints, `aria-invalid`, `role="alert"` error text, focus the first invalid field on submit |
| no `ContactPage` / `BreadcrumbList` LD | add both, plus `PostalAddress` per office |
| English only | 5 locales — every key in `messages/{en,vi,zh,ko,ja}.json`; `Link` from `@/i18n/navigation`; `setRequestLocale(locale)`; `generateMetadata()` |

**Do not import:** the double-gradient look, the blurred badge, hero-metric framing, or any "avoid scams / scam-free" reassurance. Trust here comes from office addresses, working hours, the reply-time promise, and a real expert photo — concrete proof, per DESIGN.md §1.

**Copy direction (GetGo voice):** low-pressure CTAs — "Tell us about your trip", "Talk to our team" — never "Send my trip details now". Second person, present tense. Never claim founders answer personally; say "our team".

---

## 9. Build checklist

- [ ] `src/app/[locale]/contact/page.tsx` — `setRequestLocale`, `generateMetadata()`, `ContactPage` + `BreadcrumbList` JSON-LD
- [ ] `ContactHero` — eyebrow pill, Lora h1, subline, deflection bar
- [ ] `QuickContactStrip` — 4 cards; pull values from `getBrandName()` / `getBrandEmail()`, never hardcoded
- [ ] `TripEnquiryForm` — client component, 3 sections, zod schema, honeypot, a11y error handling
- [ ] `PhoneField` — country-code popover with search (shadcn Popover + Command), default VN +84
- [ ] `TravelerStepper` — 44px controls, min/max clamp
- [ ] `TravelStyleCards` — radio group, priced tier cards
- [ ] `TrustRail` — expert image (`next/image`, static import, master ≥1440px wide for the 360px 4:3 slot), handled-for-you list, differentiator CTA, offices
- [ ] `MobileSubmitBar` — sticky, `lg:hidden`
- [ ] translation keys present in all 5 message files
- [ ] `pnpm exec tsc --noEmit` + `pnpm exec biome check --write`
