import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

/**
 * Merge Tailwind CSS classes with clsx
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format a date string to a human readable format
 */
export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'Data não informada'
  try {
    return format(parseISO(dateString), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })
  } catch {
    return 'Data inválida'
  }
}

/**
 * Format a date to relative time (e.g., "há 2 dias")
 */
export function formatRelativeDate(dateString: string | null | undefined): string {
  if (!dateString) return 'Data não informada'
  try {
    return formatDistanceToNow(parseISO(dateString), { 
      addSuffix: true,
      locale: ptBR 
    })
  } catch {
    return 'Data inválida'
  }
}

/**
 * Format salary range
 */
export function formatSalary(
  min: number | null | undefined, 
  max: number | null | undefined, 
  moeda: string = 'EUR'
): string {
  const formatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: moeda,
    maximumFractionDigits: 0,
  })

  if (min && max) {
    return `${formatter.format(min)} - ${formatter.format(max)}`
  }
  if (min) {
    return `A partir de ${formatter.format(min)}`
  }
  if (max) {
    return `Até ${formatter.format(max)}`
  }
  return 'Salário não informado'
}

/**
 * Get score color based on compatibility score
 */
export function getScoreColor(score: number): string {
  if (score >= 80) return 'text-green-500'
  if (score >= 60) return 'text-yellow-500'
  if (score >= 40) return 'text-orange-500'
  return 'text-red-500'
}

/**
 * Get score background color
 */
export function getScoreBgColor(score: number): string {
  if (score >= 80) return 'bg-green-500'
  if (score >= 60) return 'bg-yellow-500'
  if (score >= 40) return 'bg-orange-500'
  return 'bg-red-500'
}

/**
 * Get status color for candidatura
 */
export function getStatusColor(status: string): {
  bg: string
  text: string
  border: string
} {
  switch (status) {
    case 'aplicada':
      return { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-200' }
    case 'entrevista':
      return { bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-200' }
    case 'oferta':
      return { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-200' }
    case 'rejeitada':
      return { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-200' }
    case 'desistencia':
      return { bg: 'bg-gray-100', text: 'text-gray-800', border: 'border-gray-200' }
    default:
      return { bg: 'bg-gray-100', text: 'text-gray-800', border: 'border-gray-200' }
  }
}

/**
 * Get status label in Portuguese
 */
export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    aplicada: 'Aplicada',
    entrevista: 'Entrevista',
    oferta: 'Oferta',
    rejeitada: 'Rejeitada',
    desistencia: 'Desistência',
  }
  return labels[status] || status
}

/**
 * Truncate text with ellipsis
 */
export function truncateText(text: string | null | undefined, maxLength: number): string {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trim() + '...'
}

/**
 * Extract domain from URL
 */
export function extractDomain(url: string): string {
  try {
    const domain = new URL(url).hostname
    return domain.replace('www.', '')
  } catch {
    return url
  }
}

/**
 * Generate initials from a name or company
 */
export function getInitials(name: string | null | undefined): string {
  if (!name) return '??'
  return name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null
  
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}

/**
 * Sleep function for async operations
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}
