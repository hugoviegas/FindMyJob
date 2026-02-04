import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

/**
 * GET /api/stats
 * Returns dashboard statistics for the current user
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()

    // Check auth
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Get today's date start
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // Parallel queries for stats
    const [
      vagasNovasHojeResult,
      totalVagasAtivasResult,
      candidaturasResult,
      vagasVistasResult,
    ] = await Promise.all([
      // Vagas encontradas hoje
      supabase
        .from("vagas")
        .select("id", { count: "exact", head: true })
        .eq("ativa", true)
        .gte("data_encontrada", today.toISOString()),
      
      // Total vagas ativas
      supabase
        .from("vagas")
        .select("id", { count: "exact", head: true })
        .eq("ativa", true),
      
      // Candidaturas do usuário por status
      supabase
        .from("candidaturas")
        .select("status")
        .eq("user_id", user.id),
      
      // IDs das vagas vistas
      supabase
        .from("vagas_vistas")
        .select("vaga_id")
        .eq("user_id", user.id),
    ])

    // Calculate stats
    const vagasNovasHoje = vagasNovasHojeResult.count || 0
    const totalVagasAtivas = totalVagasAtivasResult.count || 0
    
    const candidaturas = candidaturasResult.data || []
    const candidaturasTotal = candidaturas.length
    const candidaturasEntrevista = candidaturas.filter(c => c.status === "entrevista").length
    const candidaturasOferta = candidaturas.filter(c => c.status === "oferta").length

    // Vagas não vistas
    const vagasVistasIds = (vagasVistasResult.data || []).map(v => v.vaga_id)
    let vagasNaoVistas = totalVagasAtivas
    
    if (vagasVistasIds.length > 0) {
      // Count vagas not in seen list
      const { count } = await supabase
        .from("vagas")
        .select("id", { count: "exact", head: true })
        .eq("ativa", true)
        .not("id", "in", `(${vagasVistasIds.join(",")})`)
      
      vagasNaoVistas = count || 0
    }

    return NextResponse.json({
      success: true,
      data: {
        vagas_novas_hoje: vagasNovasHoje,
        total_vagas_ativas: totalVagasAtivas,
        candidaturas_total: candidaturasTotal,
        candidaturas_entrevista: candidaturasEntrevista,
        candidaturas_oferta: candidaturasOferta,
        vagas_nao_vistas: vagasNaoVistas,
      },
    })
  } catch (error) {
    console.error("Error fetching stats:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}
