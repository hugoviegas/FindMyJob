"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { 
  ArrowLeft, 
  Building2, 
  MapPin, 
  Clock, 
  DollarSign,
  ExternalLink,
  Send,
  Check,
  X,
  Loader2,
  Sparkles,
  AlertCircle
} from "lucide-react"
import { Navbar } from "@/components/layout/Navbar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useToast } from "@/components/ui/use-toast"
import { 
  formatDate, 
  formatSalary, 
  getScoreBgColor, 
  getScoreColor,
  extractDomain
} from "@/lib/utils"
import { getSupabaseClient } from "@/lib/supabase/client"
import type { VagaWithAnalise } from "@/lib/types"

export default function VagaDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const queryClient = useQueryClient()
  
  const [user, setUser] = useState<{ email?: string; nome_completo?: string } | null>(null)
  const [isAuthChecking, setIsAuthChecking] = useState(true)
  const [showApplyDialog, setShowApplyDialog] = useState(false)
  const [notes, setNotes] = useState("")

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

  const { data: vaga, isLoading, error } = useQuery({
    queryKey: ["vaga", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/vagas/${params.id}`)
      if (!res.ok) throw new Error("Failed to fetch vaga")
      const json = await res.json()
      return json.data as VagaWithAnalise
    },
    enabled: !isAuthChecking && !!params.id,
  })

  const applyMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/candidaturas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vaga_id: params.id,
          notas: notes,
        }),
      })
      
      if (!res.ok) {
        const json = await res.json()
        throw new Error(json.error || "Failed to apply")
      }
      
      return res.json()
    },
    onSuccess: () => {
      toast({
        variant: "success",
        title: "Candidatura registrada!",
        description: "Sua candidatura foi salva com sucesso.",
      })
      setShowApplyDialog(false)
      queryClient.invalidateQueries({ queryKey: ["vaga", params.id] })
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Erro ao aplicar",
        description: error.message,
      })
    },
  })

  if (isAuthChecking || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error || !vaga) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} />
        <main className="container px-4 py-8">
          <div className="text-center py-12">
            <AlertCircle className="h-12 w-12 mx-auto text-destructive mb-4" />
            <h1 className="text-2xl font-bold mb-2">Vaga não encontrada</h1>
            <p className="text-muted-foreground mb-6">
              A vaga solicitada não existe ou foi removida.
            </p>
            <Button asChild>
              <Link href="/vagas">Voltar para lista</Link>
            </Button>
          </div>
        </main>
      </div>
    )
  }

  const score = vaga.analise?.score_compatibilidade
  const hasApplied = !!vaga.candidatura

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <Navbar user={user} />
      
      <main className="container px-4 py-8 max-w-4xl">
        {/* Back Button */}
        <Button
          variant="ghost"
          asChild
          className="mb-6 -ml-2"
        >
          <Link href="/vagas">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar para vagas
          </Link>
        </Button>

        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4 mb-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-2">{vaga.titulo}</h1>
              <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  <span className="font-medium text-foreground">{vaga.empresa}</span>
                </div>
                {vaga.localizacao && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    <span>{vaga.localizacao}</span>
                  </div>
                )}
                {vaga.tipo_contrato && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    <span>{vaga.tipo_contrato}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Score Badge */}
            {score !== undefined && (
              <div className="flex flex-col items-center shrink-0">
                <div className={`flex items-center justify-center w-20 h-20 rounded-full ${getScoreBgColor(score)} text-white`}>
                  <span className="text-2xl font-bold">{score}%</span>
                </div>
                <span className="text-sm text-muted-foreground mt-2">Compatibilidade</span>
              </div>
            )}
          </div>

          {/* Salary */}
          {(vaga.salario_min || vaga.salario_max) && (
            <div className="flex items-center gap-2 text-lg font-medium text-green-600 dark:text-green-400">
              <DollarSign className="h-5 w-5" />
              <span>{formatSalary(vaga.salario_min, vaga.salario_max, vaga.moeda)}</span>
            </div>
          )}

          {/* Meta */}
          <p className="text-sm text-muted-foreground mt-4">
            Publicada em {formatDate(vaga.data_postagem || vaga.data_encontrada)}
            {vaga.fonte && ` • Fonte: ${vaga.fonte.nome}`}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          {/* Main Content */}
          <div className="space-y-6">
            {/* AI Summary */}
            {vaga.descricao_resumida && (
              <Card className="border-primary/20 bg-primary/5">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Sparkles className="h-5 w-5 text-primary" />
                    Resumo da IA
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground leading-relaxed">
                    {vaga.descricao_resumida}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Skills */}
            {vaga.skills_requeridos && vaga.skills_requeridos.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Skills Requeridas</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {vaga.skills_requeridos.map((skill) => {
                      const isMatch = vaga.analise?.skills_match?.includes(skill)
                      const isMissing = vaga.analise?.skills_faltantes?.includes(skill)
                      
                      return (
                        <Badge
                          key={skill}
                          variant={isMatch ? "success" : isMissing ? "destructive" : "secondary"}
                          className="text-sm py-1 px-3"
                        >
                          {isMatch && <Check className="mr-1 h-3 w-3" />}
                          {isMissing && <X className="mr-1 h-3 w-3" />}
                          {skill}
                        </Badge>
                      )
                    })}
                  </div>

                  {vaga.analise?.skills_faltantes && vaga.analise.skills_faltantes.length > 0 && (
                    <p className="text-sm text-muted-foreground mt-4">
                      💡 Skills que você pode desenvolver: {vaga.analise.skills_faltantes.join(", ")}
                    </p>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Full Description */}
            {vaga.descricao_completa && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Descrição Completa</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <pre className="whitespace-pre-wrap font-sans text-sm text-muted-foreground leading-relaxed">
                      {vaga.descricao_completa}
                    </pre>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Actions */}
            <Card>
              <CardContent className="p-4 space-y-3">
                {hasApplied ? (
                  <div className="text-center py-4">
                    <div className="flex items-center justify-center w-12 h-12 rounded-full bg-green-100 dark:bg-green-900 mx-auto mb-3">
                      <Check className="h-6 w-6 text-green-600" />
                    </div>
                    <p className="font-medium">Você já se candidatou</p>
                    <p className="text-sm text-muted-foreground">
                      Status: {vaga.candidatura?.status}
                    </p>
                    <Button asChild variant="link" className="mt-2">
                      <Link href="/candidaturas">Ver candidaturas</Link>
                    </Button>
                  </div>
                ) : (
                  <Dialog open={showApplyDialog} onOpenChange={setShowApplyDialog}>
                    <DialogTrigger asChild>
                      <Button className="w-full" size="lg">
                        <Send className="mr-2 h-4 w-4" />
                        Registrar Candidatura
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Registrar Candidatura</DialogTitle>
                      </DialogHeader>
                      <div className="py-4">
                        <p className="text-sm text-muted-foreground mb-4">
                          Registre que você se candidatou a esta vaga para acompanhar o progresso.
                        </p>
                        <Textarea
                          placeholder="Notas pessoais (opcional)..."
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          rows={3}
                        />
                      </div>
                      <DialogFooter>
                        <Button
                          variant="outline"
                          onClick={() => setShowApplyDialog(false)}
                        >
                          Cancelar
                        </Button>
                        <Button
                          onClick={() => applyMutation.mutate()}
                          disabled={applyMutation.isPending}
                        >
                          {applyMutation.isPending ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Salvando...
                            </>
                          ) : (
                            "Confirmar"
                          )}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}

                <Separator />

                <a
                  href={vaga.link_original}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <Button variant="outline" className="w-full">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Ver no {extractDomain(vaga.link_original)}
                  </Button>
                </a>
              </CardContent>
            </Card>

            {/* AI Analysis */}
            {score !== undefined && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="h-4 w-4 text-yellow-500" />
                    Análise de Compatibilidade
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm">Score</span>
                      <span className={`font-bold ${getScoreColor(score)}`}>
                        {score}%
                      </span>
                    </div>
                    <Progress
                      value={score}
                      className="h-3"
                      indicatorClassName={getScoreBgColor(score)}
                    />
                  </div>

                  {vaga.analise?.explicacao_score && (
                    <p className="text-sm text-muted-foreground">
                      {vaga.analise.explicacao_score}
                    </p>
                  )}

                  {vaga.analise?.recomendacao && (
                    <div className="p-3 rounded-lg bg-muted">
                      <p className="text-sm font-medium mb-1">💡 Recomendação</p>
                      <p className="text-sm text-muted-foreground">
                        {vaga.analise.recomendacao}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
