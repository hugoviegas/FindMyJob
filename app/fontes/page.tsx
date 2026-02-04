"use client"

import { useState, useEffect } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  Globe,
  Loader2,
  Clock,
  Check,
  X,
  RefreshCw,
} from "lucide-react"
import { Navbar } from "@/components/layout/Navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { formatRelativeDate } from "@/lib/utils"
import { getSupabaseClient } from "@/lib/supabase/client"
import type { JobSource } from "@/lib/types"

export default function FontesPage() {
  const [user, setUser] = useState<{ email?: string; nome_completo?: string } | null>(null)
  const [isAuthChecking, setIsAuthChecking] = useState(true)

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

  const { data: sources, isLoading, refetch } = useQuery({
    queryKey: ["job-sources"],
    queryFn: async () => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from("job_sources")
        .select("*")
        .order("nome")
      
      if (error) throw error
      return data as JobSource[]
    },
    enabled: !isAuthChecking,
  })

  const toggleSource = async (source: JobSource) => {
    const supabase = getSupabaseClient()
    await supabase
      .from("job_sources")
      .update({ ativo: !source.ativo })
      .eq("id", source.id)
    
    refetch()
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
      
      <main className="container px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Globe className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Fontes de Vagas</h1>
            <p className="text-sm text-muted-foreground">
              Gerencie os sites de onde as vagas são coletadas
            </p>
          </div>
        </div>

        {/* Info Card */}
        <Card className="mb-6 border-blue-200 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/50">
          <CardContent className="p-4">
            <div className="flex gap-3">
              <RefreshCw className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-blue-900 dark:text-blue-100">
                  Coleta Automática
                </p>
                <p className="text-blue-700 dark:text-blue-300">
                  O scraper Python coleta vagas automaticamente a cada 4 horas das fontes ativas abaixo.
                  Para iniciar a coleta, execute o script Python no seu servidor.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sources List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : sources?.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Globe className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No sources found</h3>
              <p className="text-muted-foreground">
                Run SQL migrations to seed default sources.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {sources?.map((source) => (
              <SourceCard key={source.id} source={source} onToggle={() => toggleSource(source)} refetch={refetch} />
            ))}
          </div>
        )}

        {/* Help Section */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-base">How it works?</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-3">
            <p>
              1. The Python scraper (folder <code className="px-1 py-0.5 rounded bg-muted">python-scraper/</code>) 
              fetches jobs from active sources.
            </p>
            <p>
              2. For each job, Google Gemini AI analyzes compatibility with your profile.
            </p>
            <p>
              3. Jobs are saved to database and appear automatically on dashboard.
            </p>
            <p>
              4. Run <code className="px-1 py-0.5 rounded bg-muted">python main.py</code> to start 
              collecting (runs every 4h automatically).
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

function SourceCard({ source, onToggle, refetch }: { source: JobSource; onToggle: () => void; refetch: () => void }) {
  const [isEditing, setIsEditing] = useState(false)
  const [params, setParams] = useState(JSON.stringify(source.parametros_busca || {}, null, 2))
  const [isSaving, setIsSaving] = useState(false)

  const handleSave = async () => {
    try {
      setIsSaving(true)
      const parsedParams = JSON.parse(params)
      
      const res = await fetch("/api/job-sources", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: source.id,
          parametros_busca: parsedParams,
          api_key: process.env.NEXT_PUBLIC_API_SECRET_KEY || "mesma_chave_do_arquivo_env_do_nextjs" // Fallback for client-side, ideally proxied
        })
      })

      if (!res.ok) throw new Error("Failed to update")
      
      setIsEditing(false)
      refetch()
    } catch (e) {
      alert("Invalid JSON or update failed")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted shrink-0">
              <Globe className="h-6 w-6 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-medium truncate">{source.nome}</h3>
                <Badge variant={source.ativo ? "default" : "secondary"}>
                  {source.ativo ? "Active" : "Inactive"}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {source.tipo.toUpperCase()}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground truncate">
                {source.url_base}
              </p>
              {source.ultima_execucao && (
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Last run: {formatRelativeDate(source.ultima_execucao)}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
             <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                Edit Params
             </Button>
             <Switch
              checked={source.ativo}
              onCheckedChange={onToggle}
            />
          </div>
        </div>

        {/* Search Parameters Display */}
        {source.parametros_busca && Object.keys(source.parametros_busca).length > 0 && (
          <div className="mt-4 pt-4 border-t">
            <p className="text-xs text-muted-foreground mb-2">Search Parameters:</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(source.parametros_busca).map(([key, value]) => (
                <Badge key={key} variant="outline" className="text-xs font-normal">
                  {key}: {Array.isArray(value) ? value.join(", ") : String(value)}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Edit Dialog */}
        {isEditing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <Card className="w-full max-w-lg mx-4">
              <CardHeader>
                <CardTitle>Edit Search Parameters</CardTitle>
              </CardHeader>
              <CardContent>
                <textarea
                  className="w-full h-64 font-mono text-sm p-2 border rounded"
                  value={params}
                  onChange={(e) => setParams(e.target.value)}
                />
                <div className="flex justify-end gap-2 mt-4">
                    <Button variant="outline" onClick={() => setIsEditing(false)}>Cancel</Button>
                    <Button onClick={handleSave} disabled={isSaving}>
                        {isSaving ? "Saving..." : "Save Changes"}
                    </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
