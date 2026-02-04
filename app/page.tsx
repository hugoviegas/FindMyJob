import { redirect } from "next/navigation"
import Link from "next/link"
import { 
  Briefcase, 
  TrendingUp, 
  Send, 
  Eye, 
  Calendar,
  ArrowRight,
  Sparkles
} from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { Navbar } from "@/components/layout/Navbar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { formatRelativeDate, getScoreBgColor } from "@/lib/utils"

async function getStats(userId: string) {
  const supabase = createClient()
  
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [
    vagasNovasHojeResult,
    totalVagasResult,
    candidaturasResult,
    vagasVistasResult,
  ] = await Promise.all([
    supabase
      .from("vagas")
      .select("id", { count: "exact", head: true })
      .eq("ativa", true)
      .gte("data_encontrada", today.toISOString()),
    
    supabase
      .from("vagas")
      .select("id", { count: "exact", head: true })
      .eq("ativa", true),
    
    supabase
      .from("candidaturas")
      .select("status")
      .eq("user_id", userId),
    
    supabase
      .from("vagas_vistas")
      .select("vaga_id")
      .eq("user_id", userId),
  ])

  const candidaturas = candidaturasResult.data || []
  const vagasVistasIds = (vagasVistasResult.data || []).map(v => v.vaga_id)
  
  return {
    vagasNovasHoje: vagasNovasHojeResult.count || 0,
    totalVagas: totalVagasResult.count || 0,
    candidaturasTotal: candidaturas.length,
    candidaturasEntrevista: candidaturas.filter(c => c.status === "entrevista").length,
    candidaturasOferta: candidaturas.filter(c => c.status === "oferta").length,
    vagasNaoVistas: (totalVagasResult.count || 0) - vagasVistasIds.length,
  }
}

async function getTopVagas(userId: string) {
  const supabase = createClient()
  
  const { data: vagas } = await supabase
    .from("vagas")
    .select(`
      id,
      titulo,
      empresa,
      localizacao,
      data_encontrada,
      analise:analises_ia!left(score_compatibilidade)
    `)
    .eq("ativa", true)
    .eq("analise.user_id", userId)
    .order("data_encontrada", { ascending: false })
    .limit(10)

  return (vagas || [])
    .map(v => ({
      ...v,
      analise: Array.isArray(v.analise) ? v.analise[0] : v.analise,
    }))
    .filter(v => v.analise?.score_compatibilidade)
    .sort((a, b) => 
      (b.analise?.score_compatibilidade || 0) - (a.analise?.score_compatibilidade || 0)
    )
    .slice(0, 5)
}

export default async function DashboardPage() {
  const supabase = createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect("/login")
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("id", user.id)
    .single()

  const stats = await getStats(user.id)
  const topVagas = await getTopVagas(user.id)

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <Navbar user={{ email: user.email, nome_completo: profile?.nome_completo }} />
      
      <main className="container px-4 py-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">
            Olá, {profile?.nome_completo?.split(" ")[0] || "Desenvolvedor"} 👋
          </h1>
          <p className="text-muted-foreground">
            Veja suas vagas recomendadas e acompanhe suas candidaturas
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card className="relative overflow-hidden">
            <div className="absolute top-0 right-0 w-20 h-20 bg-blue-500/10 rounded-full -mr-10 -mt-10" />
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Vagas Novas Hoje
              </CardTitle>
              <Calendar className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.vagasNovasHoje}</div>
              <p className="text-xs text-muted-foreground mt-1">
                de {stats.totalVagas} vagas ativas
              </p>
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden">
            <div className="absolute top-0 right-0 w-20 h-20 bg-amber-500/10 rounded-full -mr-10 -mt-10" />
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Não Vistas
              </CardTitle>
              <Eye className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.vagasNaoVistas}</div>
              <p className="text-xs text-muted-foreground mt-1">
                vagas para explorar
              </p>
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden">
            <div className="absolute top-0 right-0 w-20 h-20 bg-green-500/10 rounded-full -mr-10 -mt-10" />
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Candidaturas
              </CardTitle>
              <Send className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.candidaturasTotal}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.candidaturasEntrevista} em entrevista
              </p>
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden">
            <div className="absolute top-0 right-0 w-20 h-20 bg-purple-500/10 rounded-full -mr-10 -mt-10" />
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Ofertas
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.candidaturasOferta}</div>
              <p className="text-xs text-muted-foreground mt-1">
                ofertas recebidas
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Top Matching Jobs */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-yellow-500" />
                  <CardTitle>Melhores Matches</CardTitle>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/vagas">
                    Ver todas
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent>
                {topVagas.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Nenhuma análise de compatibilidade ainda.</p>
                    <p className="text-sm">Configure suas skills no perfil para ver matches!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {topVagas.map((vaga) => {
                      const score = vaga.analise?.score_compatibilidade || 0
                      return (
                        <Link
                          key={vaga.id}
                          href={`/vagas/${vaga.id}`}
                          className="block"
                        >
                          <div className="flex items-center gap-4 p-4 rounded-lg border hover:bg-muted/50 transition-colors">
                            <div className={`flex items-center justify-center w-12 h-12 rounded-full ${getScoreBgColor(score)} text-white font-bold text-sm shrink-0`}>
                              {score}%
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium truncate">{vaga.titulo}</h4>
                              <p className="text-sm text-muted-foreground truncate">
                                {vaga.empresa} • {vaga.localizacao}
                              </p>
                            </div>
                            <span className="text-xs text-muted-foreground shrink-0">
                              {formatRelativeDate(vaga.data_encontrada)}
                            </span>
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Ações Rápidas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button asChild variant="default" className="w-full justify-start">
                  <Link href="/vagas?apenas_nao_vistas=true">
                    <Eye className="mr-2 h-4 w-4" />
                    Ver Vagas Não Vistas
                    {stats.vagasNaoVistas > 0 && (
                      <Badge variant="secondary" className="ml-auto">
                        {stats.vagasNaoVistas}
                      </Badge>
                    )}
                  </Link>
                </Button>
                
                <Button asChild variant="outline" className="w-full justify-start">
                  <Link href="/candidaturas">
                    <Send className="mr-2 h-4 w-4" />
                    Minhas Candidaturas
                  </Link>
                </Button>
                
                <Button asChild variant="outline" className="w-full justify-start">
                  <Link href="/fontes">
                    <Briefcase className="mr-2 h-4 w-4" />
                    Gerenciar Fontes
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Profile Completion */}
            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="text-base">Complete seu Perfil</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground">Progresso</span>
                      <span className="text-sm font-medium">
                        {profile?.skills?.length ? "60%" : "20%"}
                      </span>
                    </div>
                    <Progress value={profile?.skills?.length ? 60 : 20} className="h-2" />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {!profile?.skills?.length 
                      ? "Adicione suas skills para receber matches mais precisos."
                      : "Adicione mais informações para melhorar seus matches."}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
