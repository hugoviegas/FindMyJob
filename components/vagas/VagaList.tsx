"use client"

import { VagaCard } from "@/components/vagas/VagaCard"
import type { VagaWithAnalise } from "@/lib/types"
import { Loader2 } from "lucide-react"

interface VagaListProps {
  vagas: VagaWithAnalise[]
  isLoading?: boolean
  onMarkSeen?: (vagaId: string) => void
  onDiscard?: (vagaId: string) => void
}

export function VagaList({ vagas, isLoading, onMarkSeen, onDiscard }: VagaListProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-muted-foreground">Carregando vagas...</p>
      </div>
    )
  }

  if (vagas.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
        <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
          <span className="text-2xl">🔍</span>
        </div>
        <h3 className="font-medium text-lg">Nenhuma vaga encontrada</h3>
        <p className="text-muted-foreground max-w-md">
          Não encontramos vagas com os filtros selecionados. Tente ajustar os filtros ou
          aguarde novas vagas serem encontradas.
        </p>
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {vagas.map((vaga) => (
        <VagaCard
          key={vaga.id}
          vaga={vaga}
          onMarkSeen={onMarkSeen}
          onDiscard={onDiscard}
        />
      ))}
    </div>
  )
}
