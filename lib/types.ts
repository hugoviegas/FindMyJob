// ============================================
// TypeScript Types for Job Finder AI
// ============================================

// Database Row Types
export interface UserProfile {
  id: string
  email: string
  nome_completo: string | null
  localizacao: string | null
  skills: string[]
  experiencia_anos: number
  preferencias: UserPreferences
  curriculo_resumo: string | null
  created_at: string
  updated_at: string
}

export interface UserPreferences {
  salario_minimo?: number
  tipo_contrato?: string[]
  remoto?: boolean
  keywords?: string[]
}

export interface JobSource {
  id: string
  nome: string
  tipo: 'api' | 'rss' | 'html'
  url_base: string
  ativo: boolean
  parametros_busca: Record<string, unknown>
  ultima_execucao: string | null
  created_at: string
  updated_at: string
}

export interface Vaga {
  id: string
  fonte_id: string | null
  titulo: string
  empresa: string
  localizacao: string | null
  tipo_contrato: string | null
  salario_min: number | null
  salario_max: number | null
  moeda: string
  descricao_completa: string | null
  descricao_resumida: string | null
  link_original: string
  skills_requeridos: string[]
  data_postagem: string | null
  data_encontrada: string
  ativa: boolean
  created_at: string
}

export interface AnaliseIA {
  id: string
  user_id: string
  vaga_id: string
  score_compatibilidade: number
  explicacao_score: string | null
  skills_match: string[]
  skills_faltantes: string[]
  recomendacao: string | null
  created_at: string
}

export type CandidaturaStatus = 'aplicada' | 'entrevista' | 'oferta' | 'rejeitada' | 'desistencia'

export interface Candidatura {
  id: string
  user_id: string
  vaga_id: string
  status: CandidaturaStatus
  data_aplicacao: string
  notas: string | null
  feedback_empresa: string | null
  proxima_etapa: string | null
  data_proxima_etapa: string | null
  created_at: string
  updated_at: string
}

export interface VagaVista {
  id: string
  user_id: string
  vaga_id: string
  vista_em: string
  descartada: boolean
}

export interface ScraperLog {
  id: string
  fonte_id: string | null
  status: 'success' | 'error' | 'partial'
  vagas_novas: number
  vagas_atualizadas: number
  erro_mensagem: string | null
  tempo_execucao_segundos: number | null
  executed_at: string
}

// ============================================
// Extended Types (with relations)
// ============================================

export interface VagaWithAnalise extends Vaga {
  analise?: AnaliseIA | null
  fonte?: JobSource | null
  vista?: VagaVista | null
  candidatura?: Candidatura | null
}

export interface CandidaturaWithVaga extends Candidatura {
  vaga: Vaga
}

// ============================================
// API Request/Response Types
// ============================================

export interface ImportJobsRequest {
  api_key: string
  fonte_id: string
  vagas: ImportJobData[]
}

export interface ImportJobData {
  titulo: string
  empresa: string
  localizacao?: string
  tipo_contrato?: string
  salario_min?: number
  salario_max?: number
  moeda?: string
  descricao_completa?: string
  descricao_resumida?: string
  link_original: string
  skills_requeridos?: string[]
  data_postagem?: string
  score_compatibilidade?: number
  explicacao_score?: string
  skills_match?: string[]
  skills_faltantes?: string[]
}

export interface ImportJobsResponse {
  success: boolean
  vagas_inseridas: number
  vagas_duplicadas: number
  erros: string[]
}

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

// ============================================
// Filter Types
// ============================================

export interface VagaFilters {
  localizacao?: string
  score_minimo?: number
  skills?: string[]
  tipo_contrato?: string
  empresa?: string
  apenas_nao_vistas?: boolean
  apenas_ativas?: boolean
  ordenar_por?: 'score' | 'data' | 'salario'
  ordem?: 'asc' | 'desc'
  page?: number
  limit?: number
}

// ============================================
// Dashboard Stats
// ============================================

export interface DashboardStats {
  vagas_novas_hoje: number
  total_vagas_ativas: number
  candidaturas_total: number
  candidaturas_entrevista: number
  candidaturas_oferta: number
  vagas_nao_vistas: number
}
