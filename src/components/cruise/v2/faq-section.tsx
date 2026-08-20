import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

export type FaqQuestion = {
  question: string
  answer: string
}

/**
 * Answer-engine value: the questions travelers ask before booking, in plain
 * markup an assistant can lift. FAQPage JSON-LD is emitted by the page.
 */
export function FaqSection({ heading, questions }: { heading: string; questions: FaqQuestion[] }) {
  if (questions.length === 0) return null

  return (
    <div>
      <h2 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
        {heading}
      </h2>
      <Accordion type="single" collapsible className="mt-4">
        {questions.map((item) => (
          <AccordionItem key={item.question} value={item.question}>
            <AccordionTrigger className="text-left text-base font-semibold hover:no-underline">
              {item.question}
            </AccordionTrigger>
            <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
              {item.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
