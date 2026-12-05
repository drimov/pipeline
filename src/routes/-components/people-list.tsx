import { cn } from "cn"
import { useRef, useState, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { followUpWhen, formatAmount } from "@/routes/-components/labels"
import { StageBadge } from "@/routes/-components/person-badges"
import {
  PersonPanelSlot,
  usePersonNavigation
} from "@/routes/-components/person-panel"
import type {
  PeopleList,
  PersonDetail,
  PersonSummary
} from "@/services/person.service"
import { searchQueryMaxLength } from "@/services/search.validator"

function NextFollowUp({ row }: { row: PersonSummary }) {
  if (!row.followUp || row.refused)
    return <span className="text-muted-foreground">—</span>
  return (
    <span>
      {row.followUp.reason} ·{" "}
      <span
        className={cn(
          "font-mono",
          row.followUp.status === "overdue"
            ? "text-destructive"
            : "text-muted-foreground"
        )}
      >
        {followUpWhen(row.followUp)}
      </span>
    </span>
  )
}

function Amount({ row }: { row: PersonSummary }) {
  return row.amount === null || row.refused ? null : (
    <span className="font-mono text-xs text-muted-foreground">
      {formatAmount(row.amount)}
    </span>
  )
}

function Name({ row }: { row: PersonSummary }) {
  return (
    <span className="flex flex-col">
      <span data-name className="font-serif text-lg">
        {row.name}
      </span>
      {row.company && (
        <span className="text-xs text-muted-foreground">{row.company}</span>
      )}
    </span>
  )
}

type Columns = {
  stageHeading: string
  stateHeading: string
  state: (row: PersonSummary) => ReactNode
}

function PeopleTable({
  rows,
  selected,
  onOpen,
  stageHeading,
  stateHeading,
  state
}: Columns & {
  rows: PersonSummary[]
  selected: string | null
  onOpen: (id: string) => void
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase italic lg:text-xs">
          <TableHead>Nom</TableHead>
          <TableHead>{stageHeading}</TableHead>
          <TableHead>Prochaine relance</TableHead>
          <TableHead>{stateHeading}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow
            key={row.id}
            onClick={() => onOpen(row.id)}
            className={cn(
              "cursor-pointer",
              selected === row.id && "bg-accent hover:bg-accent"
            )}
          >
            <TableCell className="py-3">
              <Button
                variant="ghost"
                onClick={(event) => {
                  event.stopPropagation()
                  onOpen(row.id)
                }}
                className="h-auto items-start p-0 text-left font-normal hover:bg-transparent sm:h-auto"
              >
                <Name row={row} />
              </Button>
            </TableCell>
            <TableCell className="py-3">
              <span className="flex flex-col items-start gap-1">
                <StageBadge stage={row.stage} />
                <Amount row={row} />
              </span>
            </TableCell>
            <TableCell className="py-3 text-sm whitespace-normal">
              <NextFollowUp row={row} />
            </TableCell>
            <TableCell className="py-3">{state(row)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function PeopleCards({
  rows,
  selected,
  onOpen,
  state
}: Columns & {
  rows: PersonSummary[]
  selected: string | null
  onOpen: (id: string) => void
}) {
  return (
    <ul className="flex flex-col border-t lg:hidden">
      {rows.map((row) => (
        <li key={row.id} className="border-b">
          <Button
            variant="ghost"
            onClick={() => onOpen(row.id)}
            className={cn(
              "h-auto w-full flex-wrap justify-start gap-x-2 gap-y-1.5 rounded-none px-1 py-3 text-left font-normal whitespace-normal sm:h-auto",
              selected === row.id && "bg-accent hover:bg-accent"
            )}
          >
            <span className="basis-full">
              <Name row={row} />
            </span>
            {state(row)}
            <StageBadge stage={row.stage} />
            {row.amount !== null && !row.refused && (
              <span className="basis-full">
                <Amount row={row} />
              </span>
            )}
            <span className="basis-full text-sm text-muted-foreground">
              <NextFollowUp row={row} />
            </span>
          </Button>
        </li>
      ))}
    </ul>
  )
}

export function PeopleListScreen<Filter extends string>({
  id,
  title,
  intro,
  list,
  person,
  filters,
  filter,
  query,
  onFilter,
  onQuery,
  ...columns
}: Columns & {
  id: string
  title: string
  intro: string
  list: PeopleList
  person: PersonDetail | null
  filters: readonly (readonly [Filter, string])[]
  filter: Filter
  query: string
  onFilter: (filter: Filter) => void
  onQuery: (query: string) => void
}) {
  const { open } = usePersonNavigation()
  const onOpen = (personId: string) => void open(personId)
  const selected = person?.id ?? null

  return (
    <div className="flex flex-col gap-10 lg:flex-row lg:items-start">
      <section
        aria-labelledby={`${id}-title`}
        className="flex min-w-0 flex-1 flex-col gap-6"
      >
        <header className="flex flex-col gap-2.5">
          <span className="font-mono text-xs tracking-[0.08em] text-muted-foreground uppercase">
            {list.total} {title.toLowerCase()}
          </span>
          <h1 id={`${id}-title`} className="text-4xl italic sm:text-5xl">
            {title}
          </h1>
          <p className="text-muted-foreground">{intro}</p>
        </header>

        <div className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-60 flex-1 flex-col gap-1.5">
            <Label htmlFor={`${id}-search`}>Rechercher</Label>
            <SearchInput id={`${id}-search`} query={query} onQuery={onQuery} />
          </div>
          <div className="max-w-full overflow-x-auto">
            <ToggleGroup
              aria-label="Filtrer"
              variant="outline"
              spacing={0}
              value={[filter]}
              onValueChange={(value: string[]) => {
                const next = filters.find(([key]) => key === value[0])
                if (next) onFilter(next[0])
              }}
            >
              {filters.map(([value, label]) => (
                <ToggleGroupItem
                  key={value}
                  value={value}
                  className="h-10 px-3.5 whitespace-nowrap"
                >
                  {label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </div>

        {list.rows.length === 0 ? (
          <p className="py-6 text-muted-foreground">
            Aucune personne ne correspond.
          </p>
        ) : (
          <>
            <div className="hidden lg:block">
              <PeopleTable
                rows={list.rows}
                selected={selected}
                onOpen={onOpen}
                {...columns}
              />
            </div>
            <PeopleCards
              rows={list.rows}
              selected={selected}
              onOpen={onOpen}
              {...columns}
            />
          </>
        )}
      </section>
      <PersonPanelSlot person={person} />
    </div>
  )
}

const SEARCH_DELAY_MS = 300

function SearchInput({
  id,
  query,
  onQuery
}: {
  id: string
  query: string
  onQuery: (query: string) => void
}) {
  const [text, setText] = useState(query)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  return (
    <Input
      id={id}
      value={text}
      maxLength={searchQueryMaxLength}
      placeholder="Nom, entreprise…"
      className="h-10"
      onChange={(event) => {
        const next = event.target.value
        setText(next)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => onQuery(next), SEARCH_DELAY_MS)
      }}
    />
  )
}
