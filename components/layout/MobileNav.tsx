"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { 
  X, 
  LayoutDashboard, 
  Briefcase, 
  Send, 
  Globe, 
  LogOut,
  User
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { NAV_ITEMS } from "@/lib/constants"
import { NotificationBadge } from "@/components/NotificationBadge"

const iconMap = {
  LayoutDashboard,
  Briefcase,
  Send,
  Globe,
}

interface MobileNavProps {
  open: boolean
  onClose: () => void
  user?: {
    email?: string
    nome_completo?: string
  } | null
  onLogout: () => void
}

export function MobileNav({ open, onClose, user, onLogout }: MobileNavProps) {
  const pathname = usePathname()

  if (!open) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm md:hidden"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed left-0 top-0 z-50 h-full w-[280px] bg-background shadow-xl animate-slide-in md:hidden">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-bold">
                JF
              </div>
              <span className="font-bold text-lg">Job Finder AI</span>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* User Info */}
          {user && (
            <div className="p-4 border-b bg-muted/50">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground font-medium">
                  {user.nome_completo
                    ? user.nome_completo.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
                    : user.email?.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">
                    {user.nome_completo || "Usuário"}
                  </p>
                  <p className="text-sm text-muted-foreground truncate">
                    {user.email}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = iconMap[item.icon as keyof typeof iconMap]
              const isActive = pathname === item.href

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  {Icon && <Icon className="h-5 w-5" />}
                  <span>{item.label}</span>
                  {item.href === "/vagas" && <NotificationBadge />}
                </Link>
              )
            })}
          </nav>

          {/* Footer */}
          {user && (
            <div className="p-4 border-t">
              <Button
                variant="ghost"
                className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive"
                onClick={() => {
                  onLogout()
                  onClose()
                }}
              >
                <LogOut className="h-5 w-5" />
                Sair
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
