# Cruise Detail Page v2 — Teardown & Design Spec

Source reference: `https://meetup.travel/diy-traveller/ambassador-signature-cruise-lan-ha-bay-cat-ba`
Captured: 2026-08-20 · viewports 1440×900 (desktop), 375×812 (mobile) · live DOM + computed styles.

Scope: **main content only** (everything between site header and site footer), plus the booking rail and mobile sticky CTA that belong to it.

---

## 1. Page anatomy (top → bottom)

| # | Block | Container | Notes |
|---|-------|-----------|-------|
| 0 | Gallery mosaic | full-width inside `max-w-[1240px]`, above breadcrumbs | 5 tiles, `2fr 1fr 1fr` × 2 rows, h=390px |
| 1 | Breadcrumbs | same container, `py-4` | 3 levels, last = product title, `line-clamp-1 max-w-[260px]` |
| 2 | Sticky section tabs | full-bleed bar, `sticky top-65px`, `z-80` | Places · Description · Day by day · Included · Reviews |
| 3 | 2-column body | `grid lg:[1fr_356px] gap-6 pt-6` | left = content card, right = booking rail |
| 3a | └ Content card | `rounded-2xl border bg-white p-7` | wraps sections 4–8 |
| 4 | Place visited | `#s-place` | chip row |
| 5 | Description | `#s-about` | prose |
| 6 | Details / Day by day | `#s-iti` | bordered accordion group (itinerary + cabin types together) |
| 7 | What's included | `#s-inc` | 2 bordered cards (Included / Excluded) |
| 8 | What our guests say | `#s-rv` | rating strip + Embla review carousel |
| 9 | You might also like | outside content card, `mt-8` | 4-up product cards |
| 10 | Trust bar | `mt-7`, bordered pill row | licence · payment methods · company name |
| — | Booking rail | `aside lg:sticky top-126px` | option → guests → add-ons → totals → CTA → cancellation |
| — | Mobile bottom CTA | `fixed bottom-0 lg:hidden` | Total + Book now + wishlist, h≈72px |

**Key structural fact:** the whole editorial body lives inside ONE white rounded card on a mint-tinted page background (`--bg #f4f9f8`). Sections inside are separated by whitespace + `h2`, not by nested cards. Only inclusions and the accordion group get their own hairline borders. No cards-in-cards beyond one level.

**SEO gap in the source:** there is **no `<h1>` anywhere in main** — the product title appears only in the breadcrumb tail and `<title>`. Do not copy that. v2 must render a real `h1`.

---

## 2. Desktop wireframe (1440px)

```
┌──────────────────────────────── site header (sticky, h=70) ────────────────────────────────┐
└────────────────────────────────────────────────────────────────────────────────────────────┘
   ┌────────────────────── max-w-1240 · px-24 ──────────────────────┐
   │ ┌───────────────────────────┬─────────────┬─────────────┐      │
   │ │                           │   photo 2   │   photo 3   │      │  gallery
   │ │        photo 1 (hero)     ├─────────────┼─────────────┤      │  h = 390
   │ │        2fr x 2 rows       │   photo 4   │  photo 5    │      │  gap = 8
   │ │                    [1/8]  │             │ ░ +3      ░ │      │  r = 14
   │ └───────────────────────────┴─────────────┴─────────────┘      │
   │ Homepage >  For DIY Traveller >  Ambassador Signature...       │  breadcrumbs 12px
   └────────────────────────────────────────────────────────────────┘
┌── sticky tabs · top:65 · bg rgba(244,249,248,.96) + backdrop-blur ─────────────────────────┐
│  Places │ Description │ Day by day │ Included │ Reviews    (active = 2px mint underline)   │
└────────────────────────────────────────────────────────────────────────────────────────────┘
   ┌──────────── content col (1fr, 812) ───────────┐  ┌──── rail 356 ─────┐
   │ ╔═══ white card · r18 · border --rule ══════╗ │  │ ╔══ r16 · white ══╗│
   │ ║ H2 Place visited                          ║ │  │ ║ OPTION          ║│
   │ ║ ( * Ha Long Bay )  ( * ... )   chips       ║ │  │ ║ (o) Balcony Cabin║│
   │ ║                                           ║ │  │ ║ ( ) Exec Balcony ║│
   │ ║ H2 Description                            ║ │  │ ║ ( ) Captains View║│
   │ ║ 15px / 1.7 prose, gap-4 between blocks    ║ │  │ ║ ( ) Balcony Suite║│
   │ ║                                           ║ │  │ ╟─────────────────╢│
   │ ║ ┌─ r14 hairline box ─────────────────────┐║ │  │ ║ GUESTS [1 guest]║│
   │ ║ │ H2 Details            Collapse all ^   │║ │  │ ║ Cabin 180USD -1+║│
   │ ║ │ - - - dashed divider - - - - - - - - - │║ │  │ ╟─────────────────╢│
   │ ║ │ [01] Itinerary                      v  │║ │  │ ║ ADDITIONAL SVC  ║│
   │ ║ │   ┌ mint-tint meta strip ───────────┐  │║ │  │ ║ Roundtrip  - 0 +║│
   │ ║ │   │ 2 days · departure · pickup     │  │║ │  │ ╟─ #F0F4F2 ───────╢│
   │ ║ │   └─────────────────────────────────┘  │║ │  │ ║ Subtotal 180 USD║│
   │ ║ │   ┌ yellow-soft HIGHLIGHT box ──────┐  │║ │  │ ║ Total    180 USD║│
   │ ║ │   │ italic 13.5 / 1.7               │  │║ │  │ ╟─────────────────╢│
   │ ║ │   └─────────────────────────────────┘  │║ │  │ ║ ! pick date at  ║│
   │ ║ │   WHAT YOU'LL DO (10.5 caps)           │║ │  │ ║   checkout      ║│
   │ ║ │   Day 1: 11:00 ...  (portable text)    │║ │  │ ║ [ Book now ][♡] ║│
   │ ║ │   [img][img][img][img +1]  4-up 4:3    │║ │  │ ╟─────────────────╢│
   │ ║ │ - - -                                  │║ │  │ ║ CANCELLATION    ║│
   │ ║ │ [02] Ambassador Balcony Cabin       v  │║ │  │ ║ • Flights...    ║│
   │ ║ │ [03] ... [04] ... [05] ...             │║ │  │ ║ • Group tours...║│
   │ ║ └────────────────────────────────────────┘║ │  │ ║ • Private...    ║│
   │ ║ H2 What's included                        ║ │  │ ╚═════════════════╝│
   │ ║ ┌── Included r13 ────┬── Excluded r13 ───┐║ │  │   sticky top:126   │
   │ ║ │ + Canapes          │ - Massage, spa    │║ │  └────────────────────┘
   │ ║ │ + Taichi & cooking │ - Kayaking (+15)  │║ │
   │ ║ └────────────────────┴───────────────────┘║ │
   │ ║ H2 What our guests say                    ║ │
   │ ║ ┌ mint-tint strip ─────────────────────┐  ║ │
   │ ║ │ 4.9  Excellent on Tripadvisor  Read >│  ║ │
   │ ║ └──────────────────────────────────────┘  ║ │
   │ ║ < [review][review][review]...  36% basis >║ │
   │ ╚═══════════════════════════════════════════╝ │
   │  H2 You might also like              View all>│
   │  [card][card][card][card]   4 × 193 · gap 14  │
   │  ┌ trust pill row ─────────────────────────┐  │
   │  │ licence  ·  Visa/MC/JCB/Amex  ·  company│  │
   │  └─────────────────────────────────────────┘  │
   └───────────────────────────────────────────────┘
```

---

## 3. Mobile wireframe (375px)

```
┌─────────── header sticky h=70 ───────────┐
├──────────────────────────────────────────┤
│ ┌──────────────────────────────────────┐ │  single hero, aspect 2/1
│ │            photo 1          [ 1 / 8 ]│ │  r=14, tap → lightbox
│ └──────────────────────────────────────┘ │  (tiles 2-5 hidden below lg)
│ Homepage > For DIY Traveller >           │
│ Ambassador Signature Cruise - Lan...     │
├─ sticky tabs, horizontal scroll, no bar ─┤
│ Places  Description  Day by day  Inclu..>│
├──────────────────────────────────────────┤
│ ╔ white card, p-6, r18 ══════════════════╗│
│ ║ Place visited                          ║│  h2 stays 20px
│ ║ ( * Ha Long Bay )                      ║│
│ ║ Description ...                        ║│
│ ║ ┌ Details ─────────── Collapse all ^ ┐ ║│
│ ║ │ [01] Itinerary                   v │ ║│
│ ║ │ meta strip wraps to 2-3 lines      │ ║│
│ ║ │ HIGHLIGHT box                      │ ║│
│ ║ │ [img][img]  2-up on mobile         │ ║│
│ ║ └────────────────────────────────────┘ ║│
│ ║ Included  (1 col, stacked)             ║│
│ ║ Excluded                               ║│
│ ║ 4.9 strip → wraps                      ║│
│ ║ < review card basis-full  swipe >      ║│
│ ╚════════════════════════════════════════╝│
│ You might also like  (1 col ≤640, 2 ≥640)│
│ trust pill row (wraps to 3 lines)        │
│ ╔ BOOKING CARD (falls here, full width) ═╗│  ← rail unstacks to bottom
│ ║ OPTION / GUESTS / ADD-ONS / POLICY     ║│    totals block is lg:hidden
│ ╚════════════════════════════════════════╝│
├──────────────────────────────────────────┤
│ Total          [ Book now → ]      [ ♡ ] │  fixed bottom, h≈72, white,
│ 180 USD                                  │  shadow 0 0 40 rgba(0,0,0,.06)
└──────────────────────────────────────────┘
```

**Mobile ordering flaw to fix in v2:** the source drops the whole booking card to `scrollY ≈ 8486` of a 10884px document — nobody reaches it. v2 should render a compact price/option summary **directly under the hero** on mobile and keep the full configurator in a bottom sheet opened by the sticky CTA.

---

## 4. Design system extracted

### 4.1 Color tokens (source site)

```
--bg          #f4f9f8   page background (mint-tinted off-white)
--background  #f7f9f8
--card        #ffffff
--ink         #13302c   headings / primary text
--ink-soft    #51635f   body copy
--ink-faint   #8a9a96   meta, breadcrumbs, "Excluded" header
--rule        #e7edeb   1px borders
--rule-soft   #f1f5f4   inner dividers, image placeholders
--mint        #3bbcb7   primary CTA fill
--mint-deep   #2a9b96   CTA hover, link accent, section accent
--mint-dark   #257496   chip text (= --navy)
--mint-soft   #e2f3f5   chip fill, step-number badge
--mint-tint   #f3fbfa   meta strip, rating strip
--yellow-soft #fff9e3   HIGHLIGHT box fill
--yellow-deep #b8860b   HIGHLIGHT label
--orange      #f6863a   (unused in main)
--danger      #d9534f
--shadow      0 1px 2px  rgba(19,48,44,.05)
--shadow-md   0 4px 16px rgba(19,48,44,.07)
--radius      0.625rem
```

Hard-coded one-offs in the booking rail (system leak, do not copy): `#e8e8e8`, `#f0f0f0`, `#9a9a9a`, `#1a6670`, `#095F52`, `#0B7C6A`, `#F0F4F2`, `#194f4d`, `#e0a82e`, `#fdf8ec`, `#4A5C58`. Review cards use a *different* slate ramp entirely (`#e2e8f0`, `#0f172a`, `#475569`, `#1d6dc7`) — clear sign that block was built by another hand.

### 4.2 GetGo mapping (use ours, not theirs)

| Source role | GetGo token |
|---|---|
| `--mint` primary CTA | Emerald Bay `oklch(0.465 0.1 175)` |
| `--mint-deep` hover/link | Emerald Bay darkened ~6% |
| `--mint-soft` chip fill | Jade Mist `oklch(0.88 0.1 170)` |
| `--mint-tint` strip | Jade Mist @ 20% or `#f2faf8` |
| `--yellow-soft` highlight | Warm Sand `oklch(0.95 0.04 85)` |
| `--yellow-deep` label | Golden Hour `oklch(0.68 0.16 65)` |
| `--ink` / `--ink-soft` | Midnight Karst `#134E4A` / 70% mix |
| `--bg` | Parchment `#f5f0e8` or neutral `#faf9f7` |

Rating stars stay Golden Hour. Never introduce a second neutral ramp (the slate leak above).

### 4.3 Type scale

```
--t-h1    30px / 1.22        page title (unused on source!)
--t-h2    20px / 1.30  bold  tracking -0.01em   section headings
--t-h3    16px / 1.40        accordion item title (600)
--t-body  15px / 1.70        description prose
--t-sm    13.5px / 1.60      itinerary body, tab labels, card titles
--t-xs    12px / 1.50        meta, breadcrumbs, badges, policy
--t-micro 10.5px             uppercase eyebrows, tracking .11em, weight 800
```

Font: Inter, single family, 400/500/600/700/800. **GetGo replaces this**: Lora for `h1`/`h2`, Plus Jakarta Sans for everything else. That alone kills 80% of the "generic SaaS" read.

### 4.4 Radii, spacing, borders

```
r 18px  outer content card, booking rail (rounded-2xl)
r 14px  gallery tiles, accordion group box, related cards, trust bar
r 13px  included/excluded cards
r 11px  HIGHLIGHT box
r 10px  meta strip
r  9px  itinerary thumbnails, photo-count badge
r  8px  rail option rows, Book now button
r  6px  qty steppers, add-on rows
full    place chips, guest pill

gap  8px  gallery
gap 12px  included/excluded columns
gap 14px  related grid, review carousel
gap 24px  content <-> rail
mb  28px  between content sections (mb-7)
pad 28px  content card (lg), 24px mobile
pad 20px  rail sections (lg), 16px mobile
```

Every divider is 1px `--rule`; the accordion item separator is **dashed** — a deliberate, cheap signal of "list continues".

### 4.5 Elevation

Almost flat. Only three shadows exist in main:

- booking rail: `0 0 40px rgba(0,0,0,.06)` (ambient, no offset)
- review card: `0 2px 12px -6px rgba(15,23,42,.12)`
- related card **on hover only**: `0 12px 30px rgba(59,188,183,.15)` — a *tinted* mint shadow, the one genuinely nice touch. Keep this idea with Emerald Bay.

---

## 5. Section-by-section spec

### 5.1 Gallery mosaic

- Grid `lg:grid-cols-[2fr_1fr_1fr] grid-rows-2`, fixed `h-390`, gap 8, all tiles `rounded-[14px]`, bg `--rule-soft` placeholder.
- Tile 1 spans both rows. Tiles 2–5 `hidden lg:block`.
- Below `lg`: only tile 1, `aspect-[2/1]`.
- Tile 1 badge bottom-right: `bg-white/95 rounded-[9px] px-2.5 py-1.5 text-12 font-semibold` + camera icon + `1 / 8`.
- Tile 5 overlay: `bg-black/55` → hover `bg-black/65`, centered `+3` (20px, 800) over `VIEW ALL PHOTOS` (12px, 600, uppercase, tracking-wider).
- Hover: tile 1 `scale-[1.02]`, tiles 2–5 `scale-[1.04]`, `duration-300`.
- All 5 tiles are `<button>` → open lightbox at that index.

**Lightbox:** full-screen `bg-black/~85`, contained image (~55% viewport width), `×` top-right, circular prev/next at left/right edges, `5 / 8` counter bottom-center. Keyboard arrows + Esc.

```
┌────────────────────────────────────────────────┐  bg-black/85
│                                          [ X ] │
│      ┌──────────────────────────────────┐      │
│  ‹   │                                  │   ›  │
│      │            image                 │      │
│      └──────────────────────────────────┘      │
│                    5 / 8                       │
└────────────────────────────────────────────────┘
```

### 5.2 Breadcrumbs

`<nav><ol class="flex flex-wrap items-center gap-2 text-[12px] text-[--ink-faint]">`, chevron 12px between items, last item `--ink`, `line-clamp-1 max-w-[260px]`. Ship JSON-LD `BreadcrumbList` alongside (source does not).

### 5.3 Sticky section tabs

- Full-bleed `sticky top-[65px] z-[80] border-y bg-[rgba(244,249,248,.96)] backdrop-blur-md`.
- Inner `max-w-1240 flex gap-0.5 overflow-x-auto scrollbar-none`.
- Item: `px-3 py-3 text-[13.5px] border-b-2 whitespace-nowrap`; idle `border-transparent text-[--ink-soft] font-medium`, active `border-[--mint] text-[--mint-deep] font-semibold`, hover `text-[--mint-deep]`, `transition-colors`.
- Targets use `scroll-mt-[130px]` (= 70 header + 50 tabs + 10 breathing).
- Scroll-spy updates active item; click = smooth anchor scroll.
- 5 items only — never overflow-hide, let it scroll on mobile.

### 5.4 Place visited

`h2` + `flex flex-wrap gap-2` of pill chips: `rounded-full bg-[--mint-soft] px-3 py-1.5 text-[12px] font-semibold text-[--mint-dark]` with a 12px map-pin icon. Height 31px. Links to destination pages (v2 improvement — source chips are inert spans).

### 5.5 Description

`h2` + `flex flex-col gap-4`; paragraphs `text-[15px] leading-[1.7] text-[--ink-soft]`, inner `gap-3.5`. Portable Text rendered. Source dumps `Overview: / Launched: / Scale: / Capacity:` as loose paragraphs — **v2 should promote these to a proper key-facts strip**:

```
┌──────────────┬──────────────┬──────────────┬──────────────┐
│ LAUNCHED     │ CABINS       │ CAPACITY     │ BAY          │
│ 2023         │ 39           │ 120 guests   │ Lan Ha       │
└──────────────┴──────────────┴──────────────┴──────────────┘
   10.5 caps eyebrow / 16px semibold value, hairline dividers
```

### 5.6 Details accordion (itinerary + cabins)

Group box: `rounded-[14px] border px-5 pb-5 pt-1.5`.
Header row: `flex justify-between py-4` — `h2 Details` + `Collapse all ^` button (12px, `--ink-soft`, hover mint).
Each item: `mt-4 border-t border-dashed pt-4 first-of-type:border-t-0 first-of-type:pt-0`.

Item trigger `<button class="flex w-full items-center justify-between text-left">`:

- index badge `rounded-md bg-[--mint-soft] px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[--mint-deep]` → `01`
- title `text-[16px] font-semibold`
- chevron 16px, rotates on open.

Item body `pt-3.5`:

1. **Meta strip** — `rounded-[10px] bg-[--mint-tint] px-3.5 py-2.5 text-[12px]`, `flex flex-wrap gap-x-4 gap-y-2`, each `icon 14px + <b>` (duration / departure / pickup).
2. **HIGHLIGHT box** — `rounded-[11px] bg-[--yellow-soft] px-4 py-3.5`; label `10.5px 800 uppercase tracking-wider text-[--yellow-deep]`; body `13.5px italic leading-[1.7] text-[--ink-soft]`.
3. **WHAT YOU'LL DO** — eyebrow `10.5px 800 uppercase tracking-[.11em] text-[--ink-faint]`; body prose `13.5px/1.6` with scoped heading overrides (`h1`→15px bold, `h2`→14.5px).
4. **Thumbnail row** — `grid grid-cols-2 lg:grid-cols-4 gap-2`, `aspect-[4/3] rounded-[9px]`, last tile `+N` overlay identical to gallery tile 5.

```
┌ Details ───────────────────────────── Collapse all ^ ┐
│                                                      │
│  [01]  Itinerary                                  v  │
│  ┌────────────────────────────────────────────────┐  │  mint-tint
│  │ 2 days  ·  Morning or afternoon  ·  Hotel p/u  │  │  r10
│  └────────────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────────────┐  │  yellow-soft
│  │ HIGHLIGHT                                      │  │  r11
│  │ italic editorial hook, 2-4 lines               │  │
│  └────────────────────────────────────────────────┘  │
│  WHAT YOU'LL DO                                      │
│  Day 1:                                              │
│   · 11:00  Check-in at Ambassador Waiting Lounge     │
│   · 11:45  Speedboat transfer to the cruise          │
│  Day 2: ...                                          │
│  [ img ][ img ][ img ][ img +1 ]     4-up, 4:3, r9   │
│ - - - - - - - - - - - - - - - - - - - - - - - - - -  │
│  [02]  Ambassador Balcony Cabin                   v  │
│  [03]  Ambassador Balcony Suite                   v  │
│  [04]  Executive Balcony Cabin                    v  │
│  [05]  Captain's View Ambassador Suite            v  │
└──────────────────────────────────────────────────────┘
```

⚠️ **Content-model smell:** items 02–05 are *cabin types*, not itinerary days, but they reuse the itinerary shell — so every cabin repeats "2 days / Morning or afternoon departure / Hotel pick-up & drop-off" and its content sits under a "WHAT YOU'LL DO" label. In v2 these are two separate section types: `#s-iti` day-by-day timeline, `#s-cabins` cabin cards (we already have `cabin-type-cards.tsx` / `cabin-types-carousel.tsx`).

### 5.7 What's included

`grid grid-cols-1 md:grid-cols-2 gap-3`. Each card `rounded-[13px] border px-5 pb-5 pt-4`.
Header `flex items-center gap-2 text-[16px] font-bold pb-2.5 border-b border-[--rule-soft]` — Included = `--mint-deep`, Excluded = `--ink-faint`.
List `flex flex-col gap-2.5`, items 13.5px with check / cross icon.

```
┌── Included ─────────────────┐ ┌── Excluded ─────────────────┐
│ ✓ Canapes                   │ │ ✕ Massage, spa treatments   │
│ ✓ Taichi & cooking class    │ │ ✕ Kayaking (+15 / 2 people) │
│ ✓ Bamboo boat rowing        │ │ ✕ Tips & other expenses     │
│ ✓ Port & sightseeing fees   │ │                             │
│ ✓ Pickup in Hanoi Old Qtr   │ │                             │
└─────────────────────────────┘ └─────────────────────────────┘
   header mint-deep, r13           header ink-faint, r13
```

### 5.8 Reviews

- `h2 What our guests say`
- Rating strip: `rounded-xl bg-[--mint-tint] px-4 py-3.5 flex flex-wrap items-center gap-3.5` — `4.9` at `26px/800/tracking--0.02em/--mint-deep`, then `Excellent on Tripadvisor` (13.5 semibold) over `Verified reviews from ...` (12px), then `Read all reviews →` pushed right (`ml-auto`, 12px semibold mint).
- Carousel: Embla, slides `basis-full sm:basis-[55%] md:basis-[40%] lg:basis-[36%]`, `pl-3 lg:pl-4` gutter.
- Card: `rounded-2xl border bg-white shadow-[0_2px_12px_-6px_rgba(15,23,42,.12)]`, top image `aspect-[249/160]`, then avatar 48px + name/date, 5 stars 14px, title 12px semibold, body `12px/1.55 line-clamp-4`, `Read more` link, footer platform logo 24px + source label pinned `mt-auto`.
- Arrows: `size-9 lg:size-10 rounded-full bg-black/50 text-white`, absolutely centered vertically, pushed half-outside the track on `lg` (`-translate-x-1/2`), disabled state at the ends.

```
┌ mint-tint rating strip ─────────────────────────────────────┐
│  4.9   Excellent on Tripadvisor            Read all reviews >│
│        Verified reviews from Meetup Travel guests            │
└─────────────────────────────────────────────────────────────┘
 (‹)┌── card 36% ──┐┌── card 36% ──┐┌── card 36% ─(›)
    │   photo      ││              ││
    │ (o) name     ││              ││
    │     date     ││              ││
    │ ★★★★★        ││              ││
    │ Title 12/600 ││              ││
    │ body clamp-4 ││              ││
    │ Read more    ││              ││
    │ [logo] source││              ││
    └──────────────┘└──────────────┘└─
```

**Relevance flaw:** all 20 reviews are agency-wide Tripadvisor reviews, none about this cruise. v2 should filter product-level reviews first and label the fallback honestly ("Reviews for GetGo Travel"). Ship `AggregateRating` JSON-LD only if the reviews actually attach to the product.

### 5.9 You might also like

Outside the white card. Header row `h2` + `View all →` (12px semibold mint).
Grid `1 / sm:2 / lg:4`, gap 14. Card: `rounded-[14px] border bg-white overflow-hidden`, image `aspect-[16/10]`, body `px-4 pb-4 pt-3.5 gap-2` → category chip (`10.5px`, mint-soft) · title `13.5px/1.4 line-clamp-2` · footer `mt-auto border-t pt-2.5` with `From / 339 USD` and `View →`.
Hover: `-translate-y-0.5` + mint-tinted shadow, `duration-200`.

⚠️ Every related item is tagged "Day tour" including 8-day packages — category mapping bug. Do not inherit.

### 5.10 Trust bar

`mt-7 rounded-[14px] border bg-white px-5 py-4 flex flex-wrap items-center gap-3.5 lg:gap-7`, three `12px --ink-soft` items with 16px icons: company legal name · international travel licence number · payment methods. Quiet, factual — exactly the "proof over claims" register we want; keep it, restyle to our tokens.

### 5.11 Booking rail

`aside lg:sticky lg:top-[126px]`, card `rounded-2xl border bg-white shadow-[0_0_40px_rgba(0,0,0,.06)] overflow-hidden`, width 356. Sections separated by 1px full-bleed dividers.

1. **OPTION** — eyebrow `11px 600 uppercase tracking-[.08em] --ink-faint`; radio rows `rounded-[8px] border px-3.5 py-3 h-47`; selected `border-[#1a6670] bg-[#f0f8f7]` + accent-colored native radio; label `13px 600 truncate`.
2. **GUESTS** — eyebrow + `1 guest` pill (`rounded-full bg-[#f0f0f0] px-2.5 py-1 12px 600`). Row per guest type: label / price `13px bold` / stepper `h-30 rounded-[6px] border` with `− n +`.
3. **ADDITIONAL SERVICES** — bordered rows `rounded-[6px] px-3 py-2.5`: name, `$25/person`, stepper.
4. **TOTALS** (`hidden lg:flex`) — band `bg-[#F0F4F2] px-5 py-4`: Subtotal row 13px, hairline, `Total` 14px bold + amount `22px 800`.
5. **CTA block** — amber note `border-l-[3px] border-[#e0a82e] bg-[#fdf8ec] px-3 py-2.5 text-[12px]` "Pick your departure date at checkout"; then `Book now →` `h-12 flex-1 rounded-[8px] bg-[--mint] hover:bg-[--mint-deep] text-white 14px bold` + `size-12` outlined wishlist button.
6. **CANCELLATION POLICY** — lock icon + eyebrow in mint; bulleted `12px/1.5` policy list, ~626px tall.

```
╔══════════ 356 ══════════╗
║ OPTION                  ║  11px caps eyebrow
║ ┌─────────────────────┐ ║
║ │(o) Ambassador Balc..│ ║  selected: mint border + tint bg
║ ├─────────────────────┤ ║
║ │( ) Executive Balc...│ ║  47px rows, r8
║ ├─────────────────────┤ ║
║ │( ) Captain's View...│ ║
║ ├─────────────────────┤ ║
║ │( ) Ambassador Suite │ ║
║ └─────────────────────┘ ║
╟─────────────────────────╢
║ GUESTS        (1 guest) ║
║ Ambassador.. 180USD -1+ ║
╟─────────────────────────╢
║ ADDITIONAL SERVICES     ║
║ ┌─────────────────────┐ ║
║ │ Roundtrip Hanoi-HL  │ ║
║ │ $25/person    - 0 + │ ║
║ └─────────────────────┘ ║
╟──── #F0F4F2 band ───────╢
║ Subtotal        180 USD ║
║ ─────────────────────── ║
║ Total          180 USD  ║  22px/800
╟─────────────────────────╢
║ ▎Pick your departure    ║  amber left-rule note
║ ▎date at checkout       ║
║ [   Book now →   ] [ ♡ ]║  h48, r8 mint / 48x48
╟─────────────────────────╢
║ CANCELLATION POLICY     ║
║ • Flights & cruises...  ║  12px/1.5 bullets
║ • Group tours...        ║
║ • Private tours...      ║
╚═════════════════════════╝
```

**Two real problems to fix in v2:**

- Rail height 1431px > viewport 900 → `position: sticky` never actually sticks; the CTA scrolls away. Cap the sticky card at `max-h-[calc(100vh-140px)]` with the policy collapsed behind a disclosure, or split the policy out of the sticky element.
- No date picker in the rail ("pick your departure date at checkout") — the single highest-intent field is deferred. Put the date in the rail.

### 5.12 Mobile sticky CTA

`fixed bottom-0 inset-x-0 z-50 flex items-center gap-2 bg-white px-4 py-3 lg:hidden`, h≈72, top shadow `0 0 40px rgba(0,0,0,.06)`. Left: `Total` 12px `#828282` over `180 USD` 18px bold. Right: `Book now →` `h-11 rounded-xl` mint + `size-11` wishlist. Touch targets 44px — compliant.

---

## 6. Behavior inventory

| Interaction | Behavior |
|---|---|
| Gallery tile click | Opens lightbox at index; body scroll lock |
| Lightbox | prev/next arrows, `n / total` counter, Esc + arrow keys, click × to close |
| Tab click | Smooth scroll to `#id` with `scroll-mt-[130px]` |
| Tab scroll-spy | Active tab follows the section in view (2px mint underline slides) |
| Accordion item | Independent open/close, chevron rotate; **item 01 open by default**, 02–05 closed |
| "Collapse all" | Toggles every item; label flips Collapse ^ / Expand v |
| Itinerary thumbs | Own lightbox scoped to that item's images |
| Review carousel | Embla drag/swipe, arrow buttons, disabled at ends, no autoplay, no dots |
| "Read more" | Expands `line-clamp-4` in place |
| Option radio | Changes price + subtotal + total + mobile bar amount instantly |
| Guest stepper | ± with min clamp; guest pill text updates ("1 guest") |
| Add-on stepper | Adds `qty × $25` to subtotal |
| Book now | Link to checkout carrying option/guests/add-ons |
| Wishlist | Toggle, outlined button |
| Rail sticky | `top:126px` on `lg` (70 header + 50 tabs + 6) |
| Mobile bar | Always visible, mirrors live total |

**Animation vocabulary — deliberately minimal:**

```
image hover        transform scale 1.02-1.04   300ms
card hover         translateY(-2px) + tinted shadow  200ms
tab / link hover   color only                  ~150ms
accordion          height auto + chevron rotate
lightbox overlay   fade
```

No scroll reveals, no parallax, no stagger. Zero motion on the source is a **missed opportunity, not a rule** — GetGo's DESIGN.md wants gentle FadeIn/Stagger on section entry with `prefers-reduced-motion` fallbacks. Add reveals; keep hovers this restrained.

---

## 7. Keep / fix / drop for GetGo cruise v2

**Keep**

- One white content card on tinted page bg — clean, no card-in-card noise.
- 1fr + 356 rail with sticky tab bar and `scroll-mt` anchoring.
- Gallery `2fr 1fr 1fr` mosaic with `+N` overlay tile.
- Numbered accordion with mint index badge + dashed separators.
- Meta strip / HIGHLIGHT box pattern (duration-departure-pickup, then the editorial hook).
- Included vs Excluded as twin bordered cards, one mint header one muted.
- Trust bar with licence number + payment methods.
- Live-updating totals mirrored into the mobile bar.
- Mint-tinted hover shadow on cards.

**Fix**

1. Add a real `<h1>` + price/rating/duration header under the gallery (`product-detail-header.tsx`).
2. Split cabins out of the itinerary accordion into a proper cabin section.
3. Promote Launched / Scale / Capacity into a key-facts strip instead of loose paragraphs.
4. Cap rail height so it actually sticks; move cancellation policy into a disclosure or below the fold.
5. Put departure date in the rail, not "at checkout".
6. Mobile: compact price summary under hero + bottom-sheet configurator; do not bury the card at 78% scroll depth.
7. Product-level reviews first; label agency reviews honestly.
8. Fix related-product category labels.
9. Unify the color ramp — kill the slate leak and the ~11 hard-coded hexes.
10. Add BreadcrumbList + Product/TouristTrip JSON-LD.

**Drop**

- Inter as the only typeface → Lora + Plus Jakarta Sans.
- Repeated meta strips on cabin entries.
- `truncate` on option labels (names get cut mid-word).
- Uniform 4-card related grid with zero visual variation (AI-slop tell) — vary the first card or use a 2+2 rhythm.

---

## 8. Proposed v2 section order

```
1  Gallery mosaic          (keep, 5-tile)
2  Breadcrumbs
3  H1 + rating + duration + from-price          ← NEW
4  Key facts strip (launched / cabins / capacity / bay)  ← NEW
5  Sticky section tabs      Overview · Cabins · Day by day · Included · Reviews · FAQ
6  Places visited chips
7  Overview / Description
8  Cabins section           (cards, not accordion)      ← SPLIT
9  Day by day timeline      (accordion, numbered days)
10 What's included / excluded
11 Reviews (product-first)
12 FAQ                                            ← NEW, AEO value
13 Related cruises
14 Trust bar
```

Rail (sticky, `lg`): date → option → guests → add-ons → totals → CTA → short policy link.
Mobile: hero → title/price summary → tabs → content → bottom bar → sheet configurator.

---


New pieces needed: key-facts strip, trust bar, product review carousel + rating strip, "Collapse all" accordion group wrapper, FAQ section.

---

## 10. Measurement cheat-sheet

```
site header             70   (sticky)
tab bar                 50   (sticky, top 65)
rail sticky offset     126
scroll-mt targets      130
container max-w       1240   px 12 / 20 / 24
grid                  1fr + 356, gap 24
content card             p 24 mobile / 28 lg, r 18
gallery                  h 390, gap 8, r 14
mobile bottom bar       ~72
mobile hero          aspect 2/1
breakpoints           sm 640 · md 768 · lg 1024
document height     10884 (mobile) — too long, see §7
```
