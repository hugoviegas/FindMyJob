import { NextRequest, NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { z } from "zod"
import type { ImportJobData, ImportJobsResponse } from "@/lib/types"

// Validation schema for import request
const importJobSchema = z.object({
  titulo: z.string().min(1),
  empresa: z.string().min(1),
  localizacao: z.string().optional(),
  tipo_contrato: z.string().optional(),
  salario_min: z.number().nullable().optional(),
  salario_max: z.number().nullable().optional(),
  moeda: z.string().default("EUR"),
  descricao_completa: z.string().optional(),
  descricao_resumida: z.string().optional(),
  link_original: z.string().url(),
  skills_requeridos: z.array(z.string()).optional(),
  data_postagem: z.string().optional(),
  score_compatibilidade: z.number().min(0).max(100).optional(),
  explicacao_score: z.string().optional(),
  skills_match: z.array(z.string()).optional(),
  skills_faltantes: z.array(z.string()).optional(),
})

const importRequestSchema = z.object({
  api_key: z.string(),
  fonte_id: z.string().uuid(),
  user_id: z.string().uuid().optional(), // Optional: for storing IA analysis
  vagas: z.array(importJobSchema),
})

/**
 * POST /api/import-jobs
 * Receives jobs from the Python scraper
 */
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json()

    // Validate API key
    const apiKey = process.env.API_SECRET_KEY
    if (!apiKey || body.api_key !== apiKey) {
      return NextResponse.json(
        { success: false, error: "Invalid API key" },
        { status: 401 }
      )
    }

    // Validate request body
    const validationResult = importRequestSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request body",
          details: validationResult.error.errors,
        },
        { status: 400 }
      )
    }

    const { fonte_id, user_id, vagas } = validationResult.data
    const supabase = createAdminClient()

    let vagasInseridas = 0
    let vagasDuplicadas = 0
    const erros: string[] = []

    // Process each vaga
    for (const vagaData of vagas) {
      try {
        // Check if vaga already exists (by link_original)
        const { data: existingVaga } = await supabase
          .from("vagas")
          .select("id")
          .eq("link_original", vagaData.link_original)
          .single()

        if (existingVaga) {
          vagasDuplicadas++
          continue
        }

        // Insert new vaga
        const { data: newVaga, error: insertError } = await supabase
          .from("vagas")
          .insert({
            fonte_id,
            titulo: vagaData.titulo,
            empresa: vagaData.empresa,
            localizacao: vagaData.localizacao,
            tipo_contrato: vagaData.tipo_contrato,
            salario_min: vagaData.salario_min,
            salario_max: vagaData.salario_max,
            moeda: vagaData.moeda,
            descricao_completa: vagaData.descricao_completa,
            descricao_resumida: vagaData.descricao_resumida,
            link_original: vagaData.link_original,
            skills_requeridos: vagaData.skills_requeridos || [],
            data_postagem: vagaData.data_postagem,
            ativa: true,
          })
          .select("id")
          .single()

        if (insertError) {
          erros.push(`Failed to insert vaga "${vagaData.titulo}": ${insertError.message}`)
          continue
        }

        vagasInseridas++

        // If there's AI analysis data and a user_id, insert it
        if (
          user_id &&
          newVaga &&
          vagaData.score_compatibilidade !== undefined
        ) {
          const { error: analysisError } = await supabase
            .from("analises_ia")
            .insert({
              user_id,
              vaga_id: newVaga.id,
              score_compatibilidade: vagaData.score_compatibilidade,
              explicacao_score: vagaData.explicacao_score,
              skills_match: vagaData.skills_match || [],
              skills_faltantes: vagaData.skills_faltantes || [],
            })

          if (analysisError) {
            console.error("Failed to insert analysis:", analysisError)
            // Don't fail the whole operation for analysis errors
          }
        }
      } catch (vagaError) {
        const msg = vagaError instanceof Error ? vagaError.message : "Unknown error"
        erros.push(`Error processing vaga "${vagaData.titulo}": ${msg}`)
      }
    }

    // Update job source last execution time
    await supabase
      .from("job_sources")
      .update({ ultima_execucao: new Date().toISOString() })
      .eq("id", fonte_id)

    // Log the scraper execution
    await supabase.from("scraper_logs").insert({
      fonte_id,
      status: erros.length > 0 ? "partial" : "success",
      vagas_novas: vagasInseridas,
      vagas_atualizadas: 0,
      erro_mensagem: erros.length > 0 ? erros.join("; ") : null,
    })

    const response: ImportJobsResponse = {
      success: true,
      vagas_inseridas: vagasInseridas,
      vagas_duplicadas: vagasDuplicadas,
      erros,
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error("Error importing jobs:", error)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}
