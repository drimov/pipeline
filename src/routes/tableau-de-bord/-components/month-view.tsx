import { Link } from "@tanstack/react-router"

import {
  followUpWhen,
  formatAmount,
  stageBarClass,
  stageLabels
} from "@/routes/-components/labels"
import {
  BarRow,
  Empty,
  Panel,
  StatTile,
  plural
} from "@/routes/tableau-de-bord/-components/dashboard-parts"
import type { Dashboard } from "@/services/dashboard.service"
import type { PersonSummary } from "@/services/person.service"

function BiggestRow({ person }: { person: PersonSummary }) {
  const followUp = person.followUp
    ? `${person.followUp.reason} · ${followUpWhen(person.followUp)}`
    : "Aucune relance"
  return (
    <Link
      to={person.type === "client" ? "/clients" : "/prospects"}
      search={{ personne: person.id }}
      className="flex min-h-13 flex-col gap-1 border-t py-2 no-underline hover:bg-muted sm:flex-row sm:items-center sm:justify-between sm:gap-3"
    >
      <span className="flex min-w-0 flex-col">
        <span className="font-serif text-lg">{person.name}</span>
        <span className="text-xs text-muted-foreground">
          {stageLabels[person.stage ?? "none"]} · {followUp}
        </span>
      </span>
      <span className="font-mono text-[0.8125rem] font-medium whitespace-nowrap">
        {formatAmount(person.amount)}
      </span>
    </Link>
  )
}

export function MonthView({
  month,
  year
}: {
  month: Dashboard["month"]
  year: string
}) {
  const maxStage = Math.max(0, ...month.byStage.map((row) => row.amount))
  const rate = month.signingRate
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Signé ce mois-ci"
          value={formatAmount(month.signed.amount)}
          sub={plural(month.signed.count, "projet signé", "projets signés")}
        />
        <StatTile
          label="En jeu"
          value={formatAmount(month.atStake.amount)}
          sub={`${plural(month.atStake.count, "projet en cours", "projets en cours")}, prospects et clients`}
        />
        <StatTile
          label="Relances en retard"
          value={String(month.overdue)}
          sub={month.overdue > 0 ? "à rattraper aujourd’hui" : "rien en retard"}
          danger={month.overdue > 0}
        />
        <StatTile
          label={`Taux de signature ${year}`}
          value={rate.percent === null ? "—" : `${rate.percent} %`}
          sub={`${plural(rate.signed, "signé", "signés")}, ${rate.refused} refus`}
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="En jeu par étape"
          note="Montant estimé des projets en cours, hors projets signés. Survole une barre pour le détail."
        >
          {month.byStage.map((row) => (
            <BarRow
              key={row.stage}
              label={stageLabels[row.stage]}
              value={`${formatAmount(row.amount)} · ${row.count}`}
              tip={`${stageLabels[row.stage]} : ${plural(row.count, "projet", "projets")}, ${formatAmount(row.amount)}`}
              amount={row.amount}
              max={maxStage}
              barClass={stageBarClass[row.stage]}
            />
          ))}
        </Panel>
        <Panel
          title="Les plus gros projets en cours"
          note="Les quatre montants les plus élevés : ceux à ne pas laisser refroidir."
        >
          {month.biggest.length === 0 ? (
            <Empty>Aucun projet chiffré en cours.</Empty>
          ) : (
            <ul className="flex flex-col">
              {month.biggest.map((person) => (
                <li key={person.id}>
                  <BiggestRow person={person} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  )
}
