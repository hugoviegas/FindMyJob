import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"

/**
 * GET /api/job-sources
 * Returns list of active job sources for the Python scraper
 */
export async function GET() {
  try {
    const supabase = createAdminClient()
    
    const { data: sources, error } = await supabase
      .from("job_sources")
      .select("id, nome, tipo, url_base, parametros_busca")
      .eq("ativo", true)
      .order("nome")

    if (error) {
      console.error("Error fetching job sources:", error)
      return NextResponse.json(
        { success: false, error: "Failed to fetch job sources" },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      sources: sources || [],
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
 * PUT /api/job-sources
 * Updates a job source (admin only/secret key)
 */
export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const { id, parametros_busca, api_key } = body

    const supabase = createAdminClient()
    
    // Check for API key (scraper)
    const isApiKeyValid = api_key === process.env.API_SECRET_KEY
    
    // Check for authenticated session (UI)
    let isSessionValid = false
    if (!isApiKeyValid) {
      // We need a non-admin client to check the actual user session from cookies
      const { createClient } = await import("@/lib/supabase/server")
      const clientSupabase = createClient()
      const { data: { session } } = await clientSupabase.auth.getSession()
      isSessionValid = !!session
    }

    if (!isApiKeyValid && !isSessionValid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { error } = await supabase
      .from("job_sources")
      .update({ parametros_busca, updated_at: new Date().toISOString() })
      .eq("id", id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Update error:", error)
    return NextResponse.json({ success: false, error: "Failed to update source" }, { status: 500 })
  }
}
