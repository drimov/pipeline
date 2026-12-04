import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  followUpWhen,
  formatAmount,
  stageBorderClass,
  stageLabels,
  stageTextClass
} from "@/routes/-components/labels"
import { TypeBadge } from "@/routes/-components/person-badges"
import type {
  PersonType,
  PipelineCard,
  PipelineColumn,
  Stage
} from "@/services/person.service"

function initials(name: string): string {
  return name
    .split(" ")
    .map((word) => word.charAt(0))
    .join("")
}

export function PipelineColumnView({
  column,
  visibleOnPhone,
  highlighted,
  onDragOver,
  onDrop,
  onDragStart,
  onDragEnd,
  onMove,
  onOpen
}: {
  column: PipelineColumn
  visibleOnPhone: boolean
  highlighted: boolean
  onDragOver: () => void
  onDrop: () => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onMove: (id: string, stage: Stage) => Promise<void>
  onOpen: (id: string, type: PersonType) => void
}) {
  const titleId = `colonne-${column.stage}`
  return (
    <section
      aria-labelledby={titleId}
      className={cn("min-w-0 sm:block", visibleOnPhone ? "block" : "hidden")}
    >
      <div
        onDragOver={(event) => {
          event.preventDefault()
          onDragOver()
        }}
        onDrop={(event) => {
          event.preventDefault()
          onDrop()
        }}
        className={cn(
          "flex flex-col gap-2.5 sm:max-h-[620px] sm:min-h-60 sm:overflow-y-auto sm:overscroll-contain lg:max-h-none lg:overflow-visible",
          highlighted && "bg-muted"
        )}
      >
        <h2
          className={cn(
            "sticky top-0 z-10 hidden grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1 border-b-2 bg-background pb-2 font-mono text-[11px] font-medium tracking-wider uppercase italic sm:grid lg:static lg:text-xs",
            stageBorderClass[column.stage],
            stageTextClass[column.stage]
          )}
        >
          <span
            id={titleId}
            className="leading-snug sm:min-h-[2.6em] lg:min-h-0"
          >
            {stageLabels[column.stage]}
          </span>
          <span
            data-count
            className="text-right text-[13px] leading-snug tracking-normal text-foreground"
          >
            {column.count}
          </span>
          <span
            data-total
            className="col-span-2 min-h-[1.3em] text-right tracking-normal text-foreground"
          >
            {column.total > 0 ? formatAmount(column.total) : ""}
          </span>
        </h2>

        {column.cards.length === 0 && (
          <p className="py-4 text-sm text-muted-foreground">
            {column.stage === "signed"
              ? "Glisse ici un projet signé. Il y reste jusqu’à « Projet terminé »."
              : "Aucun projet à cette étape."}
          </p>
        )}

        {column.cards.map((card) => (
          <Card
            key={card.id}
            card={card}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onMove={onMove}
            onOpen={onOpen}
          />
        ))}
      </div>
    </section>
  )
}

function Card({
  card,
  onDragStart,
  onDragEnd,
  onMove,
  onOpen
}: {
  card: PipelineCard
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onMove: (id: string, stage: Stage) => Promise<void>
  onOpen: (id: string, type: PersonType) => void
}) {
  const previous = card.previousStage
  const next = card.nextStage
  const open = () => onOpen(card.id, card.type)

  return (
    <div
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move"
        event.dataTransfer.setData("text/plain", card.id)
        onDragStart(card.id)
      }}
      onDragEnd={onDragEnd}
      className="relative flex cursor-pointer flex-col gap-2.5 border bg-card p-3.5 hover:border-foreground sm:gap-2 sm:p-2.5 lg:gap-2.5 lg:p-3.5"
    >
      <div className="flex items-center gap-2.5 sm:flex-wrap sm:gap-1.5 lg:flex-nowrap lg:gap-2.5">
        <span
          aria-hidden
          className="grid size-8 flex-none place-items-center rounded-full border border-foreground font-serif text-[13px] italic sm:hidden lg:grid"
        >
          {initials(card.name)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <Button
            variant="ghost"
            onClick={open}
            className="h-auto justify-start rounded-none p-0 text-left font-serif text-lg leading-tight font-normal whitespace-normal after:absolute after:inset-0 hover:bg-transparent sm:h-auto sm:text-base lg:text-lg"
          >
            {card.name}
          </Button>
          {card.company && (
            <span className="truncate text-xs text-muted-foreground">
              {card.company}
            </span>
          )}
        </span>
        <TypeBadge type={card.type} />
      </div>

      {card.amount !== null && (
        <span className="font-mono text-[13px] font-medium">
          {formatAmount(card.amount)}
        </span>
      )}

      <span className="text-xs sm:hidden lg:block">
        {card.followUp ? (
          <>
            {card.followUp.reason} ·{" "}
            <span
              className={cn(
                "font-mono",
                card.followUp.status === "overdue"
                  ? "text-destructive"
                  : "text-muted-foreground"
              )}
            >
              {followUpWhen(card.followUp)}
            </span>
          </>
        ) : (
          <span className="text-muted-foreground">Aucune relance</span>
        )}
      </span>

      <span className="relative z-10 flex gap-1.5">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 rounded-none"
          disabled={!previous}
          aria-label={`Étape précédente pour ${card.name}`}
          onClick={(event) => {
            event.stopPropagation()
            if (previous) void onMove(card.id, previous)
          }}
        >
          ←
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="flex-1 rounded-none"
          disabled={!next}
          aria-label={`Étape suivante pour ${card.name}`}
          onClick={(event) => {
            event.stopPropagation()
            if (next) void onMove(card.id, next)
          }}
        >
          →
        </Button>
      </span>
    </div>
  )
}
