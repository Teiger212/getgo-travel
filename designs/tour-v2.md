# Teardown: meetup.travel — Tour Detail Page (`/tour-packages/essential-vietnam-12d`)

> Reference doc for designing GetGo Travel's new **cruise detail page (v2)**.
> Source captured live 2026-08-21 (DOM + computed CSS + CSS custom properties, desktop 1280px & mobile 375px).
> Internal class namespace on their side: `.tour-detail-v8` — page is on its 8th iteration, so treat these patterns as battle-tested.

---

## 0. TL;DR — what to steal, what to skip

| Steal | Why |
|---|---|
| 2-column shell: content card (max 860px) + sticky booking rail (356px) | Price stays on screen through 5000px of scroll |
| Sticky in-page section nav under header (`top: 65px`) | 9 sections = long page; nav makes it navigable |
| Everything in **one white card** on tinted page bg | Reads as a document, not a stack of marketing blocks |
| "At a glance" label/value spec table | Scannable facts before prose |
| Day-by-day accordion with **time-gutter grid** + photo strip per day | Best-in-class itinerary UI |
| "Right for you? / Say so early if you" honest-drawbacks section | Trust engine, matches GetGo design principle #1 |
| Price *estimator* (not booking): tier radio + pax stepper + rough total + disclaimer | Fits agency model — no fake checkout |
| Mobile fixed bottom bar (price + CTA) | Standard, converts |
| Related packages 4-up at page bottom | Cheap internal-link SEO |
| Cancellation policy as second sidebar card | Kills a common objection inline |
| Skip | Why |
| Inter + all-neutral shadcn defaults | GetGo has Plus Jakarta Sans + Lora — use them |
| Mint `#3bbcb7` palette | GetGo is Emerald Bay `#0F766E` + Golden Hour `#D97706` |
| 20 raw Tripadvisor reviews inline (their reviews section = 583px of walls of text) | Curate 3–5, cap length |
| Fixed right-edge social rail (WhatsApp/IG floating) | Clutters photography; GetGo principle #4 |
| Dense 12–13.5px type | Their type is CRM-dense; GetGo is editorial — go 15–16px body |

---

## 1. Page skeleton (desktop ≥1024px)

```
┌─────────────────────────────────────────────────────────────────────────┐
│ HEADER  sticky top:0  z-40  h=70px                                      │
├─────────────────────────────────────────────────────────────────────────┤
│ container  max-w 1240px · px-24px                                       │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │ HERO GALLERY MOSAIC   h=390px  gap-8px  radius-14                 │  │
│  │  grid-cols: 2fr 1fr 1fr   grid-rows: 1fr 1fr                      │  │
│  │  ┌───────────────┬─────────┬─────────┐                            │  │
│  │  │               │  img2   │  img3   │                            │  │
│  │  │   img1  588px │ 294×191 │ 294×191 │                            │  │
│  │  │   (row-span2) ├─────────┼─────────┤                            │  │
│  │  │   588×390     │  img4   │  img5   │  ← "1 / 5" counter pill    │  │
│  │  └───────────────┴─────────┴─────────┘     bottom-left of img1    │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│  BREADCRUMB  Homepage › Tour Packages › Essential Vietnam - 12 Days      │
├─────────────────────────────────────────────────────────────────────────┤
│ SECTION NAV  sticky top:65px  z-90  h=50px  border-y                    │
│ bg rgba(244,249,248,.96) + backdrop-blur(10px)   overflow-x-auto        │
│ [At a glance][Route][About][Day by day][Included][Reviews][Fit][FAQ]    │
├─────────────────────────────────────────────────────────────────────────┤
│ grid-cols: minmax(0,860px)  356px   gap 24px   items-start              │
│ ┌──────────────────────────────────┐  ┌───────────────────────────────┐ │
│ │ CONTENT CARD                     │  │ ASIDE sticky top:126px        │ │
│ │ white · radius 18 · border rule  │  │ flex-col gap-14               │ │
│ │ pad 26/28 · shadow sm            │  │ ┌───────────────────────────┐ │ │
│ │                                  │  │ │ PRICE + PLANNER BOX       │ │ │
│ │  1 Title block                   │  │ │ radius 16 · shadow-md     │ │ │
│ │  2 Editorial intro (mint note)   │  │ │  · from-price header      │ │ │
│ │  3 At a glance (spec table)      │  │ │  · 3 tier radio rows      │ │ │
│ │  4 Route (chip chain + prose)    │  │ │  · Budget planner         │ │ │
│ │  5 About this trip               │  │ │  · Rough total (navy)     │ │ │
│ │  6 Day by day accordion   ★      │  │ │  · Yellow notice list     │ │ │
│ │  7 Included / Excluded           │  │ │  · CTA + heart            │ │ │
│ │  8 Reviews                       │  │ │  · Trust strip            │ │ │
│ │  9 Right for you?          ★     │  │ └───────────────────────────┘ │ │
│ │ 10 FAQ accordion                 │  │ ┌───────────────────────────┐ │ │
│ │                                  │  │ │ CANCELLATION POLICY BOX   │ │ │
│ └──────────────────────────────────┘  │ └───────────────────────────┘ │ │
├─────────────────────────────────────────────────────────────────────────┤
│ RELATED PACKAGES  full width 1192px · grid-cols-4 · gap 14              │
├─────────────────────────────────────────────────────────────────────────┤
│ TRUST BAR  1 row · 3 items · white card · radius 12 · 12px text         │
└─────────────────────────────────────────────────────────────────────────┘
```

Measured numbers (1280px viewport): container `1240px`, inner `1192px`, left column `812px` rendered (cap 860), content text width `754px`, aside `356px`, aside inner `316px`. Total page height ≈ **5321px** desktop / **12380px** mobile.

Sticky offset chain — this is the key math:

```
header 70px (sticky top:0)
  └─ section nav sticky top:65px   (5px overlap, hides seam)
       └─ aside sticky top:126px   (70 + 50 + 6 breathing)
            └─ every section: scroll-mt-[130px]
```

---

## 2. Section-by-section spec

### 2.1 Hero gallery mosaic
- 5 images, no carousel on desktop. `grid-cols-[2fr_1fr_1fr] grid-rows-[1fr_1fr] gap-2 h-[390px]`, first cell `row-span-2`.
- Each cell: `relative overflow-hidden rounded-[14px] bg-[var(--rule-soft)]` (skeleton bg = placeholder while loading).
- Counter pill `1 / 5` overlaid bottom-left. Click any tile → **lightbox** (their DOM keeps a Swiper instance for it; bullets styled `.tour-gallery-bullet` 6×6px, `rgba(255,255,255,.6)`, `transition .2s`).
- Mobile: same grid collapses to `grid-cols-2 grid-rows-[180px_110px]` — 1 big cell top-left spanning 2 rows, tiles beside/below, total h=306px.
- **Note:** no text overlay on hero photos. Title lives *below*, inside the card. Good — matches GetGo "let the destination sell itself".

### 2.2 Title block (`.sec` #1, h=101px)
```
H1  Essential Vietnam - 12 Days              ← 30px/1.22 (--t-h1), 800
──────────────────────────────────────────
.ttl-trust  (flex-wrap, gap 6px 16px, mt 14, 13.5px, ink-soft)
   ★ 4.9 on Tripadvisor   ✓ Licensed international tour operator
   → What makes Meetup different  (mint-deep, 600, underline on hover)
.ttl-tags   (flex-wrap gap 8, mt 14)
   [◷ 12D11N] [◉ 7 Spots]   ← .chip: mint-soft bg, mint-dark text, r-20, 5/12, 12px/600
   [Multi-day routes] [Group] ← .chip.plain: rule-soft bg, ink-soft, 500
```
Pattern worth copying: **rating + license + differentiator link on one line, directly under H1**. Trust in the first 100px.

### 2.3 Editorial intro note (`.jnote`)
- Full-width tinted callout: `bg mint-tint #f3fbfa`, `border 1px #CDE9E7`, `radius 13`, `pad 17/19`, leading icon 19px `mint-deep`, `flex gap-13 items-start`.
- Content: 1 bold lead line + 3 paragraphs of *real editorial prose* (13.5px/1.65 ink-soft). Their copy: "This journey is real. Yours will be your own version of it." — sets expectation that itinerary is customisable, not a fixed SKU.
- For a **cruise page** the equivalent is: what the vessel/route actually feels like, in prose, before any spec table.

### 2.4 At a glance — spec table
```
H2  At a glance · this journey as it runs        ← 20px/700 + 12px faint sub-label inline
┌──────────────────────────────┬──────────────────────────────┐  card: white, r-14,
│ Duration      12 days, 11 …  │ Destinations  7 stops, 7 …   │  border rule, shadow xs,
│               ↳ Departs any  │               ↳ Hanoi, Sa Pa │  overflow-hidden
│                 day, year …  │                 Ha Long Bay… │
├──────────────────────────────┼──────────────────────────────┤  row: grid-cols-[112px_1fr]
│ Tour pace     Medium         │ Physical rat. Easy           │  gap-3 px-17 py-13
├──────────────────────────────┼──────────────────────────────┤  items-start
│ Getting around Private van,  │ Best season   February–April │  border-t rule-soft
│                domestic … ↳  │                              │  + lg:border-l between cols
├──────────────────────────────┴──────────────────────────────┤
│ Indicative from   From USD 1,750 per person   (full-width)  │
└─────────────────────────────────────────────────────────────┘
```
- Label: 12px/500 `--ink-faint`. Value: 13.5px/600 `--ink`. Optional caveat as `<em>` block, 12px/400 `--ink-faint`, `mt-0.5`, `not-italic`.
- The `<em>` caveat line is the trick: *"Can be reworked overland if you would rather not fly"* — pre-answers objections inside the fact table.
- Mobile: `grid-cols-1`, every row gets `border-t`.

**Cruise equivalent rows:** Duration · Route/Bay · Vessel & cabins · Cabin type · Group size · Departure time & pier · Best season · Indicative from.

### 2.5 Route
```
H2  Route
┌──────────────────────────────────────────────────────────┐  bg mint-tint, r-14, p-16
│ Hanoi → Sapa → Ha Long Bay → Ninh Binh → Hoi An & Da …  │  flex-wrap gap-1.5
└──────────────────────────────────────────────────────────┘  stop: 13.5px/600
2 paragraphs of prose, 12px faint, mt-2.5                     arrow: 14px --ink-faint
```
Simple flex-wrap chain, no map. For a cruise: `Tuan Chau Pier → Bo Hon → Sung Sot → Ti Top → Luon Cave → Pier` — or upgrade to a small SVG route line, since a cruise route is genuinely spatial.

### 2.6 About this trip
Plain prose block. Prose styles applied via arbitrary-variant utilities: `[&_p]:text-[15px] [&_p]:leading-[1.7] [&_p]:text-[var(--ink-soft)] [&_p]:mb-3 [&_a]:text-[var(--mint-deep)] [&_a]:underline`. This is their **rich-text/Portable-Text renderer** contract — mirror it for Sanity `PortableText`.

### 2.7 Day by day — the star component
```
┌ section: border rule, r-14, px-22, py-1.5 ────────────────────────────┐
│ ┌ header row  flex justify-between py-3.5 ───────────────────────────┐ │
│ │ H2 The journey, day by day            [⤢ Expand all] 12px btn      │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│ ⓘ Written out the way it runs, so nothing is left to your imagination │ 12px, icon 16
│                                                                        │
│ ├─ DAY 1  Hanoi - A Gastronomic Discovery                        ⌄    │ ← button, full-w
│ │  ┌ open panel  pt-3.5 pb-5  flex-col gap-3 ─────────────────────┐  │   text-left
│ │  │  grid-cols-[max-content_1fr] gap-x-3.5 gap-y-2.5 items-base  │  │
│ │  │  Midday │ Arrival at Noi Bai International Airport. Your …   │  │  time: 13.5/600
│ │  │  14:00  │ Check-in and time to settle after the flight       │  │  tabular-nums
│ │  │  17:00  │ Private food walk — six to eight tastings …        │  │  body: 13.5/1.7
│ │  │  19:00  │ Egg coffee at a walk-up café …                     │  │  whitespace-pre-line
│ │  │  19:45  │ The walk ends at Hoan Kiem Lake …                  │  │
│ │  │         │ Vegetarian and vegan routes available…  (col-2)    │  │  ← footnote row
│ │  │  ┌────┬────┬────┬────┐  photo strip                          │  │
│ │  │  │4:3 │4:3 │4:3 │4:3 │  grid-cols-2 / sm:3 / lg:4, gap-2,    │  │
│ │  │  └────┴────┴────┴────┘  r-9, hover scale 1.02 (200ms)        │  │
│ │  └────────────────────────────────────────────────────────────┘  │
│ ├─ DAY 2  Hanoi - The Legendary Jeep Adventure                    ⌄   │  border-t rule-soft
│ ├─ DAY 3  Sapa - Best of Experience                        [BLD] ⌄   │  ← meal badge
│ …                                                                     │
└───────────────────────────────────────────────────────────────────────┘
```
Details that matter:
- Collapsed row = **43px**, open row = up to ~507px. Day 1 open by default; rest closed.
- Meal badge `BLD` (Breakfast/Lunch/Dinner) on the collapsed header — dense info without opening.
- Time gutter uses `grid-cols-[max-content_1fr]` + `tabular-nums` + `whitespace-nowrap` → times align perfectly regardless of "Midday" vs "14:00".
- `whitespace-pre-line` on the body cell so CMS line breaks survive.
- Animation: Radix accordion keyframes `accordion-down/up` via `--radix-accordion-content-height`.
- Photo thumbs are `<button>` → open the same lightbox as hero.

**Cruise equivalent:** Day 1 / Day 2 (2D1N) is too short for 12 rows — instead use the **hour-by-hour timeline** for each day (08:00 pickup → 12:15 board → 13:00 lunch → 15:30 Sung Sot → 18:00 sunset party → 06:30 Tai Chi …). Same component, higher density. This is the single most transferable piece on the page.

### 2.8 Included / Excluded
```
H2  What this journey includes
┌───────────────────────────┐ ┌───────────────────────────┐  grid-cols-2 gap-3
│ ✓ Included    (border-b)  │ │ ✕ Excluded    (border-b)  │  card: r-13, border rule,
│ • Accommodation for all…  │ │ • Tips for waiters/drivers│        px-19 pt-17 pb-19
│ • Breakfast for all days  │ │ • Personal expenses …     │  head: 16px/700 + icon
│ • Lunch & dinner as noted │ │ • Extra food & drinks     │  li: gap-2.5, 13.5px
│ • Tickets, flights, …     │ │ • International flights   │
└───────────────────────────┘ └───────────────────────────┘
┌ .jnote.sm  mint-tint, r-11, p-12/15, 12px ──────────────────────────┐
│ ⓘ This covers the journey as written above. Once your version is    │
│   set, your local expert confirms in writing…                       │
└─────────────────────────────────────────────────────────────────────┘
```
The follow-up note converts an ambiguous list into a promise. Copy the pattern.

### 2.9 Reviews
```
H2  What our guests say
┌ mint-tint bar  r-14, px-4, py-3.5, flex, gap-14 ─────────────────────┐
│  4.9   Excellent on Tripadvisor              Read all reviews →      │  26px/800 mint-deep
│        Verified reviews from Meetup Travel guests    (ml-auto,12px)  │  12px ink-soft
└──────────────────────────────────────────────────────────────────────┘
┌ carousel (Swiper, h≈451px) ─────────────────────────────────────────┐
│  ┌─ card ──────────────┐ ┌─ card ──────────────┐                    │
│  │ [guest photo 16:9]  │ │ [guest photo]       │                    │
│  │ ◎avatar  name       │ │ ◎avatar  name       │                    │
│  │ Jul 2026   [TA logo]│ │ Aug 2026            │                    │
│  │ ### Review title    │ │ ### Review title    │                    │
│  │ body text…          │ │ body text…          │                    │
│  │ Posted on Tripadvisor│ │                    │                    │
│  └─────────────────────┘ └─────────────────────┘                    │
└──────────────────────────────────────────────────────────────────────┘
```
Elements per card: **guest-submitted photo + TA avatar + TA source badge + month/year + title + body**. Photo + platform badge = the proof. Their weakness: uncapped body text (one review runs ~450 words). **Clamp to 4–5 lines with "Read more".**

### 2.10 Right for you? — the trust differentiator
```
H2  Is this journey a good starting point for you?
┌ card r-14 border rule, overflow-hidden ──────────────────────────────┐
│ THE HONEST VERSION            ← 10.5px/700, uppercase, ls .13em, mint│
│ Both internal flights are included. Without them, the same route by  │  13.5px ink
│ road would lose you four or five days sitting in a car.              │
├────────────────────────────────┬─────────────────────────────────────┤ grid-cols-2
│ [✓] A good starting point if…  │ [!] Say so early if you…            │ icon chip 22px:
│ • Twelve days is long enough…  │ • There is a lot of travelling…     │  mint-soft/mint-deep
│ • same Hanoi hotel most of …   │ • Sapa costs two overnight buses…   │  #FBEAEA/--danger
│ • private guide + both flights │ • some days are big built attractions│ li 12px/1.6 pl-4
├────────────────────────────────┴─────────────────────────────────────┤
│ bg mint-tint · p 16/22 · flex justify-between                        │
│ **The next step asks for real detail.** Your dates, who is …         │  12px, max-w 66ch
│ Nothing is booked or charged at this stage.   [ Contact a local … ]  │  btn mint r-10
└──────────────────────────────────────────────────────────────────────┘
```
This is the highest-value section on the page and it maps 1:1 onto GetGo design principle #1 ("Trust through transparency — honest descriptions including limitations"). It names real drawbacks (*"two overnight bus rides for a single night up there"*) and still closes with a CTA. Build it for the cruise page: cabin size, engine noise, weather cancellations, group vs private boat.

### 2.11 FAQ
Plain accordion, r-14 card, rows separated by `border-t rule-soft`. Button `px-5 py-[15px]`, 13.5px/600, chevron 14px, `transition-colors`. Panel `px-5 pb-[17px]`, 13.5px/1.7 ink-soft. First item open by default. Only 2 questions here — thin, but the ones present are *specific and useful* (Fansipan access, Mua Cave difficulty), not generic "Is Vietnam safe?". Emit `FAQPage` JSON-LD from the same data.

### 2.12 Sidebar card A — price + budget planner
```
┌ .box  white · r-16 · border rule · shadow-md · w=356 ──────────────┐
│ .box-h   pad 16/19/13 · border-b rule-soft                         │
│   THIS JOURNEY, FROM        ← 10.5px/800 uppercase ls .14em faint  │
│   1,440 USD  USD / person   ← 28px/800 mint-deep, tabular-nums     │
│   This journey, 1 adult, 3-Star   ← 12px faint                     │
├────────────────────────────────────────────────────────────────────┤
│ .opts   pad 6/19/14 — radio rows, border-b between                 │
│   (●) 3-Star                                    ~1,440 USD         │  47px row
│   ( ) 4-Star                                    ~1,800 USD         │  radio 17px,
│   ( ) 5-Star                                    ~2,160 USD         │  .on → border 5px mint
├────────────────────────────────────────────────────────────────────┤
│ .planner  border-t · pad 16/19/18                                  │
│   Travel Budget Planner                        ← 13.5px h3         │
│   Your option   [ 3-Star ▾ ]                   ← select, r-9, 40px │
│   Number of Adult        Number of Child        ← .pax grid 1fr 1fr│
│   [ − ][  01  ][ + ]     [ − ][  00  ][ + ]     ← .step grid 30/1fr/30
│   ┌──────────────────────────────────────────┐                     │
│   │ Rough total, guide only      1,440 USD   │ ← .total navy #257496
│   └──────────────────────────────────────────┘   r-11, white, 19px/800
│   ┌ .notice  bg yellow-soft #FFF9E3 · r-10 ──┐                     │
│   │ ⚠ Important notice        ← yellow-deep  │                     │
│   │ • **This is the price for the journey as written**, not a quote│
│   │ • **A local expert customises the detail with you.**           │
│   │ • Rates move with the season …                                 │
│   │ • Child pricing depends on age and height …                    │
│   └────────────────────────────────────────────┘                   │
├────────────────────────────────────────────────────────────────────┤
│ .cta-row  border-t · pad 16/19 · gap 9                             │
│   [   Contact a local expert   ] [♡]  ← cta: mint, r-11, 14px pad, │
├────────────────────────────────────────────────────────────────────┤     13.5px/700, flex-1
│ .trust  border-t · pad 14/19/17 · grid gap-9                       │     heart: 46px, r-11
│   ✓ Nothing is booked or charged on this page                      │  12px ink-soft
│   ✓ Licence No. 01-3163/2026/CDLQGVN-GP LHQT                       │  icon 14px mint
└────────────────────────────────────────────────────────────────────┘
```
Behavior: selecting a tier updates header price, select, and total. Steppers disable at min (`opacity .3`, `cursor not-allowed`). All money uses `font-variant-numeric: tabular-nums` — digits don't jitter on change.

**Positioning note:** this is an *estimator*, not a booking widget. Zero pressure, no countdown, no "3 people viewing". Exactly GetGo's low-pressure CTA policy.

### 2.13 Sidebar card B — cancellation policy
```
┌ .box white r-16 ───────────────────────────────┐
│ ⚠ Cancellation policy      ← 13.5px, icon orange
│ Flight tickets & hotels / cruises   ← .pol-t 12px/700
│  • Non-refundable                   ← 12px ink-soft, pl-14
│  • Tickets held / rescheduled 365d    ::before dot 4px ink-faint
│  • Date changes subject to airline …
│ Group tours
│  • **Free cancellation** up to 2 days before
│  • **50% fee** before 6:00 PM day prior
│  • **100% fee** after 6:00 PM day prior
│ Private tours
│  • **Free cancellation** up to 7 days
│  • **50% fee** within 4–7 days
│  • **100% fee** within 3 days
└────────────────────────────────────────────────┘
```

### 2.14 Related packages + trust bar
```
You might like these packages                              View all →
┌──────────┐┌──────────┐┌──────────┐┌──────────┐   grid-cols-4 gap-14
│ [image]  ││          ││          ││          │   card w=287.5
│ 4D3N · 8 Spots                                 │   badge row over/under image
│ Sapa at Topas Ecolodge                         │
│ From $400                            View →    │
└──────────┘└──────────┘└──────────┘└──────────┘
┌ trust bar  white, r-12, border rule, p 18/22, flex gap-3 ───────────┐
│ ✓ Licensed operator   ✓ Verified reviews   ✓ Local team on the ground│ 12px
└─────────────────────────────────────────────────────────────────────┘
```

---

## 3. Design system extracted

### 3.1 Color tokens (theirs → GetGo mapping)

| Their token | Value | Role | GetGo replacement |
|---|---|---|---|
| `--mint` | `#3bbcb7` | primary, CTA, chips, icons | `--primary` Emerald Bay `oklch(0.465 0.1 175)` |
| `--mint-deep` | `#2a9b96` | CTA hover, price, links | darker emerald |
| `--mint-dark` | `#257496` | chip text | `#134E4A` Midnight Karst |
| `--mint-soft` | `#e2f3f5` | chip bg | Jade Mist `#99F6E4` (lighten) |
| `--mint-tint` | `#f3fbfa` | callout/section bg | emerald 50 |
| `--yellow-soft` | `#fff9e3` | notice bg | Warm Sand `#FEF3C7` |
| `--yellow-deep` | `#b8860b` | notice heading | Golden Hour `#D97706` |
| `--orange` | `#f6863a` | policy icon | `#D97706` |
| `--navy` | `#257496` | rough-total block | `#134E4A` |
| `--bg` | `#f4f9f8` | page bg behind card | Parchment `#f5f0e8` or emerald-50 |
| `--card` | `#fff` | card bg | `#fff` |
| `--ink` | `#13302c` | headings/values | `#134E4A`-derived near-black |
| `--ink-soft` | `#51635f` | body | slate-600 warm |
| `--ink-faint` | `#8a9a96` | labels, captions | slate-400 warm |
| `--rule` | `#e7edeb` | borders | neutral-200 warm |
| `--rule-soft` | `#f1f5f4` | internal dividers, skeletons | neutral-100 warm |
| `--danger` | `#d9534f` | excluded / drawbacks | rose-600 |

Shadows: `--shadow: 0 1px 2px #13302c0d` (content card) · `--shadow-md: 0 4px 16px #13302c12` (sidebar boxes only).

**Two-tier surface rule:** page tint → white cards → *inner* borders (`--rule-soft`) instead of nested cards. No cards-in-cards. Matches GetGo principle #4.

### 3.2 Type scale (theirs, dense CRM-ish)

| Token | Size / LH | Use |
|---|---|---|
| `--t-h1` | 30px / 1.22 | page title |
| `--t-h2` | 20px / 1.3 (`tracking -0.01em`) | section titles |
| `--t-h3` | 16px / 1.4 | card heads (Included/Excluded) |
| `--t-body` | 15px / 1.7 | rich-text prose only |
| `--t-sm` | 13.5px / 1.6 | **the workhorse** — spec values, itinerary, FAQ, CTA |
| `--t-xs` | 12px / 1.5 | labels, notices, policy, chips |
| `--t-micro` | 10.5px / uppercase / ls .13–.14em / 800 | eyebrow labels |

Font: Inter. Weights used: 400/500/600/700/800.
**GetGo adaptation:** keep the *ratio* structure, shift up one notch (h1 34–40px Lora, h2 22–24px Lora, body 15–16px Plus Jakarta Sans, sm 14px, xs 12.5px) — editorial, not CRM.

### 3.3 Radii / spacing rhythm
- Radii: `18` outer content card · `16` sidebar box · `14` hero tiles + inner cards + section wrapper · `13` jnote / included card · `11` total block + CTA + heart · `10` notice + small buttons · `9` thumbs + form fields · `20px` pill chips · `50%` radios.
- Section gap: `.sec { margin-bottom: 30px }`, last-child 0.
- Card padding: content card `26px 28px`; sidebar sub-blocks `16px 19px`; inner cards `17–19px`.
- Gaps: `24px` between columns · `14px` between sidebar boxes · `8px` hero tiles · `12–14px` grids.

### 3.4 Component inventory (for the cruise build)
```
GalleryMosaic          5-up grid + counter + lightbox
TitleBlock             h1 + trust line + chip row
Chip / Chip.plain      pill, icon slot
JourneyNote (.jnote)   tinted callout, sm variant
SpecTable              label/value rows, 2-col on lg, <em> caveats
RouteChain             wrap flex of stops + arrows
RichText               prose contract for Portable Text
ItineraryAccordion     header + expand-all + day rows
  DayRow               label + title + meal badge + chevron
  Timeline             grid-cols-[max-content_1fr], tabular-nums
  PhotoStrip           4:3 thumbs, 2/3/4 cols
IncExcGrid             two bordered lists
ReviewsBlock           score bar + carousel of ReviewCard
FitCard                honest version + good/careful columns + CTA footer
FaqAccordion           + JSON-LD
PriceBox               header + tier options + planner + notice + CTA + trust
PolicyBox              grouped bullet lists
RelatedGrid            4 cards
MobileBar (.mbar)      fixed bottom price + CTA
SectionNav             sticky, scrollspy
```

---

## 4. Behavior & interaction

| Behavior | Detail |
|---|---|
| Section nav | `sticky top-65 z-90`, `overflow-x-auto` with scrollbar hidden (`[scrollbar-width:none] [&::-webkit-scrollbar]:hidden`). Anchor links `#s-glance … #s-faq`. Active item highlights (scrollspy). Hidden `<lg`. |
| Scroll anchoring | Every section `scroll-mt-[130px]` so headings clear both sticky bars. |
| Sidebar | `position: sticky; top: 126px` on the `<aside>` itself (flex column) — it scrolls with content until the taller card bottoms out. Aside height 1438px < content 4290px, so it stays pinned most of the page. |
| Gallery | Hover `scale(1.02)` 200ms on thumbs; click → lightbox with Swiper, bullets + counter. |
| Itinerary | Radix accordion; day 1 default open; "Expand all" toggles all; `accordion-down/up` keyframes on `--radix-accordion-content-height`. |
| FAQ | Same accordion, `transition-colors` on the trigger. |
| Price box | Tier click → radio fill (`border-width 1.5 → 5px`, mint) + updates 3 numbers at once. Steppers: hover `bg mint-tint`, disabled `opacity .3`. |
| Wishlist | Heart button, hover `--danger`. |
| Mobile bar | `@media (max-width:980px)`: fixed bottom, `z-120`, white, `border-top`, `box-shadow 0 -2px 14px rgba(19,48,44,.09)`, `padding-bottom: calc(10px + env(safe-area-inset-bottom))`. Page gets `pb-[88px]` to compensate. |
| Floating social rail | `fixed right-3 top-1/2 -translate-y-1/2 z-50`, WhatsApp/IG/live. Right-8 on lg. (Skip for GetGo.) |
| Loading | Image cells pre-painted `--rule-soft`; `@keyframes shimmer` skeleton available; nprogress top bar in mint on route change. |
| Motion budget | Deliberately tiny: 200ms transforms, 200ms color, accordion height, one 30s marquee elsewhere. **No scroll-reveal animation on this page at all.** |

---

## 5. Responsive

| Breakpoint | Layout |
|---|---|
| `≥1024px` (lg) | Two columns `minmax(0,860px) / 356px`, section nav visible, hero 3-col mosaic h=390, glance 2-col, inc/exc 2-col, fit 2-col, related 4-col |
| `768–1023px` (sm/md) | Single column; sidebar drops below content; hero 2-col; related 2-col; itinerary photo strip 3-col |
| `≤980px` | `.mbar` fixed bottom bar appears; body `pb-88` |
| `<768px` | Hero `grid-cols-2 grid-rows-[180px_110px]` (h=306); all spec/inc-exc/fit/related grids 1-col; photo strip 2-col; breadcrumb wraps to 2 lines; page height ~12380px |

Container padding constant `px-6` (24px) at all sizes. No horizontal scroll anywhere except the section nav strip.

**Mobile stack order (as-built):** gallery → breadcrumb → [content card: title → intro → glance → route → about → itinerary → inc/exc → reviews → fit → FAQ] → price box → policy box → related → trust → fixed bar.

⚠️ **Improvement for GetGo:** their price box sits ~8700px down on mobile — only the fixed bar carries it. Better: put a compact price + CTA strip directly under the title block on mobile, and keep the full estimator low.

---

## 6. Mobile mockups

```
┌───────────────────────┐   ┌───────────────────────┐   ┌───────────────────────┐
│ ☰  LOGO      ⌕ ⓒ ♡   │   │  DAY BY DAY           │   │ THIS JOURNEY, FROM    │
├───────────────────────┤   │ ┌───────────────────┐ │   │ 1,440 USD  /person    │
│ ┌─────────┬─────────┐ │   │ │The journey, day…  │ │   │ 1 adult, 3-Star       │
│ │         │  img2   │ │   │ │        Expand all │ │   ├───────────────────────┤
│ │  img1   │ 180px   │ │   │ │ⓘ Written the way… │ │   │ (●) 3-Star  ~1,440    │
│ │  (span2)├─────────┤ │   │ ├───────────────────┤ │   │ ( ) 4-Star  ~1,800    │
│ │         │  img3   │ │   │ │DAY 1 Hanoi — A  ⌃ │ │   │ ( ) 5-Star  ~2,160    │
│ │         │ 110px   │ │   │ │ Midday│Arrival at │ │   ├───────────────────────┤
│ └────⦿1/5─┴─────────┘ │   │ │ 14:00 │Check-in   │ │   │ Travel Budget Planner │
│ Home › Tours › Essen… │   │ │ 17:00 │Food walk… │ │   │ Your option [3-Star ▾]│
├───────────────────────┤   │ │ 19:00 │Egg coffee │ │   │ Adult      Child      │
│ Essential Vietnam     │   │ │ ┌────┬────┐       │ │   │ [−]01[+]  [−]00[+]    │
│ - 12 Days             │   │ │ │4:3 │4:3 │       │ │   │ ┌───────────────────┐ │
│ ★4.9  ✓Licensed       │   │ │ ├────┼────┤       │ │   │ │Rough total 1,440  │ │
│ → What makes us diff  │   │ │ │4:3 │4:3 │       │ │   │ └───────────────────┘ │
│ [12D11N][7 Spots]     │   │ │ └────┴────┘       │ │   │ ┌ ⚠ Important ──────┐ │
│ [Multi-day][Group]    │   │ ├───────────────────┤ │   │ │• price as written │ │
├───────────────────────┤   │ │DAY 2 Hanoi …    ⌄ │ │   │ │• expert customises│ │
│ ┌ ⓘ mint callout ───┐ │   │ │DAY 3 Sapa  BLD  ⌄ │ │   │ └───────────────────┘ │
│ │This journey is    │ │   │ │DAY 4 Sapa  BLD  ⌄ │ │   │ [ Contact a local … ] │
│ │real. Yours will…  │ │   │ └───────────────────┘ │   │ ✓ Nothing booked here │
│ └───────────────────┘ │   └───────────────────────┘   └───────────────────────┘
│ AT A GLANCE           │   ┌───────────────────────┐   ┌───────────────────────┐
│ ┌───────────────────┐ │   │ RIGHT FOR YOU?        │   │  fixed bottom bar     │
│ │Duration │12d 11n  │ │   │ THE HONEST VERSION    │   │ 1,440 USD             │
│ ├─────────┼─────────┤ │   │ Both internal flights │   │ this journey · 3-Star │
│ │Dest.    │7 stops  │ │   │ ┌───────────────────┐ │   │        [Contact expert]│
│ ├─────────┼─────────┤ │   │ │[✓] Good if you…   │ │   └───────────────────────┘
│ │Pace     │Medium   │ │   │ │ • 12 days is long │ │        z-120, safe-area
│ ├─────────┼─────────┤ │   │ ├───────────────────┤ │
│ │Physical │Easy     │ │   │ │[!] Say so early…  │ │
│ ├─────────┼─────────┤ │   │ │ • lots of travel  │ │
│ │From     │USD 1,750│ │   │ └───────────────────┘ │
│ └───────────────────┘ │   │ mint footer + CTA     │
└───────────────────────┘   └───────────────────────┘
```

---

## 7. Content strategy notes (the real differentiator)

Their copy does four things GetGo should copy verbatim in *approach*:

1. **Specific numbers instead of adjectives** — "1,400 vertical metres", "1,969 limestone islands", "600 stone steps", "45km and 40 to 50 minutes", "six to eight tastings". Zero "breathtaking" / "unforgettable".
2. **Names the drawbacks** — "two of the eleven nights are spent on the move", "some days are spent at big built attractions like Ba Na Hills rather than quiet places", and then offers the alternative.
3. **Frames the page as a starting point, not a product** — "This journey is real. Yours will be your own version of it." / "This is the price for the journey as written, not a quote for your trip." Removes the fake-precision problem agencies have.
4. **Every CTA is low-pressure** — "Contact a local expert", "Nothing is booked or charged on this page". No urgency, no scarcity, no countdown.

Anti-AI-slop check on their page: no gradient text, no glassmorphism, no hero metrics grid, no dark mode, no bounce easing. The one AI-slop risk is the identical-card grids (related packages) — mitigated by real photography.

---

## 8. Cruise v2 adaptation — recommended section order

| # | Section | Notes vs tour page |
|---|---|---|
| 1 | Gallery mosaic (5 photos, lightbox) | Vessel exterior first, cabin, deck, food, bay |
| 2 | Title + trust line + chips | `2D1N` `Ha Long Bay` `Max 20 guests` `Private balcony` |
| 3 | Editorial intro callout | What this vessel is actually like |
| 4 | At a glance | + Vessel, Cabins, Group size, Departure pier & time |
| 5 | Route | Consider a small SVG bay map — cruise routes are spatial |
| 6 | The vessel *(new — no tour equivalent)* | Deck plan, cabin types w/ m², photos, amenities |
| 7 | Hour-by-hour itinerary accordion | Day 1 / Day 2, timeline grid, photo strip per day |
| 8 | Included / Excluded + note | |
| 9 | Reviews (curated 4–6, clamped) | |
| 10 | Right for you? | Cabin size, seasickness, weather cancellation, group vs private |
| 11 | FAQ + JSON-LD | Pickup radius, luggage, kayaking, cancellation weather |
| 12 | Sidebar: cabin-type selector + pax + rough total + CTA | Cabin tiers replace 3/4/5-star |
| 13 | Sidebar: cancellation policy | |
| 14 | Related cruises 4-up + trust bar | |

Structured data to emit: `Product`/`TouristTrip` + `AggregateRating` + `FAQPage` + `BreadcrumbList`.

---

## 9. Gaps in their page — do better

1. Reviews section is 583px of unclamped text → clamp + "read more".
2. No map anywhere, despite a 7-stop route and a bay cruise context.
3. Only 2 FAQs — thin for SEO/AEO; target 6–10 specific ones.
4. Mobile buries the price estimator ~8700px down.
5. Section nav hidden entirely on mobile — no wayfinding on the surface where 60% of traffic lives. Add a horizontally scrollable mobile version or a "jump to" sheet.
6. Type is CRM-dense (13.5px workhorse) — fine for their brand, too tight for GetGo's editorial direction.
7. Hero mosaic has no title overlay *and* no alt-driven caption — fine, but add proper alt text for accessibility.
8. Floating social rail overlaps content on narrow tablets.
