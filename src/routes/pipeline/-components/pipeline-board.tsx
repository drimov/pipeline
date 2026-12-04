import { ArrowUpDown } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatAmount, stageLabels } from "@/routes/-components/labels"
import { PipelineColumnView } from "@/routes/pipeline/-components/pipeline-column"
import { StageTabs } from "@/routes/pipeline/-components/stage-tabs"
import type {
  PersonType,
  Pipeline,
  PipelineFilter,
  PipelineSort,
  Stage
} from "@/services/person.service"

const filterLabels: Record<PipelineFilter, string> = {
  all: "Tout",
  prospect: "Prospects",
  client: "Clients"
}

export type PipelineBoardProps = {
  pipeline: Pipeline
  filter: PipelineFilter
  sort: PipelineSort
  stage: Stage
  onFilter: (filter: PipelineFilter) => void
  onSort: (sort: PipelineSort) => void
  onStage: (stage: Stage) => void
  onMove: (id: string, stage: Stage) => Promise<void>
  onOpen: (id: string, type: PersonType) => void
}

function isFilter(value: string | undefined): value is PipelineFilter {
  return value === "all" || value === "prospect" || value === "client"
}

export function PipelineBoard({
  pipeline,
  filter,
  sort,
  stage,
  onFilter,
  onSort,
  onStage,
  onMove,
  onOpen
}: PipelineBoardProps) {
  const [dragged, setDragged] = useState<string | null>(null)
  const [over, setOver] = useState<Stage | null>(null)
  const active = pipeline.columns.find((column) => column.stage === stage)

  function drop(target: Stage) {
    const card = pipeline.columns
      .flatMap((column) => column.cards)
      .find((item) => item.id === dragged)
    setDragged(null)
    setOver(null)
    if (card && card.stage !== target) void onMove(card.id, target)
  }

  return (
    <section aria-labelledby="pipeline-title" className="flex flex-col gap-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-3xl flex-col gap-2.5">
          <span className="font-mono text-xs tracking-wider text-muted-foreground uppercase">
            {pipeline.openCount} projets en cours
          </span>
          <h1 id="pipeline-title" className="text-4xl italic sm:text-5xl">
            Pipeline
          </h1>
          <p className="hidden text-muted-foreground sm:block">
            Les projets en cours, prospects et clients. Un projet signé reste en
            « Signé » jusqu’à ce que tu le marques terminé. Glisse une carte
            pour changer son étape, ou utilise les flèches.
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <ToggleGroup
            aria-label="Afficher"
            variant="outline"
            spacing={0}
            value={[filter]}
            onValueChange={(value: string[]) => {
              const next = value[0]
              if (isFilter(next)) onFilter(next)
            }}
            className="flex-1 sm:flex-none"
          >
            {(Object.keys(filterLabels) as PipelineFilter[]).map((id) => (
              <ToggleGroupItem
                key={id}
                value={id}
                className="h-10 flex-1 px-3.5 sm:flex-none"
              >
                {filterLabels[id]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Button
            variant="outline"
            className="h-10 flex-1 rounded-lg sm:h-10 sm:flex-none"
            onClick={() => onSort(sort === "newest" ? "oldest" : "newest")}
          >
            Tri : {sort === "newest" ? "plus récents" : "plus anciens"}
            <ArrowUpDown aria-hidden />
          </Button>
        </div>
      </header>

      <div className="flex flex-col gap-2 sm:hidden">
        <StageTabs columns={pipeline.columns} stage={stage} onStage={onStage} />
        {active && (
          <p className="font-mono text-xs text-muted-foreground">
            {[
              stageLabels[active.stage],
              String(active.count),
              active.total > 0 ? formatAmount(active.total) : ""
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-4 sm:items-start sm:gap-2 lg:gap-4">
        {pipeline.columns.map((column) => (
          <PipelineColumnView
            key={column.stage}
            column={column}
            visibleOnPhone={column.stage === stage}
            highlighted={over === column.stage}
            onDragOver={() => setOver(column.stage)}
            onDrop={() => drop(column.stage)}
            onDragStart={setDragged}
            onDragEnd={() => {
              setDragged(null)
              setOver(null)
            }}
            onMove={onMove}
            onOpen={onOpen}
          />
        ))}
      </div>
    </section>
  )
}
