import { createFileRoute } from "@tanstack/react-router"
import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

export const Route = createFileRoute("/design-system")({
  component: DesignSystem
})

const colors = [
  { name: "background", className: "bg-background" },
  { name: "foreground", className: "bg-foreground" },
  { name: "card", className: "bg-card" },
  { name: "primary", className: "bg-primary" },
  { name: "secondary", className: "bg-secondary" },
  { name: "muted", className: "bg-muted" },
  { name: "muted-foreground", className: "bg-muted-foreground" },
  { name: "accent", className: "bg-accent" },
  { name: "accent-ink", className: "bg-accent-ink" },
  { name: "destructive", className: "bg-destructive" },
  { name: "border", className: "bg-border" },
  { name: "input", className: "bg-input" },
  { name: "ring", className: "bg-ring" }
] as const

const statuses = [
  { variant: "muted", label: "À contacter" },
  { variant: "contact", label: "En discussion" },
  { variant: "negotiation", label: "Négociation" },
  { variant: "won", label: "Signé" },
  { variant: "muted", label: "Pas de projet" },
  { variant: "client", label: "Client" },
  { variant: "lead", label: "Prospect" },
  { variant: "lead-soft", label: "En cours" },
  { variant: "refused-soft", label: "Pas intéressé · Prix" }
] as const

const stageOptions = statuses.slice(0, 4)

const statusItems = Object.fromEntries(
  stageOptions.map((s) => [s.variant, s.label])
)

const sortItems = {
  newest: "Plus récents d'abord",
  oldest: "Plus anciens d'abord"
}

function Section({
  title,
  children
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-4 border-t border-foreground pt-4">
      <h2 className="text-2xl">{title}</h2>
      {children}
    </section>
  )
}

function DesignSystem() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-12 px-5 py-12 sm:px-8">
      <header>
        <h1 className="text-5xl">Design system</h1>
        <p className="mt-2 text-muted-foreground">
          Galerie · Vermillon — clair, et sombre façon Catppuccin Mocha.
        </p>
      </header>

      <Section title="Couleurs">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {colors.map(({ name, className }) => (
            <div key={name} className="flex flex-col gap-1">
              <div className={cn("h-12 border border-border", className)} />
              <span className="font-mono text-xs text-muted-foreground">
                {name}
              </span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-4 pt-2">
          {statuses.map((s) => (
            <Badge key={s.label} variant={s.variant}>
              {s.label}
            </Badge>
          ))}
        </div>
      </Section>

      <Section title="Choix">
        <ToggleGroup
          aria-label="Exemple de choix"
          variant="outline"
          spacing={0}
          defaultValue={["all"]}
        >
          <ToggleGroupItem value="all" className="h-10 px-3.5">
            Tout
          </ToggleGroupItem>
          <ToggleGroupItem value="prospect" className="h-10 px-3.5">
            Prospects
          </ToggleGroupItem>
          <ToggleGroupItem value="client" className="h-10 px-3.5">
            Clients
          </ToggleGroupItem>
        </ToggleGroup>
      </Section>

      <Section title="Typographie">
        <p className="font-serif text-5xl italic">Pipeline</p>
        <p className="font-serif text-2xl italic">À contacter aujourd'hui</p>
        <p>
          Trois relances en retard, deux prévues aujourd'hui. Commencez par les
          plus anciennes.
        </p>
        <p className="text-xs text-muted-foreground">
          Dernière modification · il y a 2 h
        </p>
        <div className="flex gap-6 font-mono text-2xl tabular-nums">
          {[
            ["12", "Prospects"],
            ["7", "Contacts"],
            ["4", "Négociation"],
            ["5", "À relancer"]
          ].map(([n, label]) => (
            <span key={label}>
              {n}
              <span className="block font-sans text-xs text-muted-foreground">
                {label}
              </span>
            </span>
          ))}
        </div>
      </Section>

      <Section title="Boutons">
        <div className="flex flex-wrap gap-3">
          <Button>Nouveau contact</Button>
          <Button variant="secondary">Planifier</Button>
          <Button variant="outline">Modifier</Button>
          <Button variant="ghost">Annuler</Button>
          <Button variant="destructive">Supprimer</Button>
          <Button variant="link">Voir tout</Button>
          <Button disabled>Désactivé</Button>
        </div>
      </Section>

      <Section title="Champs">
        <div className="grid gap-5 sm:grid-cols-2">
          <Label className="flex-col items-stretch gap-1.5">
            Prénom
            <Input defaultValue="Camille" />
          </Label>
          <Label className="flex-col items-stretch gap-1.5">
            Nom
            <Input defaultValue="Rouaix" />
          </Label>
          <Label className="flex-col items-stretch gap-1.5 sm:col-span-2">
            E-mail
            <Input defaultValue="camille@atelier" aria-invalid />
            <span className="text-xs font-normal text-destructive">
              Adresse e-mail invalide.
            </span>
          </Label>
          <Label className="flex-col items-stretch gap-1.5">
            <span>
              Entreprise{" "}
              <span className="font-normal text-muted-foreground">
                (facultatif)
              </span>
            </span>
            <Input placeholder="Nom de l'entreprise" />
          </Label>
          <div className="flex flex-col gap-1.5 text-sm font-medium">
            <span id="status-label">Statut</span>
            <Select items={statusItems} defaultValue="negotiation">
              <SelectTrigger aria-labelledby="status-label" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {stageOptions.map((s) => (
                  <SelectItem key={s.variant} value={s.variant}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5 text-sm font-medium">
            <span id="sort-label">Tri (avec placeholder)</span>
            <Select items={sortItems}>
              <SelectTrigger aria-labelledby="sort-label" className="w-full">
                <SelectValue placeholder="Choisir un ordre" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Plus récents d'abord</SelectItem>
                <SelectItem value="oldest">Plus anciens d'abord</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Section>

      <Section title="Carte de contact">
        <div className="flex max-w-sm flex-col gap-4 border-t border-foreground pt-3">
          <div className="flex items-baseline justify-between">
            <span className="font-serif text-xl italic">Négociation</span>
            <span className="font-mono text-xs text-muted-foreground">04</span>
          </div>
          <article className="flex flex-col gap-3 border border-border bg-card p-4 text-card-foreground">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="grid size-9 shrink-0 place-items-center rounded-full border border-foreground font-serif italic">
                  CR
                </div>
                <div>
                  <p className="font-serif text-xl leading-tight italic">
                    Camille Rouaix
                  </p>
                  <p className="text-xs text-muted-foreground">Atelier Brume</p>
                </div>
              </div>
              <Badge variant="negotiation">Négociation</Badge>
            </div>
            <div className="flex flex-col gap-0.5 font-mono text-xs text-muted-foreground">
              <span>camille@atelierbrume.fr</span>
              <span>06 12 34 56 78</span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-2 text-xs">
              <span className="font-semibold text-destructive">
                Relance en retard · 28 nov.
              </span>
              <Button variant="ghost" size="sm">
                Ouvrir
              </Button>
            </div>
          </article>
        </div>
      </Section>
    </main>
  )
}
