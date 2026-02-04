import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { z } from "zod"
import type { CandidaturaStatus } from "@/lib/types"

const createCandidaturaSchema = z.object({
  vaga_id: z.string().uuid(),
  notas: z.string().optional(),
})

const updateCandidaturaSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["aplicada", "entrevista", "oferta", "rejeitada", "desistencia"]).optional(),
  notas: z.string().optional(),
  feedback_empresa: z.string().optional(),
  proxima_etapa: z.string().optional(),
  data_proxima_etapa: z.string().optional(),
})

/**
 * GET /api/candidaturas
 * Returns user's job applications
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
    const status = searchParams.get("status") as CandidaturaStatus | null

    let query = supabase
      .from("candidaturas")
      .select(`
        *,
        vaga:vagas(
          id,
          titulo,
          empresa,
          localizacao,
          link_original,
          tipo_contrato
        )
      `)
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })

    if (status) {
      query = query.eq("status", status)
    }

    const { data: candidaturas, error } = await query

    if (error) {
      console.error("Error fetching candidaturas:", error)
      return NextResponse.json(
        { success: false, error: "Failed to fetch candidaturas" },
        { status: 500 }
      )
    }

    // Transform nested arrays
    const transformed = (candidaturas || []).map((c) => ({
      ...c,
      vaga: Array.isArray(c.vaga) ? c.vaga[0] : c.vaga,
    }))

    return NextResponse.json({
      success: true,
      data: transformed,
    })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}

/**
 * POST /api/candidaturas
 * Create a new job application
 */
export async function POST(request: NextRequest) {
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

    const body = await request.json()
    const validation = createCandidaturaSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: "Invalid request body", details: validation.error.errors },
        { status: 400 }
      )
    }

    const { vaga_id, notas } = validation.data

    // Check if candidatura already exists
    const { data: existing } = await supabase
      .from("candidaturas")
      .select("id")
      .eq("user_id", user.id)
      .eq("vaga_id", vaga_id)
      .single()

    if (existing) {
      return NextResponse.json(
        { success: false, error: "Você já se candidatou a esta vaga" },
        { status: 409 }
      )
    }

    // Create candidatura
    const { data: candidatura, error } = await supabase
      .from("candidaturas")
      .insert({
        user_id: user.id,
        vaga_id,
        notas,
        status: "aplicada",
        data_aplicacao: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating candidatura:", error)
      return NextResponse.json(
        { success: false, error: "Failed to create candidatura" },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: candidatura,
    })
  } catch (error) {
    console.error("Error creating candidatura:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/candidaturas
 * Update an existing job application
 */
export async function PATCH(request: NextRequest) {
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

    const body = await request.json()
    const validation = updateCandidaturaSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: "Invalid request body", details: validation.error.errors },
        { status: 400 }
      )
    }

    const { id, ...updateData } = validation.data

    // Update candidatura (RLS ensures user can only update their own)
    const { data: candidatura, error } = await supabase
      .from("candidaturas")
      .update(updateData)
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single()

    if (error) {
      console.error("Error updating candidatura:", error)
      return NextResponse.json(
        { success: false, error: "Failed to update candidatura" },
        { status: 500 }
      )
    }

    if (!candidatura) {
      return NextResponse.json(
        { success: false, error: "Candidatura not found" },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: candidatura,
    })
  } catch (error) {
    console.error("Error updating candidatura:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}
