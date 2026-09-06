"use client"

import { AnimatePresence, m } from "framer-motion"
import Image from "next/image"
import { useState } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import { urlFor } from "@/sanity/lib/image"
import type { SanityTeamMember } from "@/sanity/types"

interface TeamSectionProps {
  team: SanityTeamMember[]
  title: string
  subtitle: string
  photoPlaceholder: string
}

export function TeamSection({ team, title, subtitle, photoPlaceholder }: TeamSectionProps) {
  return (
    <section>
      <div className="mx-auto max-w-6xl">
        <FadeIn className="text-center">
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {title}
          </h2>
          {/* Short rule under the heading — the one piece of decoration on this
              page, and it is what marks the team as the section that matters. */}
          <span aria-hidden="true" className="mx-auto mt-3 block h-0.5 w-16 bg-primary" />
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground italic sm:text-base">
            {subtitle}
          </p>
        </FadeIn>

        <div className="mt-9 hidden items-stretch gap-5 sm:grid sm:grid-cols-2">
          {team.map((member, index) => (
            <FadeIn key={member._id} direction="up" delay={index * 0.08} className="h-full">
              <div className="flex h-full flex-row gap-5 rounded-2xl border border-border/70 bg-card p-5">
                <MemberPhoto member={member} placeholder={photoPlaceholder} size="desktop" />
                <div className="flex flex-col">
                  <h3 className="text-base font-semibold text-foreground">{member.name}</h3>
                  {member.role && (
                    <p className="mt-0.5 text-sm font-medium text-primary">{member.role}</p>
                  )}
                  {member.bio && (
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground italic">
                      &ldquo;{member.bio}&rdquo;
                    </p>
                  )}
                </div>
              </div>
            </FadeIn>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-3 sm:hidden">
          {team.map((member, index) => (
            <TeamCard
              key={member._id}
              member={member}
              placeholder={photoPlaceholder}
              index={index}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

function TeamCard({
  member,
  placeholder,
  index,
}: {
  member: SanityTeamMember
  placeholder: string
  index: number
}) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <m.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4, ease: "easeOut" }}
    >
      <m.button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-neutral-200/60 text-left"
        whileTap={{ scale: 0.98 }}
        layout
      >
        <m.div className="flex items-center gap-4 p-4" layout="position">
          <MemberPhoto member={member} placeholder={placeholder} size="mobile" />
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-foreground">{member.name}</h3>
            {member.role && (
              <p className="mt-0.5 text-sm font-medium text-primary">{member.role}</p>
            )}
          </div>
          <m.span
            className="shrink-0 text-neutral-400 text-xl"
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            &#x25BE;
          </m.span>
        </m.div>

        <AnimatePresence initial={false}>
          {isOpen && member.bio && (
            <m.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
              className="overflow-hidden"
            >
              <p className="px-4 pb-4 text-sm leading-relaxed text-muted-foreground italic">
                &ldquo;{member.bio}&rdquo;
              </p>
            </m.div>
          )}
        </AnimatePresence>
      </m.button>
    </m.div>
  )
}

function MemberPhoto({
  member,
  placeholder,
  size,
}: {
  member: SanityTeamMember
  placeholder: string
  size: "desktop" | "mobile"
}) {
  const sizeClasses = size === "desktop" ? "size-28 rounded-xl" : "size-14 rounded-lg"

  if (!member.photo) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center overflow-hidden bg-neutral-200 text-xs text-neutral-400 ${sizeClasses}`}
      >
        {placeholder}
      </div>
    )
  }

  const dim = size === "desktop" ? 320 : 112

  return (
    <div className={`relative shrink-0 overflow-hidden ${sizeClasses}`}>
      <Image
        src={urlFor(member.photo).width(dim).height(dim).auto("format").quality(80).url()}
        alt={member.photo?.alt || member.name}
        fill
        className="object-cover object-top"
        sizes={size === "desktop" ? "112px" : "56px"}
        {...(member.photoLqip
          ? { placeholder: "blur" as const, blurDataURL: member.photoLqip as string }
          : {})}
      />
    </div>
  )
}
