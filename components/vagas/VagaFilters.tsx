"use client"

import { useState } from "react"
import { Search, SlidersHorizontal, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { LOCATION_OPTIONS, TIPO_CONTRATO_OPTIONS, COMMON_SKILLS } from "@/lib/constants"
import type { VagaFilters } from "@/lib/types"

interface VagaFiltersProps {
  filters: VagaFilters
  onFiltersChange: (filters: VagaFilters) => void
}

export function VagaFiltersComponent({ filters, onFiltersChange }: VagaFiltersProps) {
  const [localFilters, setLocalFilters] = useState<VagaFilters>(filters)
  const [searchTerm, setSearchTerm] = useState("")
  const [showMobileFilters, setShowMobileFilters] = useState(false)

  const activeFiltersCount = [
    filters.localizacao,
    filters.tipo_contrato,
    filters.score_minimo,
    filters.skills?.length,
    filters.apenas_nao_vistas,
  ].filter(Boolean).length

  const handleApplyFilters = () => {
    onFiltersChange(localFilters)
    setShowMobileFilters(false)
  }

  const handleClearFilters = () => {
    const clearedFilters: VagaFilters = {
      ordenar_por: "score",
      ordem: "desc",
      apenas_ativas: true,
    }
    setLocalFilters(clearedFilters)
    onFiltersChange(clearedFilters)
  }

  const toggleSkill = (skill: string) => {
    const currentSkills = localFilters.skills || []
    const newSkills = currentSkills.includes(skill)
      ? currentSkills.filter((s) => s !== skill)
      : [...currentSkills, skill]
    setLocalFilters({ ...localFilters, skills: newSkills })
  }

  const FilterContent = () => (
    <div className="space-y-6">
      {/* Location */}
      <div className="space-y-2">
        <Label htmlFor="location">Location</Label>
        <Select
          value={localFilters.localizacao || "all"}
          onValueChange={(value) =>
            setLocalFilters({ ...localFilters, localizacao: value === "all" ? undefined : value })
          }
        >
          <SelectTrigger id="location">
            <SelectValue placeholder="Any location" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any location</SelectItem>
            {LOCATION_OPTIONS.map((loc) => (
              <SelectItem key={loc.value} value={loc.value}>
                {loc.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Contract Type */}
      <div className="space-y-2">
        <Label htmlFor="contrato">Contract Type</Label>
        <Select
          value={localFilters.tipo_contrato || "all"}
          onValueChange={(value) =>
            setLocalFilters({ ...localFilters, tipo_contrato: value === "all" ? undefined : value })
          }
        >
          <SelectTrigger id="contrato">
            <SelectValue placeholder="Any type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any type</SelectItem>
            {TIPO_CONTRATO_OPTIONS.map((tipo) => (
              <SelectItem key={tipo.value} value={tipo.value}>
                {tipo.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Minimum Score */}
      <div className="space-y-2">
        <Label htmlFor="score">Minimum Score</Label>
        <Select
          value={localFilters.score_minimo?.toString() || "all"}
          onValueChange={(value) =>
            setLocalFilters({
              ...localFilters,
              score_minimo: value === "all" ? undefined : parseInt(value),
            })
          }
        >
          <SelectTrigger id="score">
            <SelectValue placeholder="Any score" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any score</SelectItem>
            <SelectItem value="80">80% or more (Excellent)</SelectItem>
            <SelectItem value="60">60% or more (Good)</SelectItem>
            <SelectItem value="40">40% or more (Fair)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Sort By */}
      <div className="space-y-2">
        <Label htmlFor="ordenar">Sort by</Label>
        <Select
          value={localFilters.ordenar_por || "score"}
          onValueChange={(value) =>
            setLocalFilters({
              ...localFilters,
              ordenar_por: value as "score" | "data" | "salario",
            })
          }
        >
          <SelectTrigger id="ordenar">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="score">Compatibility</SelectItem>
            <SelectItem value="data">Date Posted</SelectItem>
            <SelectItem value="salario">Salary</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Only Unseen */}
      <div className="flex items-center justify-between">
        <Label htmlFor="nao-vistas" className="cursor-pointer">
          Only unseen jobs
        </Label>
        <Switch
          id="nao-vistas"
          checked={localFilters.apenas_nao_vistas || false}
          onCheckedChange={(checked) =>
            setLocalFilters({ ...localFilters, apenas_nao_vistas: checked })
          }
        />
      </div>

      {/* Skills */}
      <div className="space-y-2">
        <Label>Skills</Label>
        <div className="flex flex-wrap gap-2">
          {COMMON_SKILLS.slice(0, 12).map((skill) => {
            const isSelected = localFilters.skills?.includes(skill)
            return (
              <Badge
                key={skill}
                variant={isSelected ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => toggleSkill(skill)}
              >
                {skill}
              </Badge>
            )
          })}
        </div>
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search jobs, companies, skills..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Mobile Filter Button */}
        <Dialog open={showMobileFilters} onOpenChange={setShowMobileFilters}>
          <DialogTrigger asChild>
            <Button variant="outline" className="shrink-0 lg:hidden">
              <SlidersHorizontal className="h-4 w-4 mr-2" />
              Filters
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Filters</DialogTitle>
            </DialogHeader>
            <FilterContent />
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={handleClearFilters}>
                Clear
              </Button>
              <DialogClose asChild>
                <Button onClick={handleApplyFilters}>Apply Filters</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Desktop Filters */}
      <div className="hidden lg:block">
        <div className="p-4 border rounded-lg bg-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium">Filters</h3>
            {activeFiltersCount > 0 && (
              <Button variant="ghost" size="sm" onClick={handleClearFilters}>
                <X className="h-4 w-4 mr-1" />
                Clear filters
              </Button>
            )}
          </div>
          <FilterContent />
          <div className="mt-4 pt-4 border-t">
            <Button onClick={handleApplyFilters} className="w-full">
              Apply Filters
            </Button>
          </div>
        </div>
      </div>

      {/* Active Filters Pills */}
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap gap-2 lg:hidden">
          {filters.localizacao && (
            <Badge variant="secondary" className="gap-1">
              {filters.localizacao}
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => onFiltersChange({ ...filters, localizacao: undefined })}
              />
            </Badge>
          )}
          {filters.tipo_contrato && (
            <Badge variant="secondary" className="gap-1">
              {filters.tipo_contrato}
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => onFiltersChange({ ...filters, tipo_contrato: undefined })}
              />
            </Badge>
          )}
          {filters.score_minimo && (
            <Badge variant="secondary" className="gap-1">
              Score ≥ {filters.score_minimo}%
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => onFiltersChange({ ...filters, score_minimo: undefined })}
              />
            </Badge>
          )}
        </div>
      )}
    </div>
  )
}
