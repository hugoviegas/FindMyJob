// ============================================
// Application Constants
// ============================================

export const APP_NAME = 'Job Finder AI'
export const APP_DESCRIPTION = 'Sistema inteligente de busca de vagas com análise de compatibilidade via IA'

// Pagination
export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 100

// Score thresholds
export const SCORE_EXCELLENT = 80
export const SCORE_GOOD = 60
export const SCORE_FAIR = 40

// Status options for candidaturas
export const CANDIDATURA_STATUS_OPTIONS = [
  { value: 'aplicada', label: 'Applied' },
  { value: 'entrevista', label: 'Interview' },
  { value: 'oferta', label: 'Offer Received' },
  { value: 'rejeitada', label: 'Rejected' },
  { value: 'desistencia', label: 'Withdrawn' },
] as const

// Contract types
export const TIPO_CONTRATO_OPTIONS = [
  { value: 'Full-time', label: 'Full-time' },
  { value: 'Part-time', label: 'Part-time' },
  { value: 'Contract', label: 'Contract' },
  { value: 'Internship', label: 'Internship' },
  { value: 'Temporary', label: 'Temporary' },
] as const

// Common skills for filtering
export const COMMON_SKILLS = [
  'JavaScript',
  'TypeScript',
  'React',
  'Next.js',
  'Node.js',
  'Python',
  'Java',
  'C#',
  '.NET',
  'SQL',
  'PostgreSQL',
  'MongoDB',
  'AWS',
  'Azure',
  'Docker',
  'Kubernetes',
  'Git',
  'REST API',
  'GraphQL',
  'HTML',
  'CSS',
  'Tailwind',
  'Vue.js',
  'Angular',
  'PHP',
  'Laravel',
  'Ruby',
  'Go',
  'Rust',
] as const

// Navigation items
export const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: 'LayoutDashboard' },
  { href: '/vagas', label: 'Jobs', icon: 'Briefcase' },
  { href: '/candidaturas', label: 'Applications', icon: 'Send' },
  { href: '/fontes', label: 'Sources', icon: 'Globe' },
] as const

// Source types
export const SOURCE_TYPE_OPTIONS = [
  { value: 'html', label: 'HTML Scraping' },
  { value: 'api', label: 'API' },
  { value: 'rss', label: 'RSS Feed' },
] as const

// Currency options
export const CURRENCY_OPTIONS = [
  { value: 'EUR', label: '€ Euro', symbol: '€' },
  { value: 'USD', label: '$ Dollar', symbol: '$' },
  { value: 'GBP', label: '£ Pound', symbol: '£' },
  { value: 'BRL', label: 'R$ Real', symbol: 'R$' },
] as const

// Locations for filtering (Ireland focused)
// Keeping values as they are often used in matching, but labels can be anything.
export const LOCATION_OPTIONS = [
  { value: 'Dublin', label: 'Dublin' },
  { value: 'Cork', label: 'Cork' },
  { value: 'Galway', label: 'Galway' },
  { value: 'Limerick', label: 'Limerick' },
  { value: 'Remote', label: 'Remote' },
  { value: 'Hybrid', label: 'Hybrid' },
] as const
