-- ============================================
-- Job Finder AI - Seed Data
-- Run this AFTER the migration
-- ============================================

-- Inserir fontes de vagas padrão
INSERT INTO public.job_sources (nome, tipo, url_base, ativo, parametros_busca) VALUES
  (
    'Indeed Ireland', 
    'html', 
    'https://ie.indeed.com', 
    TRUE, 
    '{"keywords": ["junior developer", "software engineer", "frontend developer", "backend developer"], "location": "Dublin"}'
  ),
  (
    'LinkedIn Jobs', 
    'html', 
    'https://www.linkedin.com/jobs', 
    TRUE, 
    '{"keywords": ["junior software engineer", "graduate developer", "entry level developer"], "location": "Dublin, Ireland"}'
  ),
  (
    'IrishJobs', 
    'html', 
    'https://www.irishjobs.ie', 
    TRUE, 
    '{"keywords": ["developer", "software"], "location": "Dublin"}'
  ),
  (
    'Jobs.ie', 
    'html', 
    'https://www.jobs.ie', 
    TRUE, 
    '{"keywords": ["software developer", "web developer"], "location": "Dublin"}'
  ),
  (
    'Remote OK', 
    'api', 
    'https://remoteok.com/api', 
    TRUE, 
    '{"tags": ["dev", "javascript", "react", "node"]}'
  );
