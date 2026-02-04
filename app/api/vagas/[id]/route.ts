import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { z } from "zod"

const markSeenSchema = z.object({
  descartada: z.boolean().optional(),
})

interface RouteParams {
  params: { id: string }
}

/**
 * GET /api/vagas/[id]
 * Returns a single job with full details and AI analysis
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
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

    const { id } = params

    // Fetch vaga with related data
    const { data: vaga, error } = await supabase
      .from("vagas")
      .select(`
        *,
        fonte:job_sources(id, nome, url_base),
        analise:analises_ia!left(
          score_compatibilidade,
          explicacao_score,
          skills_match,
          skills_faltantes,
          recomendacao
        ),
        candidatura:candidaturas!left(id, status, notas, data_aplicacao)
      `)
      .eq("id", id)
      .eq("analise.user_id", user.id)
      .eq("candidatura.user_id", user.id)
      .single()

    if (error || !vaga) {
      return NextResponse.json(
        { success: false, error: "Vaga not found" },
        { status: 404 }
      )
    }

    // Mark as seen (upsert)
    await supabase
      .from("vagas_vistas")
      .upsert(
        {
          user_id: user.id,
          vaga_id: id,
          vista_em: new Date().toISOString(),
        },
        { onConflict: "user_id,vaga_id" }
      )

    // Transform to flat structure
    const { analise, fonte, candidatura, ...vagaData } = vaga
    const transformedVaga = {
      ...vagaData,
      analise: Array.isArray(analise) ? analise[0] : analise,
      fonte: Array.isArray(fonte) ? fonte[0] : fonte,
      candidatura: Array.isArray(candidatura) ? candidatura[0] : candidatura,
    }

    return NextResponse.json({
      success: true,
      data: transformedVaga,
    })
  } catch (error) {
    console.error("Error fetching vaga:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/vagas/[id]
 * Mark vaga as seen or discarded
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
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

    const { id } = params
    const body = await request.json()

    const validation = markSeenSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: "Invalid request body" },
        { status: 400 }
      )
    }

    const { descartada } = validation.data

    // Upsert vaga_vista record
    const { error } = await supabase
      .from("vagas_vistas")
      .upsert(
        {
          user_id: user.id,
          vaga_id: id,
          vista_em: new Date().toISOString(),
          descartada: descartada || false,
        },
        { onConflict: "user_id,vaga_id" }
      )

    if (error) {
      console.error("Error updating vaga vista:", error)
      return NextResponse.json(
        { success: false, error: "Failed to update vaga" },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating vaga:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}
