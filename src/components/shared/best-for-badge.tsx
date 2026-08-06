import { Badge } from "@/components/ui/badge"

interface BestForBadgeProps {
  label: string
}

export function BestForBadge({ label }: BestForBadgeProps) {
  return (
    <Badge
      variant="outline"
      className="border-primary/20 bg-primary/[0.07] text-primary-strong hover:bg-primary/[0.07]"
    >
      {label}
    </Badge>
  )
}
