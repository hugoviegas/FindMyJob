import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "@/lib/constants"
import type { VagaFilters, VagaWithAnalise } from "@/lib/types"

/**
 * GET /api/vagas
 * Returns paginated list of jobs with optional AI analysis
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

    // Parse query params
    const { searchParams } = new URL(request.url)
    const filters: VagaFilters = {
      localizacao: searchParams.get("localizacao") || undefined,
      score_minimo: searchParams.get("score_minimo")
        ? parseInt(searchParams.get("score_minimo")!)
        : undefined,
      tipo_contrato: searchParams.get("tipo_contrato") || undefined,
      empresa: searchParams.get("empresa") || undefined,
      apenas_nao_vistas: searchParams.get("apenas_nao_vistas") === "true",
      apenas_ativas: searchParams.get("apenas_ativas") !== "false",
      ordenar_por: (searchParams.get("ordenar_por") as VagaFilters["ordenar_por"]) || "score",
      ordem: (searchParams.get("ordem") as VagaFilters["ordem"]) || "desc",
      page: parseInt(searchParams.get("page") || "1"),
      limit: Math.min(
        parseInt(searchParams.get("limit") || String(DEFAULT_PAGE_SIZE)),
        MAX_PAGE_SIZE
      ),
    }

    // Skills filter (comma-separated)
    const skillsParam = searchParams.get("skills")
    if (skillsParam) {
      filters.skills = skillsParam.split(",").map((s) => s.trim())
    }

    // Build query
    let query = supabase
      .from("vagas")
      .select(`
        *,
        fonte:job_sources(id, nome),
        analise:analises_ia(
          score_compatibilidade,
          explicacao_score,
          skills_match,
          skills_faltantes
        ),
        vista:vagas_vistas(vista_em, descartada),
        candidatura:candidaturas(id, status)
      `, { count: "exact" })

    // Apply filters
    if (filters.apenas_ativas) {
      query = query.eq("ativa", true)
    }

    if (filters.localizacao) {
      query = query.ilike("localizacao", `%${filters.localizacao}%`)
    }

    if (filters.tipo_contrato) {
      query = query.eq("tipo_contrato", filters.tipo_contrato)
    }

    if (filters.empresa) {
      query = query.ilike("empresa", `%${filters.empresa}%`)
    }

    if (filters.skills && filters.skills.length > 0) {
      query = query.overlaps("skills_requeridos", filters.skills)
    }

    // Ordering
    switch (filters.ordenar_por) {
      case "score":
         // Sorting by joined table column is tricky in library. 
         // For now, if sorting by score, we rely on client-side or fallback to date if issue persists.
         // But let's try the correct foreignTable syntax:
         query = query.order("score_compatibilidade", {
           foreignTable: "analise",
           ascending: filters.ordem === "asc",
           nullsFirst: false
         })
        break
      case "data":
        query = query.order("data_postagem", { ascending: filters.ordem === "asc", nullsFirst: false })
        break
      case "salario":
        query = query.order("salario_max", {
          ascending: filters.ordem === "asc",
          nullsFirst: true,
        })
        break
      default:
        query = query.order("data_encontrada", { ascending: false })
    }

    // Pagination
    const offset = ((filters.page || 1) - 1) * (filters.limit || DEFAULT_PAGE_SIZE)
    query = query.range(offset, offset + (filters.limit || DEFAULT_PAGE_SIZE) - 1)

    const { data: vagas, count, error } = await query

    if (error) {
      console.error("Error fetching vagas:", error)
      return NextResponse.json(
        { success: false, error: "Failed to fetch vagas" },
        { status: 500 }
      )
    }

    // Transform to flat structure
    const transformedVagas: VagaWithAnalise[] = (vagas || []).map((v) => {
      const { analise, fonte, vista, candidatura, ...vaga } = v
      return {
        ...vaga,
        analise: Array.isArray(analise) ? analise[0] : analise,
        fonte: Array.isArray(fonte) ? fonte[0] : fonte,
        vista: Array.isArray(vista) ? vista[0] : vista,
        candidatura: Array.isArray(candidatura) ? candidatura[0] : candidatura,
      }
    })

    // Filter by score (post-query since we need analise)
    let filteredVagas = transformedVagas
    if (filters.score_minimo) {
      filteredVagas = filteredVagas.filter(
        (v) =>
          v.analise?.score_compatibilidade &&
          v.analise.score_compatibilidade >= filters.score_minimo!
      )
    }

    // Filter unseen (post-query)
    if (filters.apenas_nao_vistas) {
      filteredVagas = filteredVagas.filter((v) => !v.vista)
    }

    return NextResponse.json({
      success: true,
      data: {
        vagas: filteredVagas,
        pagination: {
          page: filters.page || 1,
          limit: filters.limit || DEFAULT_PAGE_SIZE,
          total: count || 0,
          totalPages: Math.ceil((count || 0) / (filters.limit || DEFAULT_PAGE_SIZE)),
        },
      },
    })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}
