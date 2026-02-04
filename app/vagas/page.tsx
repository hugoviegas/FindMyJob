"use client"

import { useState, useEffect } from "react"
import { redirect } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { Briefcase, Loader2 } from "lucide-react"
import { Navbar } from "@/components/layout/Navbar"
import { VagaList } from "@/components/vagas/VagaList"
import { VagaFiltersComponent } from "@/components/vagas/VagaFilters"
import { Button } from "@/components/ui/button"
import { getSupabaseClient } from "@/lib/supabase/client"
import type { VagaFilters, VagaWithAnalise } from "@/lib/types"

export default function VagasPage() {
  const [user, setUser] = useState<{ email?: string; nome_completo?: string } | null>(null)
  const [isAuthChecking, setIsAuthChecking] = useState(true)
  const [filters, setFilters] = useState<VagaFilters>({
    ordenar_por: "score",
    ordem: "desc",
    apenas_ativas: true,
    page: 1,
    limit: 20,
  })

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = getSupabaseClient()
      const { data: { user: authUser } } = await supabase.auth.getUser()
      
      if (!authUser) {
        window.location.href = "/login"
        return
      }

      const { data: profile } = await supabase
        .from("user_profiles")
        .select("nome_completo")
        .eq("id", authUser.id)
        .single()

      setUser({ email: authUser.email, nome_completo: profile?.nome_completo })
      setIsAuthChecking(false)
    }

    checkAuth()
  }, [])

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["vagas", filters],
    queryFn: async () => {
      const params = new URLSearchParams()
      
      if (filters.localizacao) params.set("localizacao", filters.localizacao)
      if (filters.score_minimo) params.set("score_minimo", String(filters.score_minimo))
      if (filters.tipo_contrato) params.set("tipo_contrato", filters.tipo_contrato)
      if (filters.apenas_nao_vistas) params.set("apenas_nao_vistas", "true")
      if (filters.ordenar_por) params.set("ordenar_por", filters.ordenar_por)
      if (filters.ordem) params.set("ordem", filters.ordem)
      if (filters.page) params.set("page", String(filters.page))
      if (filters.limit) params.set("limit", String(filters.limit))
      if (filters.skills?.length) params.set("skills", filters.skills.join(","))

      const res = await fetch(`/api/vagas?${params.toString()}`)
      if (!res.ok) throw new Error("Failed to fetch vagas")
      
      const json = await res.json()
      return json.data as {
        vagas: VagaWithAnalise[]
        pagination: { page: number; limit: number; total: number; totalPages: number }
      }
    },
    enabled: !isAuthChecking,
  })

  const handleMarkSeen = async (vagaId: string) => {
    try {
      await fetch(`/api/vagas/${vagaId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      })
    } catch (error) {
      console.error("Failed to mark as seen:", error)
    }
  }

  const handleDiscard = async (vagaId: string) => {
    try {
      await fetch(`/api/vagas/${vagaId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ descartada: true }),
      })
      refetch()
    } catch (error) {
      console.error("Failed to discard:", error)
    }
  }

  if (isAuthChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <Navbar user={user} />
      
      <main className="container px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Briefcase className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Vagas</h1>
            <p className="text-sm text-muted-foreground">
              {data?.pagination.total || 0} vagas encontradas
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          {/* Filters Sidebar (desktop) */}
          <aside className="hidden lg:block">
            <VagaFiltersComponent 
              filters={filters} 
              onFiltersChange={setFilters} 
            />
          </aside>

          {/* Main Content */}
          <div>
            {/* Mobile Filters */}
            <div className="lg:hidden mb-4">
              <VagaFiltersComponent 
                filters={filters} 
                onFiltersChange={setFilters} 
              />
            </div>

            {/* Job List */}
            <VagaList 
              vagas={data?.vagas || []} 
              isLoading={isLoading}
              onMarkSeen={handleMarkSeen}
              onDiscard={handleDiscard}
            />

            {/* Pagination */}
            {data && data.pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <Button
                  variant="outline"
                  disabled={filters.page === 1}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}
                >
                  Anterior
                </Button>
                <span className="text-sm text-muted-foreground px-4">
                  Página {filters.page || 1} de {data.pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  disabled={(filters.page || 1) >= data.pagination.totalPages}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}
                >
                  Próxima
                </Button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
