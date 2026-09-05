import { defineArrayMember, defineField } from "sanity"

/**
 * Alternate spellings a traveler might type that the localized title never
 * contains — "halong" (no space), "vinh ha long", "overnight cruise", "lan ha".
 *
 * This is the cheapest fix for the biggest class of zero-result searches:
 * the site search normalizes and tokenizes the query, but it cannot invent
 * vocabulary. Editors add it here. Keep entries lowercase and unaccented —
 * `normalize()` in src/lib/search.ts folds the query the same way, so
 * "Hạ Long" and "ha long" both reach the "ha long" entry.
 */
export function searchKeywordsField(group?: string) {
  return defineField({
    name: "searchKeywords",
    title: "Search Keywords",
    type: "array",
    ...(group ? { group } : {}),
    description:
      'Từ khoá phụ cho ô tìm kiếm — các cách viết khác mà tiêu đề không có. Ví dụ: "halong", "vinh ha long", "overnight cruise". Viết thường, không dấu. · Extra search terms the title does not contain. Lowercase, unaccented.',
    of: [defineArrayMember({ type: "string" })],
  })
}
