-- ============================================
-- Job Finder AI - Initial Database Schema
-- Run this in Supabase SQL Editor
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLES
-- ============================================

-- Users table (complementar ao auth.users do Supabase)
CREATE TABLE public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  nome_completo TEXT,
  localizacao TEXT DEFAULT 'Dublin, Ireland',
  skills TEXT[] DEFAULT '{}',
  experiencia_anos INTEGER DEFAULT 0,
  preferencias JSONB DEFAULT '{"salario_minimo": 30000, "tipo_contrato": ["Full-time"], "remoto": true}',
  curriculo_resumo TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Fontes de vagas (sites para buscar)
CREATE TABLE public.job_sources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL,
  tipo TEXT CHECK (tipo IN ('api', 'rss', 'html')) NOT NULL,
  url_base TEXT NOT NULL,
  ativo BOOLEAN DEFAULT TRUE,
  parametros_busca JSONB DEFAULT '{}',
  ultima_execucao TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Vagas encontradas
CREATE TABLE public.vagas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  fonte_id UUID REFERENCES public.job_sources(id) ON DELETE SET NULL,
  titulo TEXT NOT NULL,
  empresa TEXT NOT NULL,
  localizacao TEXT,
  tipo_contrato TEXT,
  salario_min DECIMAL,
  salario_max DECIMAL,
  moeda TEXT DEFAULT 'EUR',
  descricao_completa TEXT,
  descricao_resumida TEXT,
  link_original TEXT UNIQUE NOT NULL,
  skills_requeridos TEXT[] DEFAULT '{}',
  data_postagem TIMESTAMP WITH TIME ZONE,
  data_encontrada TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ativa BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Análises de IA das vagas (por usuário)
CREATE TABLE public.analises_ia (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  vaga_id UUID REFERENCES public.vagas(id) ON DELETE CASCADE,
  score_compatibilidade INT CHECK (score_compatibilidade >= 0 AND score_compatibilidade <= 100),
  explicacao_score TEXT,
  skills_match TEXT[] DEFAULT '{}',
  skills_faltantes TEXT[] DEFAULT '{}',
  recomendacao TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, vaga_id)
);

-- Candidaturas do usuário
CREATE TABLE public.candidaturas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  vaga_id UUID REFERENCES public.vagas(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('aplicada', 'entrevista', 'oferta', 'rejeitada', 'desistencia')) DEFAULT 'aplicada',
  data_aplicacao TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notas TEXT,
  feedback_empresa TEXT,
  proxima_etapa TEXT,
  data_proxima_etapa TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, vaga_id)
);

-- Histórico de vagas vistas pelo usuário
CREATE TABLE public.vagas_vistas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  vaga_id UUID REFERENCES public.vagas(id) ON DELETE CASCADE,
  vista_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  descartada BOOLEAN DEFAULT FALSE,
  UNIQUE(user_id, vaga_id)
);

-- Logs de execução do scraper
CREATE TABLE public.scraper_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  fonte_id UUID REFERENCES public.job_sources(id) ON DELETE SET NULL,
  status TEXT CHECK (status IN ('success', 'error', 'partial')) NOT NULL,
  vagas_novas INT DEFAULT 0,
  vagas_atualizadas INT DEFAULT 0,
  erro_mensagem TEXT,
  tempo_execucao_segundos INT,
  executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- INDEXES para performance
-- ============================================
CREATE INDEX idx_vagas_ativa ON public.vagas(ativa);
CREATE INDEX idx_vagas_data_encontrada ON public.vagas(data_encontrada DESC);
CREATE INDEX idx_vagas_empresa ON public.vagas(empresa);
CREATE INDEX idx_analises_user_score ON public.analises_ia(user_id, score_compatibilidade DESC);
CREATE INDEX idx_candidaturas_user_status ON public.candidaturas(user_id, status);
CREATE INDEX idx_vagas_vistas_user ON public.vagas_vistas(user_id, vista_em DESC);
CREATE INDEX idx_job_sources_ativo ON public.job_sources(ativo);

-- ============================================
-- RLS (Row Level Security)
-- ============================================
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analises_ia ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidaturas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vagas_vistas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vagas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scraper_logs ENABLE ROW LEVEL SECURITY;

-- ============================================
-- POLICIES - user_profiles
-- ============================================
CREATE POLICY "Users can view own profile" ON public.user_profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.user_profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.user_profiles
  FOR UPDATE USING (auth.uid() = id);

-- ============================================
-- POLICIES - analises_ia
-- ============================================
CREATE POLICY "Users can view own analyses" ON public.analises_ia
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own analyses" ON public.analises_ia
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============================================
-- POLICIES - candidaturas
-- ============================================
CREATE POLICY "Users can manage own candidaturas" ON public.candidaturas
  FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- POLICIES - vagas_vistas
-- ============================================
CREATE POLICY "Users can manage own vagas_vistas" ON public.vagas_vistas
  FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- POLICIES - vagas (públicas para autenticados)
-- ============================================
CREATE POLICY "Authenticated users can view vagas" ON public.vagas
  FOR SELECT TO authenticated USING (TRUE);

-- Service role pode inserir vagas (para o Python scraper)
CREATE POLICY "Service role can insert vagas" ON public.vagas
  FOR INSERT TO service_role WITH CHECK (TRUE);

CREATE POLICY "Service role can update vagas" ON public.vagas
  FOR UPDATE TO service_role USING (TRUE);

-- ============================================
-- POLICIES - job_sources
-- ============================================
CREATE POLICY "Authenticated users can view sources" ON public.job_sources
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Service role can manage sources" ON public.job_sources
  FOR ALL TO service_role USING (TRUE);

-- ============================================
-- POLICIES - scraper_logs
-- ============================================
CREATE POLICY "Service role can manage logs" ON public.scraper_logs
  FOR ALL TO service_role USING (TRUE);

CREATE POLICY "Authenticated users can view logs" ON public.scraper_logs
  FOR SELECT TO authenticated USING (TRUE);

-- ============================================
-- TRIGGERS - Auto-update updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_profiles_updated_at 
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_candidaturas_updated_at 
  BEFORE UPDATE ON public.candidaturas
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_job_sources_updated_at 
  BEFORE UPDATE ON public.job_sources
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- FUNCTION - Criar perfil automaticamente após signup
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger que cria perfil quando usuário se registra
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
