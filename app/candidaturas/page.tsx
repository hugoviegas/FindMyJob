"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  Send,
  Loader2,
  Building2,
  MapPin,
  ExternalLink,
  Calendar,
  MoreHorizontal,
  Pencil,
} from "lucide-react"
import { Navbar } from "@/components/layout/Navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { StatusBadge } from "@/components/candidaturas/StatusBadge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { useToast } from "@/components/ui/use-toast"
import { formatDate, formatRelativeDate } from "@/lib/utils"
import { CANDIDATURA_STATUS_OPTIONS } from "@/lib/constants"
import { getSupabaseClient } from "@/lib/supabase/client"
import type { CandidaturaWithVaga, CandidaturaStatus } from "@/lib/types"

export default function CandidaturasPage() {
  const { toast } = useToast()
  const queryClient = useQueryClient()
  
  const [user, setUser] = useState<{ email?: string; nome_completo?: string } | null>(null)
  const [isAuthChecking, setIsAuthChecking] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [editingCandidatura, setEditingCandidatura] = useState<CandidaturaWithVaga | null>(null)
  const [editStatus, setEditStatus] = useState<CandidaturaStatus>("aplicada")
  const [editNotas, setEditNotas] = useState("")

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

  const { data: candidaturas, isLoading } = useQuery({
    queryKey: ["candidaturas", statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (statusFilter !== "all") {
        params.set("status", statusFilter)
      }
      
      const res = await fetch(`/api/candidaturas?${params.toString()}`)
      if (!res.ok) throw new Error("Failed to fetch")
      const json = await res.json()
      return json.data as CandidaturaWithVaga[]
    },
    enabled: !isAuthChecking,
  })

  const updateMutation = useMutation({
    mutationFn: async (data: { id: string; status: string; notas: string }) => {
      const res = await fetch("/api/candidaturas", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error("Failed to update")
      return res.json()
    },
    onSuccess: () => {
      toast({
        variant: "success",
        title: "Candidatura atualizada!",
      })
      setEditingCandidatura(null)
      queryClient.invalidateQueries({ queryKey: ["candidaturas"] })
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro ao atualizar",
      })
    },
  })

  const handleEdit = (candidatura: CandidaturaWithVaga) => {
    setEditingCandidatura(candidatura)
    setEditStatus(candidatura.status)
    setEditNotas(candidatura.notas || "")
  }

  const handleSave = () => {
    if (!editingCandidatura) return
    updateMutation.mutate({
      id: editingCandidatura.id,
      status: editStatus,
      notas: editNotas,
    })
  }

  // Group by status
  const grouped = {
    aplicada: candidaturas?.filter(c => c.status === "aplicada") || [],
    entrevista: candidaturas?.filter(c => c.status === "entrevista") || [],
    oferta: candidaturas?.filter(c => c.status === "oferta") || [],
    rejeitada: candidaturas?.filter(c => c.status === "rejeitada") || [],
    desistencia: candidaturas?.filter(c => c.status === "desistencia") || [],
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Send className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Minhas Candidaturas</h1>
              <p className="text-sm text-muted-foreground">
                {candidaturas?.length || 0} candidaturas registradas
              </p>
            </div>
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filtrar por status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os status</SelectItem>
              {CANDIDATURA_STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : candidaturas?.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Send className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">Nenhuma candidatura ainda</h3>
              <p className="text-muted-foreground mb-6">
                Explore as vagas e registre suas candidaturas para acompanhar o progresso.
              </p>
              <Button asChild>
                <Link href="/vagas">Ver Vagas</Link>
              </Button>
            </CardContent>
          </Card>
        ) : statusFilter === "all" ? (
          // Kanban-style view when showing all
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Object.entries(grouped).map(([status, items]) => (
              items.length > 0 && (
                <Card key={status}>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center justify-between text-base">
                      <StatusBadge status={status} />
                      <span className="text-sm text-muted-foreground">
                        {items.length}
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {items.map((candidatura) => (
                      <CandidaturaCard
                        key={candidatura.id}
                        candidatura={candidatura}
                        onEdit={() => handleEdit(candidatura)}
                      />
                    ))}
                  </CardContent>
                </Card>
              )
            ))}
          </div>
        ) : (
          // List view when filtered
          <div className="space-y-4">
            {candidaturas?.map((candidatura) => (
              <CandidaturaCard
                key={candidatura.id}
                candidatura={candidatura}
                onEdit={() => handleEdit(candidatura)}
                expanded
              />
            ))}
          </div>
        )}
      </main>

      {/* Edit Dialog */}
      <Dialog 
        open={!!editingCandidatura} 
        onOpenChange={() => setEditingCandidatura(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Candidatura</DialogTitle>
          </DialogHeader>
          
          {editingCandidatura && (
            <div className="py-4 space-y-4">
              <div className="space-y-2">
                <p className="font-medium">{editingCandidatura.vaga?.titulo}</p>
                <p className="text-sm text-muted-foreground">
                  {editingCandidatura.vaga?.empresa}
                </p>
              </div>

              <Separator />

              <div className="space-y-2">
                <label className="text-sm font-medium">Status</label>
                <Select value={editStatus} onValueChange={(v) => setEditStatus(v as CandidaturaStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CANDIDATURA_STATUS_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Notas</label>
                <Textarea
                  value={editNotas}
                  onChange={(e) => setEditNotas(e.target.value)}
                  placeholder="Adicione notas sobre esta candidatura..."
                  rows={4}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditingCandidatura(null)}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function CandidaturaCard({
  candidatura,
  onEdit,
  expanded = false,
}: {
  candidatura: CandidaturaWithVaga
  onEdit: () => void
  expanded?: boolean
}) {
  return (
    <div className={`p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors ${expanded ? "" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <Link
            href={`/vagas/${candidatura.vaga_id}`}
            className="font-medium hover:text-primary line-clamp-1"
          >
            {candidatura.vaga?.titulo || "Vaga não disponível"}
          </Link>
          <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-muted-foreground">
            {candidatura.vaga?.empresa && (
              <span className="flex items-center gap-1">
                <Building2 className="h-3 w-3" />
                {candidatura.vaga.empresa}
              </span>
            )}
            {candidatura.vaga?.localizacao && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {candidatura.vaga.localizacao}
              </span>
            )}
          </div>
        </div>
        
        <Button variant="ghost" size="icon" onClick={onEdit}>
          <Pencil className="h-4 w-4" />
        </Button>
      </div>

      {expanded && (
        <>
          <Separator className="my-3" />
          <div className="flex items-center justify-between text-sm">
            <StatusBadge status={candidatura.status} />
            <span className="text-muted-foreground flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Aplicada {formatRelativeDate(candidatura.data_aplicacao)}
            </span>
          </div>
          {candidatura.notas && (
            <p className="mt-3 text-sm text-muted-foreground">
              {candidatura.notas}
            </p>
          )}
        </>
      )}
    </div>
  )
}
