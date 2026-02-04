"use client"

import { useEffect, useState } from "react"
import { getSupabaseClient } from "@/lib/supabase/client"

interface NotificationBadgeProps {
  className?: string
}

export function NotificationBadge({ className }: NotificationBadgeProps) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const fetchUnseenCount = async () => {
      const supabase = getSupabaseClient()
      
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Count vagas that the user hasn't seen yet
      // First, get all vaga IDs the user has seen
      const { data: vistas } = await supabase
        .from("vagas_vistas")
        .select("vaga_id")
        .eq("user_id", user.id)

      const vistaIds = vistas?.map((v: { vaga_id: string }) => v.vaga_id) || []

      // Count active vagas not in the seen list
      let query = supabase
        .from("vagas")
        .select("id", { count: "exact", head: true })
        .eq("ativa", true)

      if (vistaIds.length > 0) {
        query = query.not("id", "in", `(${vistaIds.join(",")})`)
      }

      const { count: unseenCount } = await query

      setCount(unseenCount || 0)
    }

    fetchUnseenCount()

    // Refresh count every minute
    const interval = setInterval(fetchUnseenCount, 60000)

    return () => clearInterval(interval)
  }, [])

  if (count === 0) return null

  return (
    <span
      className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold text-white bg-red-500 rounded-full ${className}`}
    >
      {count > 99 ? "99+" : count}
    </span>
  )
}
