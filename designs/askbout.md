# "Contact a local expert" — Teardown & Design Spec

Source reference: `https://meetup.travel/tour-packages/phu-quoc-highlights-4-days`
Captured: 2026-09-13 · live DOM + computed styles + intercepted network · viewports 1440×900 and 375×812.
Written in English to match `contact.md` / `cruise-v2.md` / `tour-v2.md`.

> **How this was captured:** DOM inspection, computed styles, keyboard/pointer interaction, and a `window.fetch` interceptor that captured the submit payload and returned a synthetic `200` so **no real inquiry reached Meetup Travel's `/api/leads`**. Their client-side pixel/GA calls in the first capture pass did fire with the throwaway address `test@example.com`; the second pass blocked those too.

**One-line thesis:** the CTA is not "contact us" — it is the **exit hatch of a price calculator**. The sidebar teaches the traveler a number, explicitly tells them the number is *not* a quote, and then the button hands that half-configured number to a human. The modal is a **prefilled continuation of the widget the user was already playing with**, not a blank form.

---

## 1. Where the CTA lives

Two triggers, one dialog, no separate page.

| # | Trigger | Selector | Viewport | Placement |
|---|---------|----------|----------|-----------|
| 1 | "Contact a local expert" | `a.cta` inside `div.cta-row` | ≥ lg | bottom of the sticky booking card |
| 2 | "Contact expert" | `a.js-expert` inside `div.tour-detail-v8.mbar` | < lg | fixed bottom bar |

Both are `<a href="#">` with a JS handler — **not** buttons, **not** real links. See §8 (findings).

The desktop rail: `aside.sticky.top-[126px].flex.flex-col.gap-3.5` in a
`grid grid-cols-1 lg:grid-cols-[minmax(0,_860px)_356px]` inside `mx-auto max-w-[1240px] px-6 pt-[26px]`.
Rail width **356px**, content column max **860px**, gap 24px.

---

## 2. The sidebar card — what the CTA is the end of

Full order inside `div.tour-detail-v8.box`:

```
+-- .box-h ---------------------------------------------+
| THIS JOURNEY, FROM            <- .lb eyebrow, uppercase|
| 480 USD  USD / person         <- .from .n + .u         |
| This journey, 1 adult, 3-Star <- .basis, live restated |
+-- .opts (3 radio rows) --------------------------------+
| (o) 3-Star                              ~ 480 USD      |
| ( ) 4-Star                              ~ 600 USD      |
| ( ) 5-Star                              ~ 720 USD      |
+-- .planner -------------------------------------------+
| Travel Budget Planner                                  |
| Your option        [ 3-Star            v ]  <- select  |
| Number of Adult [- 01 +]  Number of Child [- 00 +]     |
| +-- .total (dark teal) ----------------------------+   |
| | Rough total, guide only                 480 USD |   |
| +--------------------------------------------------+   |
| +-- .notice (amber) -------------------------------+   |
| | (!) Important notice                            |   |
| |  - This is the price for the journey as written,|   |
| |    not a quote for your trip.                   |   |
| |  - A local expert customises the detail with you|   |
| |  - Rates move with the season / availability /  |   |
| |    lead time. Treat the number above as a guide.|   |
| |  - Child pricing depends on age and height.     |   |
| +--------------------------------------------------+   |
+-- .cta-row -------------------------------------------+
| [  Contact a local expert       ] [ (heart) ]          |
+-- .trust ---------------------------------------------+
| (lock) Nothing is booked or charged on this page       |
| (doc)  Licence No. 01-3163/2026/CDLQGVN-GP LHQT        |
+--------------------------------------------------------+
```

**Rhetorical sequence:** show a price → let the user move it → *immediately* say it is not a quote → put the human next to the disclaimer → de-risk the click ("nothing is booked or charged") → back it with a tour-operator licence number. The CTA sits exactly between the caveat and the reassurance. That is the whole design.

### Computed styles

| Element | Value |
|---------|-------|
| `a.cta` | `261 × 49.6`, `bg #3BBCB7`, `#fff`, **13.5px / 700**, `letter-spacing -0.0675px`, `radius 11px`, `box-shadow none` |
| `.heart` | `46 × 49.6`, white, `1px solid #E7EDEB`, `radius 11px`, `aria-label="Save to favorites"`, `aria-pressed="false"` |
| `.cta-row` | flex — CTA flexes, heart fixed; roughly an 85/15 split |
| transition | `background-color .15s cubic-bezier(.4,0,.2,1)` (Tailwind default) |

The CTA is **flat** — no shadow, no gradient, no glow. Brand teal `#3BBCB7` is lighter than the `#1A6670` used for focus rings and selected states, so the CTA reads as *action* and the darker teal as *state*.

---

## 3. Mobile bar (`.mbar`, < lg)

```
+------------------------------ 375 ----------------------+
| 720 USD                        [   Contact expert    ]  |  h = 66.6
| this journey · 5-Star                                   |
+---------------------------------------------------------+
```

| Property | Value |
|----------|-------|
| position | `fixed`, `bottom 0`, `z-index 120`, `width 100%` |
| height | `66.6px` |
| background | `oklch(1 0 0)` (white) |
| shadow | `0 -2px 14px 0 rgba(19,48,44,.09)` — upward only |
| price | `.n` = tier price **per person**, `.l` = `this journey · {tier}` |
| CTA | `146 × 45.6`, same `#3BBCB7`, `radius 10px` |

⚠ The bar shows the **per-person tier price** while the desktop card's `.total` shows the **party total**. Same journey, two different numbers depending on viewport (720 vs 1,440). Pick one.

The bar is always mounted; the sticky rail is *also* still rendered on mobile (it falls into the single-column flow), so the price appears twice.

---

## 4. Pricing logic (reverse-engineered)

```
tierPrice   = { "3-Star": 480, "4-Star": 600, "5-Star": 720 }   // USD / adult
childPrice  = tierPrice * 0.5
roughTotal  = adults * tierPrice + children * childPrice
```

Verified: `2 adults + 1 child @ 3-Star = 960 + 240 = 1,200 USD`; `2 adults @ 5-Star = 1,440 USD`.

Bindings — one state object, five views:

- the 3 `.opt` radio rows,
- the `<select>` "Your option",
- the `.total` value,
- the `.from .n` headline price,
- the `.basis` sentence (`"This journey, 2 adults, 5-Star"`).

Changing any one updates all of them. The headline `from` price is tier-per-person, not the total.

Currency is a global Zustand store persisted as `localStorage["meetup-currency"]`
(`{state:{selectedCurrency:{code:"USD", usdRate:1, …}}, version:1}`) driven by the header switcher, so the whole widget re-denominates.

---

## 5. The dialog

### Stack
Base UI (`@base-ui-components/react` — `data-base-ui-portal`, `data-slot="dialog-*"`) with shadcn-style Tailwind wrappers. Rendered into a portal appended to `<body>`.

### Shell

| Slot | Classes / computed |
|------|--------------------|
| `dialog-overlay` | `fixed inset-0 z-50 bg-black/10 backdrop-blur-xs duration-100`, `data-open:fade-in-0` / `data-closed:fade-out-0` |
| `dialog-content` | `fixed top-1/2 left-1/2 -translate-1/2 z-50 flex flex-col overflow-hidden rounded-2xl bg-white p-0` `shadow-[0_0_40px_0_rgba(0,0,0,.12)]` `max-h-[65dvh] w-full max-w-[calc(100%-2rem)] lg:max-h-[80dvh] lg:max-w-[520px]` |
| animation | `zoom-in-95 + fade-in`, `duration-100` — fast, no slide, no bounce |
| radius | `18px` |

Desktop measured `520 × 614`. Mobile measured `343 × 528` at `375 × 812` — **still a centered dialog, not a bottom sheet**.

### Anatomy

```
+---- header (shrink-0, bg-gradient-to-b from-#EBF8F8 to-white) ----+
| (chat icon 32)  Contact Expert                            [x]     |  16px/700
|                 A travel expert will reply within 24 hours        |  11px #828282
+---- form.flex-1.overflow-y-auto  (novalidate) ---------------------+
| [ (pin) Phu Quoc Highlights - 4 Days ]    bg #EBF8F8, 12px #194F4D |
|                                                                    |
| YOUR DETAILS --------------------------------------  <- 12px/700   |
|   Full name *              [ e.g. Nguyen Van A               ]     |
|   Email *   [ you@email.com ]   Phone * [US +1 v][ 912 345 678 ]   |
|                                                                    |
| TRIP DETAILS --------------------------------------                |
|   Package   [ 3-Star           v ]  Preferred departure [ (cal) ]  |
|   Adults    [ -   1   + ]           Children  [ -   0   + ]        |
|                                                                    |
| +-- dark bar ---------------------------------------------------+  |
| | ($) Total around                                    480 USD   |  |  h=40
| +----------------------------------------------------------------+  |
|                                                                    |
| How does this match your budget? (optional)                        |
| [ (star) Higher budget         ] [ ($) Lower budget            ]   |
| [ My budget is higher — give   ] [ My budget is lower — help   ]   |
| [ me the best experience       ] [ me optimize                 ]   |
|                                                                    |
| ANYTHING ELSE? ------------------------------------                |
|   Special requests (optional)                                      |
|   [ Dietary needs, child age, hotel preferences, pickup...     ]   |
|                                                                    |
| <input hidden honeypot>                                            |
| (lock) Your information is kept private and used only to respond   |
+---- footer (shrink-0, justify-end) --------------------------------+
|                                      [ Cancel ] [ Send request ]   |
+--------------------------------------------------------------------+
```

Section headers are `UPPERCASE 12px/700` + a `1px #E5E5E5` rule that flexes to fill — a cheap, non-card way to segment. **No nested cards.** Only two tinted surfaces exist: the mint tour chip and the dark total bar.

### Field inventory

| Field | Control | Required | Notes |
|-------|---------|----------|-------|
| Full name | `input[type=text]` | ✅ | placeholder `e.g. Nguyen Van A` |
| Email | `input[type=email]` | ✅ | |
| Phone | country popover + `input[type=tel]` | ✅ | ~200 countries, searchable (`Search country or code`), flag + name + dial code; **default US +1** |
| Package | Base UI `select` | prefilled | options grouped under label **"Group tour"**, each row shows `3-Star · 480 USD` |
| Preferred departure | popover + calendar | optional | single month, Su-first, past days disabled, **today selectable**, label format `September 20th, 2026` |
| Adults / Children | stepper `-` / `+` | prefilled | `aria-label="Increase Adults"` etc. |
| Total around | read-only dark bar | — | recomputes live off the same formula |
| Budget preference | 2 toggle chips | optional | selected = `border-[#1A6670] bg-[#EBF8F8]`; no `aria-pressed` |
| Special requests | `textarea` | optional | |
| honeypot | `input[type=text]` | — | `tabindex="-1" aria-hidden="true" autocomplete="off"`, `position:absolute; left:-9999px; width:1px; height:1px` |

### Token set observed in the dialog

| Role | Value |
|------|-------|
| accent / focus | `#1A6670` (border + `ring-[3px] ring-[#1A6670]/15`) |
| accent tint | `#EBF8F8` |
| accent text | `#194F4D` |
| ink | `#1D1D1D` |
| label ink | `#4B4B4B` |
| muted / placeholder | `#828282` / `#BDBDBD` |
| field border | `#BDBDBD` (hover → `#1A6670`) |
| error | `#EF4444`, required star `#F60E0E` |
| hairline | `#E5E5E5` |
| radii | field `8–10px`, chips/buttons `10px`, dialog `18px` |
| type scale | 16 / 14 / 13.5 / 12 / 11 / 10px |

---

## 6. Behaviour

### Open
- Trigger click → dialog mounts in portal, overlay fades + panel `zoom-in-95`, `duration-100`.
- `document.body` gets inline `overflow:hidden` (scroll lock).
- **Prefill from the sidebar planner**: tier, adult count, child count and the total all carry over. Set the rail to *5-Star / 2 adults* and the modal opens on *5-Star / 2 / 1,440 USD*.
- Form state lives **above** the dialog: close and reopen and the typed name/email are still there (validation errors are cleared).

### Close
- `Escape`, the `×`, `Cancel` (`data-slot="dialog-close"`), or overlay click.
- Scroll lock released, **focus returns to the trigger**. Base UI handles the focus trap and restore correctly.

### Validation
- `<form novalidate>` — native validation off, custom logic on **submit only**.
- Errors render as `11px #EF4444` text under each field; the field border turns red.
  Copy: `Full name is required` / `Email is required` / `Phone number is required`.
- **Errors do not clear on input.** Typing a valid name leaves "Full name is required" on screen until the next submit. This is the single worst interaction in the flow.
- No scroll-to-first-error, no focus move, no error summary, no `aria-invalid`, no `aria-describedby`, no `aria-live`.

### Submit → confirmation
1. `POST /api/leads` (JSON, see §7).
2. `sessionStorage["meetup:lead-confirm"]` ← a display-only summary.
3. Navigate to `/lead-confirm`, which reads that key **once**, renders, and clears it. Visiting `/lead-confirm` directly shows an empty state: *"No request to show yet."*
4. Confirmation page content: `Thank you, {firstName}!` · a **Your request** recap (name, email, tour, travellers, package) · *"Usually under 48 hours"* · a fallback address `Local-expert@meetup.travel` · *"A confirmation copy has also been sent to your email address."*

⚠ **Copy conflict:** the dialog header promises *"reply within 24 hours"*; the confirmation page says *"typically within 48 hours"* and *"Usually under 48 hours"*.

### Analytics fired along the way

| Event | Destination |
|-------|-------------|
| `form_start` (`form_length: 17`, `first_field_type: text`) | GA4 `G-PXZDMJX8ZC` |
| `InputData` (`item_price`, currency) | Meta pixel `548756901523248` |
| `Lead` (`value: 5, currency: USD`, `event_id` UUID) | Meta pixel |
| `Lead` (same `event_id` for dedupe, `userData: {email, phone, firstName, country, fbp}`) | own server → `POST /api/tracking/capi` |

Attribution is captured on **landing**, not on submit: cookie `mt_attr = {lp, at}` holds the first landing URL and timestamp and rides along in the payload.

---

## 7. Data contract

```jsonc
// POST /api/leads
{
  "formType": "contact_expert",
  "name": "Test Test",
  "email": "test@example.com",
  "phone": "+1 900000000",                  // dial code + raw digits, space-joined
  "tripDestination": "Phu Quoc Highlights - 4 Days",
  "tourId": "fccfa729-28ad-48a9-ac45-c4a322a3e0af",
  "priceTierOptionId": "6ad97036-d2da-4250-b28f-3470b8435e8b",
  "adultCount": 1,
  "childCount": 1,
  "estimatedTotal": 720,
  "answers": [                              // extensible key/value, only non-empty
    { "key": "package_tier",      "value": "Group tour | 3-Star" },
    { "key": "trip_date",         "value": "2026-09-20" },
    { "key": "budget_preference", "value": "lower" },
    { "key": "special_requests",  "value": "test note" }
  ],
  "website_url": "",                        // honeypot — must stay empty
  "page_url": "https://meetup.travel/tour-packages/phu-quoc-highlights-4-days",
  "attribution": {
    "landingUrl": "https://meetup.travel/contact",
    "referrer": null,
    "utmSource": null, "utmMedium": null, "utmCampaign": null,
    "utmTerm": null,  "utmContent": null,
    "gclid": null, "fbclid": null,
    "capturedAt": "2026-09-13T13:52:55.191Z"
  }
}
```

```jsonc
// sessionStorage["meetup:lead-confirm"] — display only, human labels
{
  "name": "Test Test",
  "email": "test@example.com",
  "packageName": "Phu Quoc Highlights - 4 Days",
  "adults": 1, "children": 1,
  "answers": [
    { "label": "Package",                                     "value": "Group tour | 3-Star" },
    { "label": "Preferred departure",                         "value": "2026-09-20" },
    { "label": "How does this match your budget? (optional)", "value": "Lower budget" },
    { "label": "Special requests (optional)",                 "value": "test note" }
  ]
}
```

Two shapes for the same submission: machine keys for the API, human labels for the receipt. Clean split — worth copying.

---

## 8. Findings

### What is genuinely good — steal this

1. **The CTA is the end of a reasoning sequence**, not a floating button. Price → play with it → "this is not a quote" → human → "nothing is charged" → licence number.
2. **Prefill from the widget the user already touched.** Zero re-entry. The modal opens already knowing tier, party size and rough total.
3. **`answers[]` as key/value** keeps the lead API stable while the form grows.
4. **Two payload shapes** — API keys vs. human labels — so the receipt page needs no lookup table.
5. **Honeypot + `novalidate` + custom validation**, no CAPTCHA. Zero friction spam control.
6. **The dark "Total around" bar restated inside the modal** keeps the number the user negotiated against visible while they type.
7. **Package select rows carry their price** (`3-Star · 480 USD`) — upsell without a separate comparison UI.
8. **Licence number + "nothing is booked or charged"** does the trust job *without* ever saying "scam". Directly aligned with our own content rules.
9. Flat CTA, no gradient/glow, 100ms zoom-fade, no bounce. No AI-slop tells anywhere in the dialog.

### Bugs / regressions to avoid

| # | Sev | Issue |
|---|-----|-------|
| 1 | 🔴 | **Errors never clear on input.** Only re-validated on submit. Fix: validate on `blur` after first submit, clear on `change`. |
| 2 | 🔴 | **Labels are not bound** — no `id`, no `for`, no `name` on any input. Screen readers announce placeholders at best. |
| 3 | 🔴 | **No `autocomplete`** on name / email / tel. Kills browser + iOS autofill on a mobile-first funnel. |
| 4 | 🟠 | **12px field text** → iOS Safari auto-zooms on focus (`viewport` has no `maximum-scale`). Use ≥16px on mobile. |
| 5 | 🟠 | **Touch targets under 44px**: inputs 36, steppers 34×36, close button **24×24**. |
| 6 | 🟠 | **`<a href="#">` as the trigger** on both desktop and mobile. Should be `<button type="button">` — currently pollutes history/middle-click and reads as a link. |
| 7 | 🟠 | **Per-person vs. party total mismatch** between `.mbar` (720) and the desktop `.total` (1,440). |
| 8 | 🟠 | **24h vs 48h reply promise** — dialog header vs. confirmation page. |
| 9 | 🟡 | **Budget chips have no `aria-pressed`/`role`** — selected state is colour-only. |
| 10 | 🟡 | **No `aria-invalid` / `aria-describedby` / `aria-live`**, no scroll-to-first-error. A blind or zoomed user submits and nothing announces. |
| 11 | 🟡 | **Departure date allows today.** A 4-day tour with same-day departure is not bookable — set a minimum lead time. |
| 12 | 🟡 | **Phone defaults to US +1** with no geo/locale inference. |
| 13 | 🟡 | **`max-h-[65dvh]` on mobile** — 528px of 812px, so a 788px-tall form scrolls inside a small window while the blurred page takes the rest. A bottom sheet at `90dvh` is the standard here. |
| 14 | 🟡 | Budget chips render at unequal heights (69px vs 52px) because the copy wraps differently. |

---

## 9. Translation to GetGo Travel

| Their pattern | Our version |
|---------------|-------------|
| `a.cta` "Contact a local expert" | `<button>` — **"Talk to our team"**. Never "Contact a local expert" verbatim, and never imply a founder answers (CLAUDE.md content rules). |
| Sticky rail `356px` @ `lg` | Keep. Our listing/detail grids are already shaped for a fixed right rail. |
| Flat teal CTA | Use Emerald Bay `oklch(.465 .1 175)`, not their `#3BBCB7`. Golden Hour stays for ratings only. |
| "Important notice" amber block | Keep the *structure*; render in Warm Sand `oklch(.95 .04 85)`. |
| "Nothing is booked or charged on this page" | Keep in spirit — proof, not scam framing. |
| Licence number line | Surface our real tour-operator licence the same way. |
| Centered dialog on mobile | **Diverge.** DESIGN.md mandates sheet-based interactions: bottom sheet, `90dvh`, 44px targets, 16px inputs. |
| `answers[]` key/value | Adopt for our contact action (`src/app/actions/contact.ts`) — `src/lib/schemas/contact.ts` already holds the schema. |
| `sessionStorage` → confirm page | Adopt, but our confirm route must live under `[locale]` with `setRequestLocale` + `generateMetadata`. |
| Dialog copy in 1 language | Every string needs a key in all 5 `messages/{en,vi,zh,ko,ja}.json`. The country picker's ~200 names are the expensive part — use `Intl.DisplayNames`, not a translated list. |
| Meta CAPI + GA4 dual-fire with shared `event_id` | Worth copying if we run paid; the `event_id` dedupe is the part people forget. |
