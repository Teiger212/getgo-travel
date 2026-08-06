"use client"

import type { ReactNode } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export interface ExperienceTab {
  value: string
  label: string
  /** Server-rendered card grid for this tab. */
  content: ReactNode
}

interface FavoriteExperiencesTabsProps {
  tabs: ExperienceTab[]
}

/**
 * Client shell only — every tab's grid is server-rendered up front and handed
 * over as a prop, so switching tabs is instant with no fetch and no spinner.
 */
export function FavoriteExperiencesTabs({ tabs }: FavoriteExperiencesTabsProps) {
  if (tabs.length === 0) return null

  return (
    <Tabs defaultValue={tabs[0].value} className="mt-8 gap-0">
      {/* Negative margin lets the list bleed to the screen edge on mobile so
          the row scrolls without clipping inside the section padding.
          overflow-y-hidden is required: overflow-x-auto forces the y axis to
          `auto` too, so anything painted outside the row would raise a vertical
          scrollbar. */}
      <div className="-mx-4 flex overflow-x-auto overflow-y-hidden px-4 scrollbar-hide sm:mx-0 sm:px-0">
        <TabsList variant="line" className="mx-auto h-auto w-max shrink-0 gap-6 p-0">
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              // The shadcn line variant parks its underline at bottom-[-5px],
              // outside the trigger box — inside a scroll container that gets
              // clipped. Pulled back to bottom-0; pb-2 keeps the gap from text.
              className="flex-none rounded-none px-1 pb-2 text-base group-data-[orientation=horizontal]/tabs:after:bottom-0 data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-primary data-[state=active]:after:bg-primary"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>

      {tabs.map((tab) => (
        <TabsContent key={tab.value} value={tab.value} className="mt-10">
          {tab.content}
        </TabsContent>
      ))}
    </Tabs>
  )
}
