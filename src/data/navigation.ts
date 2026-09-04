export const navLinks = [
  { href: "/", labelKey: "home" },
  { href: "/cruises", labelKey: "cruises" },
  { href: "/tours", labelKey: "tours" },
  // Explore hidden from header nav (page still live at /explore, linked from footer).
  { href: "/about", labelKey: "about" },
  { href: "/guides", labelKey: "guides" },
  { href: "/faq", labelKey: "faq" },
  { href: "/blog", labelKey: "blog" },
] as const
