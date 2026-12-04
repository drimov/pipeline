import { cn } from "cn"

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  stageBorderClass,
  stageLabels,
  stageTextClass
} from "@/routes/-components/labels"
import type { PipelineColumn, Stage } from "@/services/person.service"

export function StageTabs({
  columns,
  stage,
  onStage
}: {
  columns: PipelineColumn[]
  stage: Stage
  onStage: (stage: Stage) => void
}) {
  return (
    <Tabs
      value={stage}
      onValueChange={(value: Stage) => onStage(value)}
      className="gap-0"
    >
      <TabsList
        aria-label="Étapes"
        variant="line"
        className="grid h-auto w-full grid-cols-4 gap-1 rounded-none p-0 group-data-horizontal/tabs:h-auto"
      >
        {columns.map((column) => (
          <TabsTrigger
            key={column.stage}
            value={column.stage}
            className={cn(
              "h-auto min-h-12 items-start justify-start rounded-none border-0 border-b-[3px] border-border px-1 py-1.5 text-left whitespace-normal after:hidden",
              "data-active:bg-card",
              column.stage === stage &&
                cn(stageBorderClass[column.stage], stageTextClass[column.stage])
            )}
          >
            <span className="block min-h-[2.4em] font-mono text-[10px] leading-tight tracking-wide uppercase">
              {stageLabels[column.stage]}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
