import {
  formatAmount,
  reasonLabels,
  sourceLabels
} from "@/routes/-components/labels"
import {
  BarRow,
  Empty,
  Panel,
  StatTile,
  plural
} from "@/routes/tableau-de-bord/-components/dashboard-parts"
import type { Dashboard } from "@/services/dashboard.service"

export function SourcesView({
  sources,
  year
}: {
  sources: Dashboard["sources"]
  year: string
}) {
  const { topSource, bestRate, worstRate, reasons } = sources
  const maxSource = Math.max(0, ...sources.rows.map((row) => row.amount))
  const maxReason = Math.max(0, ...reasons.map((row) => row.count))
  const topReason = reasons[0]
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Source qui rapporte le plus"
          value={topSource ? sourceLabels[topSource.source] : "—"}
          sub={
            topSource
              ? `${formatAmount(topSource.amount)} signés en ${year}`
              : "aucune signature cette année"
          }
        />
        <StatTile
          label="Signe le mieux"
          value={bestRate ? sourceLabels[bestRate.source] : "—"}
          sub={
            bestRate
              ? `${bestRate.rate} % des réponses sont des signatures`
              : "pas encore de réponse"
          }
        />
        <StatTile
          label="Signe le moins"
          value={worstRate ? sourceLabels[worstRate.source] : "—"}
          sub={
            worstRate
              ? `${plural(worstRate.signed, "signé", "signés")} sur ${worstRate.signed + worstRate.refused} réponses`
              : "pas encore de réponse"
          }
        />
        <StatTile
          label="Premier motif de refus"
          value={topReason ? reasonLabels[topReason.reason] : "—"}
          sub={
            topReason
              ? `${topReason.count} refus sur ${sources.refusals}`
              : "aucun refus"
          }
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Chiffre signé par source"
          note={`Depuis janvier ${year}. Signés / réponses (signés + refus), puis le taux.`}
        >
          {sources.rows.length === 0 ? (
            <Empty>Pas encore de données cette année.</Empty>
          ) : (
            sources.rows.map((row) => (
              <BarRow
                key={row.source}
                label={sourceLabels[row.source]}
                value={`${formatAmount(row.amount)} · ${row.signed}/${row.signed + row.refused} · ${row.rate === null ? "—" : `${row.rate} %`}`}
                tip={`${sourceLabels[row.source]} : ${plural(row.signed, "signé", "signés")}, ${row.refused} refus, ${row.open} prospects en cours`}
                amount={row.amount}
                max={maxSource}
                barClass="bg-status-won"
              />
            ))
          )}
        </Panel>
        <Panel
          title="Pourquoi ça ne signe pas"
          note={`Les motifs choisis avec « Pas intéressé » et « Projet abandonné », depuis janvier ${year}.`}
        >
          {reasons.length === 0 ? (
            <Empty>Aucun refus cette année.</Empty>
          ) : (
            reasons.map((row) => (
              <BarRow
                key={row.reason}
                label={reasonLabels[row.reason]}
                value={String(row.count)}
                tip={`${reasonLabels[row.reason]} : ${row.count} refus`}
                amount={row.count}
                max={maxReason}
                barClass="bg-destructive"
              />
            ))
          )}
        </Panel>
      </div>
    </>
  )
}
