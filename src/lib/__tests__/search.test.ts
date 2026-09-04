import { describe, expect, it } from "vitest"
import {
  editDistance,
  groupHits,
  highlightRanges,
  normalize,
  type SearchDoc,
  scoreDoc,
  searchHref,
  searchIndex,
  tokenize,
} from "@/lib/search"

function doc(partial: Partial<SearchDoc> & Pick<SearchDoc, "id" | "kind" | "title">): SearchDoc {
  return { slug: partial.id, ...partial }
}

// A miniature stand-in for the real index: enough shape to exercise every
// matching path (title, region, editor keyword, summary) without a Sanity call.
const INDEX: SearchDoc[] = [
  doc({
    id: "halong-overnight",
    kind: "cruise",
    title: "Ha Long Bay Overnight Cruise",
    area: "Ha Long Bay",
    regions: ["halong"],
    searchKeywords: ["halong", "vinh ha long"],
    durationDays: 2,
    durationNights: 1,
    price: 180,
  }),
  doc({
    id: "lan-ha-signature",
    kind: "cruise",
    title: "Lan Ha Bay Signature Cruise",
    area: "Lan Ha Bay",
    regions: ["halong"],
    searchKeywords: ["lan ha"],
    price: 220,
  }),
  doc({
    id: "sapa-fansipan",
    kind: "tour",
    title: "Fansipan Summit Trek",
    regions: ["sapa"],
    searchKeywords: ["sapa", "sa pa"],
    summary: "Two days above the rice terraces, finishing on Vietnam's highest peak.",
    durationDays: 2,
  }),
  doc({
    id: "phu-quoc-beaches",
    kind: "tour",
    title: "Phu Quoc Island Escape",
    regions: ["southCoast"],
    summary: "Powder-white beach days and a slow boat around the southern islands.",
    durationDays: 4,
  }),
  doc({
    id: "best-time-sapa",
    kind: "guide",
    title: "Best Time to Visit Sapa",
    regions: ["sapa"],
    summary: "Month by month, when the rice terraces are green and when the fog rolls in.",
  }),
  doc({
    id: "halong-vs-lan-ha",
    kind: "blog",
    title: "Ha Long Bay or Lan Ha Bay?",
    regions: ["halong"],
    searchKeywords: ["halong"],
  }),
]

const titlesFor = (query: string) => searchIndex(INDEX, query).map((hit) => hit.doc.title)

describe("normalize", () => {
  it("folds Vietnamese diacritics to bare ASCII", () => {
    expect(normalize("Hạ Long")).toBe("ha long")
    expect(normalize("Vịnh Hạ Long")).toBe("vinh ha long")
    expect(normalize("Đà Nẵng")).toBe("da nang")
  })

  it("lowercases and collapses punctuation to single spaces", () => {
    expect(normalize("Ha Long Bay — 2 Days / 1 Night")).toBe("ha long bay 2 days 1 night")
  })

  it("leaves CJK text intact", () => {
    expect(normalize("下龙湾")).toBe("下龙湾")
  })

  it("returns an empty string for punctuation-only input", () => {
    expect(normalize("  ---  ")).toBe("")
    expect(tokenize("  ---  ")).toEqual([])
  })
})

// Every case below is a query that returns zero results on meetup.travel.
// They are the reason this search matches in memory instead of over an
// endpoint doing LIKE '%q%' against a single title column.
describe("searchIndex — the queries a substring endpoint drops", () => {
  it("matches the spaced spelling", () => {
    expect(titlesFor("ha long")).toContain("Ha Long Bay Overnight Cruise")
  })

  it("matches the unspaced spelling travelers actually type", () => {
    expect(titlesFor("halong")).toContain("Ha Long Bay Overnight Cruise")
  })

  it("matches the accented Vietnamese spelling", () => {
    expect(titlesFor("hạ long")).toContain("Ha Long Bay Overnight Cruise")
    expect(titlesFor("vịnh hạ long")).toContain("Ha Long Bay Overnight Cruise")
  })

  it("recovers from a typo via the fuzzy fallback", () => {
    const hits = searchIndex(INDEX, "ha lonh")
    expect(hits.map((hit) => hit.doc.title)).toContain("Ha Long Bay Overnight Cruise")
    expect(hits.every((hit) => hit.fuzzy)).toBe(true)
  })

  it("ignores token order", () => {
    expect(titlesFor("fansipan summit")).toEqual(titlesFor("summit fansipan"))
    expect(titlesFor("summit fansipan")).toContain("Fansipan Summit Trek")
  })

  it("reads the summary, not just the title", () => {
    expect(titlesFor("beach")).toContain("Phu Quoc Island Escape")
  })

  it("applies the same rule to every content kind", () => {
    // "sa pa" reaches the tour through its editor keyword and the guide
    // through its region — one query, one rule, no per-source drift.
    const titles = titlesFor("sa pa")
    expect(titles).toContain("Fansipan Summit Trek")
    expect(titles).toContain("Best Time to Visit Sapa")
  })
})

describe("searchIndex — ranking and precision", () => {
  it("requires every token to match", () => {
    expect(titlesFor("halong fansipan")).toEqual([])
  })

  // "sa" and "an" appear inside half the catalogue ("La Pandora", "Adventure").
  // Trusting them mid-word is how a substring matcher turns a real place name
  // into a page of noise.
  it("does not match a short token inside a longer word", () => {
    expect(titlesFor("sa pa")).not.toContain("Phu Quoc Island Escape")
    expect(titlesFor("hoi an")).toEqual([])
  })

  it("still matches a short token at the start of a word", () => {
    expect(titlesFor("lan ha")).toContain("Lan Ha Bay Signature Cruise")
  })

  it("ranks a run-together phrase hit above two lucky word starts", () => {
    // "Sapa …" satisfies both the phrase and the tokens; a title that merely
    // happens to open two words with "sa" and "pa" satisfies only the tokens.
    expect(
      scoreDoc(
        doc({ id: "sapa-package", kind: "tour", title: "Sapa and Ha Long Bay Package" }),
        tokenize("sa pa"),
      ),
    ).toBeGreaterThan(
      scoreDoc(
        doc({ id: "saigon", kind: "tour", title: "Saigon and Mekong Delta Packages" }),
        tokenize("sa pa"),
      ),
    )
  })

  it("ranks a title match above a keyword or summary match", () => {
    const titles = titlesFor("sapa")
    expect(titles[0]).toBe("Best Time to Visit Sapa")
  })

  it("ranks a whole-phrase title hit first", () => {
    expect(titlesFor("lan ha bay")[0]).toBe("Lan Ha Bay Signature Cruise")
  })

  it("does not run the fuzzy pass when the exact pass found something", () => {
    expect(searchIndex(INDEX, "sapa").every((hit) => hit.fuzzy)).toBe(false)
  })

  it("returns nothing for a query below the minimum length", () => {
    expect(searchIndex(INDEX, "h")).toEqual([])
    expect(searchIndex(INDEX, " ")).toEqual([])
  })

  it("returns nothing when there is genuinely no match", () => {
    expect(searchIndex(INDEX, "reykjavik")).toEqual([])
  })
})

describe("groupHits", () => {
  it("drops empty groups", () => {
    const groups = groupHits(searchIndex(INDEX, "ha"))
    expect(groups.map((group) => group.kind).sort()).toEqual(["blog", "cruise"])
  })

  it("leads with the kind holding the strongest match", () => {
    // The guide's title carries "Sapa"; the tour only reaches it through a
    // keyword, so guides come first even though cruises sort first by default.
    expect(groupHits(searchIndex(INDEX, "sapa"))[0].kind).toBe("guide")
  })

  it("caps rows per group but reports the true total", () => {
    const groups = groupHits(searchIndex(INDEX, "bay"), 1)
    const cruises = groups.find((group) => group.kind === "cruise")
    expect(cruises?.hits).toHaveLength(1)
    expect(cruises?.total).toBe(2)
  })
})

describe("searchHref", () => {
  it("routes each kind to its own section", () => {
    expect(searchHref(INDEX[0])).toBe("/cruises/halong-overnight")
    expect(searchHref(INDEX[2])).toBe("/tours/sapa-fansipan")
    expect(searchHref(INDEX[4])).toBe("/guides/best-time-sapa")
    expect(searchHref(INDEX[5])).toBe("/blog/halong-vs-lan-ha")
  })
})

describe("highlightRanges", () => {
  it("marks the matched span in the original casing", () => {
    const text = "Ha Long Bay Overnight Cruise"
    expect(highlightRanges(text, "long")).toEqual([[3, 7]])
    expect(text.slice(3, 7)).toBe("Long")
  })

  it("marks accented text at the position of the unaccented query", () => {
    const text = "Vịnh Hạ Long"
    const [range] = highlightRanges(text, "ha")
    expect(text.slice(range[0], range[1])).toBe("Hạ")
  })

  it("merges overlapping token ranges", () => {
    expect(highlightRanges("Ha Long Bay", "ha long")).toEqual([[0, 7]])
  })

  it("returns nothing for an empty query", () => {
    expect(highlightRanges("Ha Long Bay", "  ")).toEqual([])
  })
})

describe("editDistance", () => {
  it("measures small edits", () => {
    expect(editDistance("long", "lonh", 2)).toBe(1)
    expect(editDistance("sapa", "sapa", 2)).toBe(0)
  })

  it("bails out past the budget instead of computing the true distance", () => {
    expect(editDistance("halong", "reykjavik", 1)).toBeGreaterThan(1)
  })
})
