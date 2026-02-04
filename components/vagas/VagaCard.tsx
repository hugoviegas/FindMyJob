"use client"

import Link from "next/link"
import { 
  Building2, 
  MapPin, 
  Clock, 
  DollarSign,
  ExternalLink,
  Bookmark,
  X
} from "lucide-react"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { 
  formatRelativeDate, 
  formatSalary, 
  truncateText,
  getScoreBgColor,
  getScoreColor
} from "@/lib/utils"
import type { VagaWithAnalise } from "@/lib/types"

interface VagaCardProps {
  vaga: VagaWithAnalise
  onMarkSeen?: (vagaId: string) => void
  onDiscard?: (vagaId: string) => void
}

export function VagaCard({ vaga, onMarkSeen, onDiscard }: VagaCardProps) {
  const score = vaga.analise?.score_compatibilidade

  return (
    <Card className="group hover:shadow-md transition-shadow overflow-hidden">
      <CardContent className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <Link
              href={`/vagas/${vaga.id}`}
              className="block group-hover:text-primary transition-colors"
              onClick={() => onMarkSeen?.(vaga.id)}
            >
              <h3 className="font-semibold text-lg leading-tight line-clamp-2">
                {vaga.titulo}
              </h3>
            </Link>
            <div className="flex items-center gap-2 mt-1 text-muted-foreground">
              <Building2 className="h-4 w-4 shrink-0" />
              <span className="truncate">{vaga.empresa}</span>
            </div>
          </div>
          
          {/* Score Circle */}
          {score !== undefined && (
            <div className="flex flex-col items-center shrink-0">
              <div className={`relative flex items-center justify-center w-14 h-14 rounded-full ${getScoreBgColor(score)}`}>
                <span className="text-white font-bold text-lg">{score}%</span>
              </div>
              <span className="text-xs text-muted-foreground mt-1">Match</span>
            </div>
          )}
        </div>

        {/* Meta Info */}
        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground mb-3">
          {vaga.localizacao && (
            <div className="flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              <span>{vaga.localizacao}</span>
            </div>
          )}
          {vaga.tipo_contrato && (
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              <span>{vaga.tipo_contrato}</span>
            </div>
          )}
          {(vaga.salario_min || vaga.salario_max) && (
            <div className="flex items-center gap-1">
              <DollarSign className="h-4 w-4" />
              <span>{formatSalary(vaga.salario_min, vaga.salario_max, vaga.moeda)}</span>
            </div>
          )}
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
          {vaga.descricao_resumida || truncateText(vaga.descricao_completa, 150)}
        </p>

        {/* Skills */}
        {vaga.skills_requeridos && vaga.skills_requeridos.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {vaga.skills_requeridos.slice(0, 5).map((skill) => {
              const isMatch = vaga.analise?.skills_match?.includes(skill)
              return (
                <Badge
                  key={skill}
                  variant={isMatch ? "success" : "secondary"}
                  className="text-xs"
                >
                  {skill}
                </Badge>
              )
            })}
            {vaga.skills_requeridos.length > 5 && (
              <Badge variant="outline" className="text-xs">
                +{vaga.skills_requeridos.length - 5}
              </Badge>
            )}
          </div>
        )}

        {/* Score Progress (mobile) */}
        {score !== undefined && (
          <div className="sm:hidden">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-muted-foreground">Compatibilidade</span>
              <span className={`text-sm font-semibold ${getScoreColor(score)}`}>
                {score}%
              </span>
            </div>
            <Progress 
              value={score} 
              className="h-2"
              indicatorClassName={getScoreBgColor(score)}
            />
          </div>
        )}

        {/* Date */}
        <p className="text-xs text-muted-foreground mt-2">
          Publicada {formatRelativeDate(vaga.data_postagem || vaga.data_encontrada)}
        </p>
      </CardContent>

      <CardFooter className="px-4 py-3 bg-muted/50 flex items-center justify-between gap-2">
        <Button asChild variant="default" size="sm" className="flex-1">
          <Link href={`/vagas/${vaga.id}`}>
            Ver Detalhes
          </Link>
        </Button>
        
        <a
          href={vaga.link_original}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0"
        >
          <Button variant="outline" size="sm">
            <ExternalLink className="h-4 w-4" />
          </Button>
        </a>

        {onDiscard && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDiscard(vaga.id)}
            className="shrink-0 text-muted-foreground hover:text-destructive"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
