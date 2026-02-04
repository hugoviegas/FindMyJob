"use client"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { getStatusColor, getStatusLabel } from "@/lib/utils"

interface StatusBadgeProps {
  status: string
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const colors = getStatusColor(status)
  
  return (
    <Badge
      className={cn(
        colors.bg,
        colors.text,
        "border",
        colors.border,
        "font-medium",
        className
      )}
    >
      {getStatusLabel(status)}
    </Badge>
  )
}
