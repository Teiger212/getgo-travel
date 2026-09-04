/**
 * Site search matching.
 *
 * Runs in memory on a flat index (SEARCH_INDEX_QUERY) rather than as a
 * per-keystroke API call. That is a deliberate reversal of the obvious
 * approach, and it buys three things a `LIKE '%q%'` endpoint cannot give:
 *
 *   1. Diacritic folding — "Hạ Long", "ha long" and "HA LONG" are one query.
 *   2. Token reordering — "summit fansipan" finds "Fansipan Summit".
 *   3. Space-insensitivity — "halong", the spelling most international
 *      travelers actually type, finds "Ha Long Bay".
 *
 * Fuzzy (edit-distance) matching runs only as a fallback, after exact matching
 * has returned nothing, so a precise query is never polluted by near-misses.
 */

export type SearchKind = "cruise" | "tour" | "guide" | "blog"

export interface SearchDoc {
  id: string
  kind: SearchKind
  slug: string
  title: string
  summary?: string | null
  /** Raw embarkation area for cruises, e.g. "Ha Long Bay". */
  area?: string | null
  /** Raw region IDs, e.g. ["halong", "hanoi"]. Translated at the render site. */
  regions?: string[] | null
  durationDays?: number | null
  durationNights?: number | null
  price?: number | null
  isFeatured?: boolean | null
  /** Editor-supplied alternate spellings. See fields/search-keywords.ts. */
  searchKeywords?: string[] | null
}

export interface SearchHit {
  doc: SearchDoc
  score: number
  /** True when the hit only survived the edit-distance fallback pass. */
  fuzzy: boolean
}

export interface SearchGroup {
  kind: SearchKind
  hits: SearchHit[]
  /** Total matches for this kind, before any display cap. */
  total: number
}

/** Canonical kind order — used for filter pills, and to break group ties. */
export const SEARCH_KINDS: readonly SearchKind[] = ["cruise", "tour", "guide", "blog"] as const

/** Rows shown per group inside the palette before the "see all" row. */
export const PALETTE_GROUP_LIMIT = 4

/** Below this length a query is too noisy to be worth matching. */
export const MIN_QUERY_LENGTH = 2

const HREF_PREFIX: Record<SearchKind, string> = {
  cruise: "/cruises",
  tour: "/tours",
  guide: "/guides",
  blog: "/blog",
}

export function searchHref(doc: SearchDoc): string {
  return `${HREF_PREFIX[doc.kind]}/${doc.slug}`
}

/**
 * Combining diacritical marks left behind by NFD decomposition, plus Đ/đ,
 * which has no decomposition and so needs a rule of its own.
 */
const COMBINING_MARKS = /[\u0300-\u036f]/g
const D_WITH_STROKE = /[\u0110\u0111]/g

/**
 * Folds a string to a bare lowercase token stream:
 * "Vịnh Hạ Long — 2 Ngày" → "vinh ha long 2 ngay".
 *
 * CJK text passes through untouched and is matched by the substring passes
 * below, which do not depend on whitespace tokenization.
 */
export function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .replace(D_WITH_STROKE, "d")
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .trim()
}

export function tokenize(query: string): string[] {
  return normalize(query).split(" ").filter(Boolean)
}

interface Haystack {
  /** Normalized title on its own — the highest-value field. */
  title: string
  /** The title with spaces removed, so "halong" matches "Ha Long". */
  titleDense: string
  /** Title + area + regions + keywords + summary, space separated. */
  text: string
  /** Same as `text` with all spaces removed. */
  dense: string
}

const haystackCache = new WeakMap<SearchDoc, Haystack>()

export function buildHaystack(doc: SearchDoc): Haystack {
  const cached = haystackCache.get(doc)
  if (cached) return cached

  const title = normalize(doc.title ?? "")
  const parts = [
    doc.title,
    doc.area,
    ...(doc.regions ?? []),
    ...(doc.searchKeywords ?? []),
    doc.summary,
  ].filter((v): v is string => typeof v === "string" && v.length > 0)

  const text = normalize(parts.join(" "))
  const built: Haystack = {
    title,
    titleDense: title.replace(/ /g, ""),
    text,
    dense: text.replace(/ /g, ""),
  }
  haystackCache.set(doc, built)
  return built
}

const SCORE_PHRASE_TITLE_PREFIX = 140
const SCORE_PHRASE_TITLE = 100
const SCORE_PHRASE_TEXT = 55
const SCORE_TITLE_PREFIX = 100
const SCORE_TITLE_WORD = 60
const SCORE_TITLE_INSIDE = 40
const SCORE_TEXT_WORD = 25
const SCORE_TEXT_DENSE = 18
const SCORE_TEXT_INSIDE = 12
const SCORE_FEATURED_BONUS = 5

/**
 * Below three characters, a token is only trusted at a word boundary. "sa" and
 * "an" otherwise appear inside half the catalogue ("La Pandora", "Adventure"),
 * which is how a naive substring match turns a real query into noise.
 */
const SHORT_TOKEN = 3

function startsWord(haystack: string, token: string): boolean {
  return haystack.startsWith(token) || haystack.includes(` ${token}`)
}

function scoreToken(token: string, hay: Haystack): number {
  const short = token.length < SHORT_TOKEN

  if (hay.title.startsWith(token)) return SCORE_TITLE_PREFIX
  if (hay.title.includes(` ${token}`)) return SCORE_TITLE_WORD
  if (!short && hay.title.includes(token)) return SCORE_TITLE_INSIDE
  if (startsWord(hay.text, token)) return SCORE_TEXT_WORD
  if (!short && hay.dense.includes(token)) return SCORE_TEXT_DENSE
  if (!short && hay.text.includes(token)) return SCORE_TEXT_INSIDE
  return 0
}

/**
 * The whole query with its spaces removed, matched against the equally
 * space-stripped haystack. This is the pass that makes "halong" find "Ha Long
 * Bay" — and, in the other direction, "sa pa" find "Sapa". Both spellings are
 * common; neither survives a per-word match against the other.
 */
function scorePhrase(joined: string, hay: Haystack): number {
  if (joined.length < SHORT_TOKEN) {
    return hay.titleDense.startsWith(joined) ? SCORE_PHRASE_TITLE_PREFIX : 0
  }
  if (hay.titleDense.startsWith(joined)) return SCORE_PHRASE_TITLE_PREFIX
  if (hay.titleDense.includes(joined)) return SCORE_PHRASE_TITLE
  if (hay.dense.includes(joined)) return SCORE_PHRASE_TEXT
  return 0
}

/**
 * A document matches if the whole query appears as one run of characters, or if
 * every token matches somewhere (AND semantics — a query naming two things
 * should not return documents about only one). Token order never matters, which
 * is what separates this from a substring endpoint.
 *
 * Returns 0 for "no match".
 */
export function scoreDoc(doc: SearchDoc, tokens: string[]): number {
  if (tokens.length === 0) return 0
  const hay = buildHaystack(doc)

  const phrase = scorePhrase(tokens.join(""), hay)

  let tokenTotal = 0
  for (const token of tokens) {
    const value = scoreToken(token, hay)
    if (value === 0) {
      tokenTotal = 0
      break
    }
    tokenTotal += value
  }

  if (phrase === 0 && tokenTotal === 0) return 0

  // Tokens found together in the title beat the same tokens found apart.
  const spaced = tokens.join(" ")
  const adjacency =
    tokens.length > 1 && hay.title.includes(spaced)
      ? hay.title.startsWith(spaced)
        ? SCORE_TITLE_PREFIX
        : SCORE_TITLE_WORD
      : 0

  // Phrase and token scores add rather than compete: a document that satisfies
  // both must outrank one that only satisfies the tokens, or "sa pa" leads with
  // "Saigon … Packages" (two lucky word starts) instead of with Sapa.
  return phrase + tokenTotal + adjacency + (doc.isFeatured ? SCORE_FEATURED_BONUS : 0)
}

/**
 * Bounded Levenshtein — returns `max + 1` as soon as the distance provably
 * exceeds `max`, so a long non-match costs almost nothing.
 */
export function editDistance(a: string, b: string, max: number): number {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > max) return max + 1

  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const curr = [i]
    let rowMin = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      const value = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
      curr.push(value)
      if (value < rowMin) rowMin = value
    }
    if (rowMin > max) return max + 1
    prev = curr
  }
  return prev[b.length]
}

/** Only words long enough for a typo to be distinguishable from a real word. */
const FUZZY_MIN_TOKEN = 4

function fuzzyScoreToken(token: string, hay: Haystack): number {
  if (token.length < FUZZY_MIN_TOKEN) return 0
  const budget = token.length >= 7 ? 2 : 1

  for (const word of hay.text.split(" ")) {
    if (word.length < FUZZY_MIN_TOKEN) continue
    if (editDistance(token, word, budget) <= budget) {
      return hay.title.includes(word) ? SCORE_TITLE_INSIDE : SCORE_TEXT_WORD
    }
  }
  return 0
}

function fuzzyScoreDoc(doc: SearchDoc, tokens: string[]): number {
  const hay = buildHaystack(doc)
  let total = 0
  for (const token of tokens) {
    const value = scoreToken(token, hay) || fuzzyScoreToken(token, hay)
    if (value === 0) return 0
    total += value
  }
  return Math.max(1, Math.round(total / 2))
}

/**
 * Ranked matches across the whole index. Exact pass first; the edit-distance
 * pass runs only when the exact pass found nothing, so "ha long" is never
 * diluted by documents that merely resemble it.
 */
export function searchIndex(docs: readonly SearchDoc[], query: string): SearchHit[] {
  const tokens = tokenize(query)
  if (tokens.length === 0 || normalize(query).length < MIN_QUERY_LENGTH) return []

  const exact: SearchHit[] = []
  for (const doc of docs) {
    const score = scoreDoc(doc, tokens)
    if (score > 0) exact.push({ doc, score, fuzzy: false })
  }
  if (exact.length > 0) return sortHits(exact)

  const fuzzy: SearchHit[] = []
  for (const doc of docs) {
    const score = fuzzyScoreDoc(doc, tokens)
    if (score > 0) fuzzy.push({ doc, score, fuzzy: true })
  }
  return sortHits(fuzzy)
}

function sortHits(hits: SearchHit[]): SearchHit[] {
  return hits.sort((a, b) => b.score - a.score || a.doc.title.localeCompare(b.doc.title))
}

/**
 * Buckets ranked hits by kind, dropping empty groups.
 *
 * Groups lead with whichever kind holds the strongest single match, not with a
 * fixed content order. Someone searching "Hoi An" should meet the Hoi An tours
 * first, even though a Ha Long cruise whose description mentions Hoi An is also
 * a real, weaker match. SEARCH_KINDS breaks ties, so the order stays stable
 * whenever relevance does not decide it.
 */
export function groupHits(hits: readonly SearchHit[], limit?: number): SearchGroup[] {
  return SEARCH_KINDS.map((kind) => {
    const all = hits.filter((hit) => hit.doc.kind === kind)
    return {
      kind,
      hits: limit ? all.slice(0, limit) : all,
      total: all.length,
      best: all[0]?.score ?? 0,
    }
  })
    .filter((group) => group.total > 0)
    .sort((a, b) => b.best - a.best || SEARCH_KINDS.indexOf(a.kind) - SEARCH_KINDS.indexOf(b.kind))
    .map(({ best: _best, ...group }) => group)
}

/**
 * Character ranges of `text` that matched, for <mark> rendering. Merges
 * overlaps so adjacent tokens do not produce nested highlights.
 */
export function highlightRanges(text: string, query: string): Array<[number, number]> {
  const tokens = tokenize(query)
  if (tokens.length === 0) return []

  // normalize() is length-preserving for the Latin ranges it folds, but NFD
  // decomposition is not, so index into a per-character folded copy instead.
  const folded = Array.from(text)
    .map((char) => normalize(char) || " ")
    .join("")

  const ranges: Array<[number, number]> = []
  for (const token of tokens) {
    let from = 0
    while (from <= folded.length - token.length) {
      const at = folded.indexOf(token, from)
      if (at === -1) break
      ranges.push([at, at + token.length])
      from = at + token.length
    }
  }
  if (ranges.length === 0) return []

  // Merge overlaps, and also merge across a gap that is only whitespace, so
  // "ha long" renders as one <mark>Ha Long</mark> rather than two adjacent ones.
  ranges.sort((a, b) => a[0] - b[0])
  const merged: Array<[number, number]> = [ranges[0]]
  for (const [start, end] of ranges.slice(1)) {
    const last = merged[merged.length - 1]
    const gap = text.slice(last[1], start)
    if (start <= last[1] || gap.trim() === "") last[1] = Math.max(last[1], end)
    else merged.push([start, end])
  }
  return merged
}
