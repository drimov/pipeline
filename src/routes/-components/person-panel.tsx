import { useForm, useSelector } from "@tanstack/react-form"
import { useNavigate, useRouter } from "@tanstack/react-router"
import { cn } from "cn"
import { ArrowLeftIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  clientSinceLabel,
  followUpWhen,
  formatAmount,
  formatDay,
  reasonLabels,
  sourceLabels,
  stageBarClass,
  stageBarHoverClass,
  stageLabels,
  stageTextClass
} from "@/routes/-components/labels"
import { PersonFormDialog } from "@/routes/-components/person-form-dialog"
import { useIsDesktop } from "@/routes/-components/use-is-desktop"
import {
  archivePerson,
  createPerson,
  dropProject,
  editPersonDetails,
  findDuplicate,
  finishProject,
  restorePerson,
  savePerson,
  setSignatureDate
} from "@/services/person.functions"
import type {
  DueShortcut,
  PersonDetail,
  RefusalReason
} from "@/services/person.service"
import {
  decodeSavePersonInput,
  savePersonInputValidator,
  signatureDateInputValidator,
  type SavePersonInput
} from "@/services/person.validator"

export function usePersonNavigation() {
  const navigate = useNavigate()
  return {
    open: (id: string) =>
      navigate({
        to: ".",
        search: (previous: Record<string, unknown>) => ({
          ...previous,
          personne: id
        })
      }),
    close: () =>
      navigate({
        to: ".",
        search: (previous: Record<string, unknown>) => ({
          ...previous,
          personne: undefined
        })
      })
  }
}

export function PersonPanelSlot({ person }: { person: PersonDetail | null }) {
  const isDesktop = useIsDesktop()
  const { close } = usePersonNavigation()

  if (isDesktop)
    return person ? (
      <aside
        aria-labelledby="person-name"
        className="flex w-full shrink-0 flex-col gap-6 self-start border bg-card p-7 text-sm lg:sticky lg:top-6 lg:w-105"
      >
        <PersonPanel key={person.id} person={person} />
      </aside>
    ) : null

  return (
    <Sheet
      open={person !== null}
      onOpenChange={(open) => {
        if (!open) void close()
      }}
    >
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full gap-6 overflow-y-auto p-7 text-sm data-[side=right]:w-full sm:data-[side=right]:max-w-120"
      >
        <SheetTitle className="sr-only">Fiche</SheetTitle>
        <SheetDescription className="sr-only">
          Détail de la personne
        </SheetDescription>
        <Button
          variant="outline"
          className="self-start"
          onClick={() => void close()}
        >
          <ArrowLeftIcon aria-hidden />
          Retour
        </Button>
        {person && <PersonPanel key={person.id} person={person} />}
      </SheetContent>
    </Sheet>
  )
}

function capitalize(label: string) {
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function Mono({
  className,
  children
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        "font-mono text-[0.75rem] font-medium tracking-[0.08em] text-muted-foreground uppercase italic",
        className
      )}
    >
      {children}
    </span>
  )
}

export function PersonPanel({ person }: { person: PersonDetail }) {
  const router = useRouter()
  const { open } = usePersonNavigation()
  const [dropping, setDropping] = useState(false)
  const [dropReason, setDropReason] = useState<RefusalReason | null>(null)
  const [editing, setEditing] = useState(false)

  const saveDefaults: (typeof SavePersonInput)["Encoded"] = { id: person.id }
  const form = useForm({
    defaultValues: saveDefaults,
    validators: { onSubmit: savePersonInputValidator },
    onSubmit: async ({ value, formApi }) => {
      const saved = await run(
        () => savePerson({ data: decodeSavePersonInput(value) }),
        `${person.name} : enregistré`
      )
      if (saved) formApi.reset()
    }
  })
  const values = useSelector(form.store, (state) => state.values)
  const pending = values.stage ?? null
  const planning = values.followUpReason !== undefined

  const signature = useForm({
    defaultValues: { id: person.id, signedOn: person.signedOn ?? "" },
    validators: { onSubmit: signatureDateInputValidator },
    onSubmit: ({ value }) =>
      run(() => setSignatureDate({ data: value }), "Date de signature modifiée")
  })
  const signedOn = useSelector(
    signature.store,
    (state) => state.values.signedOn
  )

  const isClient = person.type === "client"
  const shownStage = pending ?? person.currentStage
  const dirty =
    values.stage !== undefined ||
    values.amount !== undefined ||
    values.about !== undefined ||
    (values.note ?? "").trim() !== "" ||
    planning

  async function run(action: () => Promise<unknown>, message: string) {
    try {
      await action()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error))
      return false
    }
    toast.success(message)
    await router.invalidate()
    return true
  }

  function startPlanning() {
    setDropping(false)
    form.setFieldValue("followUpReason", person.followUp?.reason ?? "")
    form.setFieldValue("followUpDate", person.followUp?.date || undefined)
    form.setFieldValue("followUpTime", person.followUp?.time ?? "")
  }

  function stopPlanning() {
    form.setFieldValue("followUpReason", undefined)
    form.setFieldValue("followUpDate", undefined)
    form.setFieldValue("followUpTime", undefined)
  }

  const shortcutLabel = (shortcut: DueShortcut) =>
    shortcut.kind === "tomorrow"
      ? "Demain"
      : shortcut.kind === "in-two-weeks"
        ? "Dans 2 semaines"
        : capitalize(formatDay(shortcut.date))

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <span className="flex flex-wrap items-center gap-2">
          <Mono>{isClient ? "Client" : "Prospect"}</Mono>
          {isClient && (
            <Badge variant="client">
              {clientSinceLabel(person.clientSince)}
            </Badge>
          )}
        </span>
        <h2 id="person-name" className="text-[2rem] leading-[1.1] italic">
          {person.name}
        </h2>
        <span className="text-muted-foreground">
          {person.company ?? "Indépendant"}
        </span>
        <span className="text-xs text-muted-foreground">
          Source :{" "}
          {person.source === "referral" && person.referredBy
            ? `Recommandation de ${person.referredBy}`
            : person.source
              ? sourceLabels[person.source]
              : "non précisée"}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="mt-1 h-8 self-start px-3 text-xs"
          onClick={() => setEditing(true)}
        >
          Modifier
        </Button>
      </div>

      <div className="flex flex-col gap-1 font-mono text-[13px]">
        {person.phone && (
          <a
            href={`tel:${person.phone.replace(/\s/g, "")}`}
            className="hover:text-ring"
          >
            {person.phone}
          </a>
        )}
        {person.email && (
          <a href={`mailto:${person.email}`} className="hover:text-ring">
            {person.email}
          </a>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <ol aria-label="Étape" className="grid grid-cols-4 gap-1">
          {person.stageOptions.map((option) => {
            const selected = pending
              ? pending === option
              : !person.refused && option === person.currentStage
            return (
              <li key={option} className="flex">
                <Button
                  variant="ghost"
                  aria-pressed={selected}
                  onClick={() =>
                    form.setFieldValue(
                      "stage",
                      option === person.currentStage && !person.refused
                        ? undefined
                        : option
                    )
                  }
                  className={cn(
                    "group/stage h-auto w-full flex-col items-stretch justify-start gap-1.5 rounded-none p-0 text-left text-[0.75rem] leading-tight font-normal whitespace-normal hover:bg-transparent aria-pressed:bg-transparent sm:h-auto",
                    selected
                      ? stageTextClass[option]
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "h-1 w-full",
                      selected
                        ? stageBarClass[option]
                        : cn("bg-border", stageBarHoverClass[option])
                    )}
                  />
                  <span className="min-h-[2.5em]">{stageLabels[option]}</span>
                </Button>
              </li>
            )
          })}
        </ol>
        {pending && (
          <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>
              Nouvelle étape :{" "}
              <strong className={stageTextClass[pending]}>
                {stageLabels[pending]}
              </strong>
              , validée avec Enregistrer.
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2.5"
              onClick={() => form.setFieldValue("stage", undefined)}
            >
              Annuler
            </Button>
          </p>
        )}
      </div>

      {!person.refused && shownStage !== "none" && (
        <form.Field name="amount">
          {(field) => {
            const error = field.state.meta.errors[0]?.message
            const amount =
              field.state.value === undefined
                ? person.amount
                : field.state.value
            return (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="amount">Montant estimé du projet</Label>
                <span className="flex items-center gap-2">
                  <Input
                    id="amount"
                    type="number"
                    min={0}
                    step={100}
                    className="w-40"
                    value={amount ?? ""}
                    onChange={(event) =>
                      field.handleChange(
                        event.target.value.trim() === ""
                          ? null
                          : Number(event.target.value)
                      )
                    }
                    onBlur={field.handleBlur}
                    aria-invalid={error ? true : undefined}
                  />
                  €
                </span>
                {error && <p className="text-xs text-destructive">{error}</p>}
              </div>
            )
          }}
        </form.Field>
      )}

      {person.canFinish && (
        <div className="flex flex-wrap items-end gap-2">
          <signature.Field name="signedOn">
            {(field) => (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="signedOn">Date de signature</Label>
                <Input
                  id="signedOn"
                  type="date"
                  className="w-44"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              </div>
            )}
          </signature.Field>
          <Button
            variant="outline"
            className="h-10"
            disabled={!signedOn || signedOn === person.signedOn}
            onClick={() => void signature.handleSubmit()}
          >
            Changer la date
          </Button>
        </div>
      )}

      {!person.refused && (
        <section
          aria-labelledby="next-action"
          className="flex flex-col gap-2 bg-accent p-4 text-accent-foreground"
        >
          <h3 id="next-action">
            <Mono className="text-accent-ink">Prochaine action</Mono>
          </h3>
          {person.followUp ? (
            <>
              <span className="text-[0.9375rem]">{person.followUp.reason}</span>
              <span
                className={cn(
                  "text-[0.8125rem]",
                  person.followUp.status === "overdue"
                    ? "text-destructive"
                    : "text-muted-foreground"
                )}
              >
                {person.followUp.status === "done"
                  ? "faite aujourd’hui"
                  : followUpWhen(person.followUp)}
              </span>
              {!planning && (
                <Button
                  variant="accent-outline"
                  size="sm"
                  className="h-8 self-start px-3"
                  onClick={startPlanning}
                >
                  Modifier
                </Button>
              )}
            </>
          ) : (
            <>
              <span className="text-[0.9375rem]">Aucune relance prévue</span>
              <span className="text-[0.8125rem] text-muted-foreground">
                Ajoute-en une avec « Planifier une relance » si besoin.
              </span>
            </>
          )}
        </section>
      )}

      {person.archived && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-input bg-muted p-4">
          <span className="flex flex-col gap-1">
            <Mono>
              Archivé
              {person.archivedAt ? ` · ${formatDay(person.archivedAt)}` : ""}
            </Mono>
            <span className="text-sm">
              Masqué d’Aujourd’hui, du Pipeline et des listes.
            </span>
          </span>
          <Button
            variant="outline"
            className="h-10 border-foreground"
            onClick={() =>
              void run(
                () => restorePerson({ data: { id: person.id } }),
                `${person.name} restauré`
              )
            }
          >
            Restaurer
          </Button>
        </div>
      )}

      {person.refused && (
        <div className="flex flex-col gap-2 border border-destructive p-4 text-sm">
          <Mono className="text-destructive">
            Pas intéressé
            {person.refusedOn ? ` · ${formatDay(person.refusedOn)}` : ""}
          </Mono>
          <span>
            Motif :{" "}
            {person.refusalReason
              ? reasonLabels[person.refusalReason]
              : "non précisé"}
          </span>
          <span>
            Sorti du pipeline. Choisis une étape ci-dessus puis Enregistrer pour
            le relancer.
          </span>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="about"
          className="font-mono text-[0.75rem] font-medium tracking-[0.08em] text-muted-foreground uppercase italic"
        >
          À savoir
        </Label>
        <form.Field name="about">
          {(field) => (
            <Textarea
              id="about"
              rows={2}
              placeholder="Ce qui reste vrai d’un appel à l’autre : horaires, décideur, préférences…"
              value={field.state.value ?? person.about ?? ""}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
            />
          )}
        </form.Field>
      </div>

      <section aria-labelledby="history" className="flex flex-col gap-3">
        <h3 id="history">
          <Mono>Historique</Mono>
        </h3>
        {person.history.length === 0 ? (
          <p className="text-sm text-muted-foreground">Rien pour l’instant.</p>
        ) : (
          <ol className="flex flex-col gap-3.5 border-l border-border pl-4">
            {person.history.map((entry) => (
              <li key={entry.id} className="flex flex-col gap-0.5">
                <span className="font-mono text-[0.75rem] text-muted-foreground">
                  {formatDay(entry.date)}
                </span>
                <span>{entry.text}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="note">Compte rendu de l’appel</Label>
        <form.Field name="note">
          {(field) => (
            <Textarea
              id="note"
              rows={3}
              placeholder="Ce qui s’est dit…"
              value={field.state.value ?? ""}
              onChange={(event) =>
                field.handleChange(event.target.value || undefined)
              }
              onBlur={field.handleBlur}
            />
          )}
        </form.Field>
      </div>

      {planning && (
        <fieldset className="flex flex-col gap-3 border border-foreground p-4">
          <legend className="sr-only">Prochaine relance</legend>
          <Mono>Prochaine relance</Mono>
          <form.Field name="followUpReason">
            {(field) => {
              const error = field.state.meta.errors[0]?.message
              return (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="planReason">Motif</Label>
                  <Input
                    id="planReason"
                    placeholder="Ex. appel pour valider le devis"
                    value={field.state.value ?? ""}
                    onChange={(event) => field.handleChange(event.target.value)}
                    onBlur={field.handleBlur}
                    aria-invalid={error ? true : undefined}
                  />
                  {error && <p className="text-xs text-destructive">{error}</p>}
                </div>
              )
            }}
          </form.Field>
          <form.Field name="followUpDate">
            {(field) => {
              const error = field.state.meta.errors[0]?.message
              return (
                <>
                  <ToggleGroup
                    aria-label="Échéance rapide"
                    variant="outline"
                    value={field.state.value ? [field.state.value] : []}
                    onValueChange={(value: string[]) =>
                      field.handleChange(value[0] || undefined)
                    }
                    className="flex-wrap gap-1.5"
                  >
                    {person.dueShortcuts.map((shortcut) => (
                      <ToggleGroupItem
                        key={shortcut.kind}
                        value={shortcut.date}
                        className="h-9 px-3"
                      >
                        {shortcutLabel(shortcut)}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="planDate">Ou une date</Label>
                      <Input
                        id="planDate"
                        type="date"
                        value={field.state.value ?? ""}
                        onChange={(event) =>
                          field.handleChange(event.target.value || undefined)
                        }
                        onBlur={field.handleBlur}
                        aria-invalid={error ? true : undefined}
                      />
                      {error && (
                        <p className="text-xs text-destructive">{error}</p>
                      )}
                    </div>
                    <form.Field name="followUpTime">
                      {(time) => (
                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor="planTime">Heure (facultatif)</Label>
                          <Input
                            id="planTime"
                            type="time"
                            value={time.state.value ?? ""}
                            onChange={(event) =>
                              time.handleChange(event.target.value)
                            }
                            onBlur={time.handleBlur}
                          />
                        </div>
                      )}
                    </form.Field>
                  </div>
                </>
              )
            }}
          </form.Field>
        </fieldset>
      )}

      {dropping && (
        <fieldset className="flex flex-col gap-3 border border-destructive p-4">
          <legend className="sr-only">Motif</legend>
          <Mono className="text-destructive">
            {isClient
              ? "Pourquoi le projet est abandonné ?"
              : "Pourquoi pas intéressé ?"}
          </Mono>
          <ToggleGroup
            aria-label="Motif"
            variant="outline"
            value={dropReason ? [dropReason] : []}
            onValueChange={(value: string[]) =>
              setDropReason((value[0] as RefusalReason | undefined) ?? null)
            }
            className="flex-wrap gap-1.5"
          >
            {Object.entries(reasonLabels).map(([value, label]) => (
              <ToggleGroupItem key={value} value={value} className="h-9 px-3">
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <div className="flex gap-2">
            <Button
              variant="destructive"
              disabled={!dropReason}
              onClick={() => {
                if (!dropReason) return
                void run(
                  () =>
                    dropProject({
                      data: { id: person.id, reason: dropReason }
                    }),
                  isClient
                    ? `${person.name} : projet abandonné, reste client`
                    : `${person.name} : pas intéressé, sorti du pipeline`
                ).then((done) => done && setDropping(false))
              }}
            >
              Confirmer
            </Button>
            <Button variant="outline" onClick={() => setDropping(false)}>
              Annuler
            </Button>
          </div>
        </fieldset>
      )}

      <div className="flex flex-wrap gap-2">
        <Button disabled={!dirty} onClick={() => void form.handleSubmit()}>
          Enregistrer
        </Button>
        {(planning || shownStage !== "signed") &&
          (planning ? (
            <Button variant="outline" aria-expanded onClick={stopPlanning}>
              {person.followUp ? "Garder la relance actuelle" : "Sans relance"}
            </Button>
          ) : (
            <Button
              variant="outline"
              aria-expanded={false}
              onClick={startPlanning}
            >
              {person.followUp
                ? "Modifier la relance"
                : "+ Planifier une relance"}
            </Button>
          ))}
        {person.canDrop && !dropping && (
          <Button
            variant="outline"
            className="border-destructive text-destructive hover:text-destructive"
            onClick={() => {
              setDropReason(null)
              setDropping(true)
              stopPlanning()
            }}
          >
            {isClient ? "Projet abandonné" : "Pas intéressé"}
          </Button>
        )}
        {person.canFinish && (
          <Button
            variant="outline"
            className="border-status-won text-status-won hover:text-status-won"
            onClick={() =>
              void run(
                () => finishProject({ data: { id: person.id } }),
                `${person.name} : projet terminé${person.amount === null ? "" : ` (${formatAmount(person.amount)})`}`
              )
            }
          >
            Projet terminé
          </Button>
        )}
      </div>

      {!person.archived && (
        <Button
          variant="link"
          className="h-9 self-start px-0 text-xs text-muted-foreground underline"
          onClick={() =>
            void run(
              () => archivePerson({ data: { id: person.id } }),
              `${person.name} archivé : retrouvable dans « Archivés »`
            )
          }
        >
          Archiver cette fiche
        </Button>
      )}

      <PersonFormDialog
        mode={{ kind: "edit", person }}
        open={editing}
        onOpenChange={setEditing}
        onCreate={async (data) => createPerson({ data })}
        onEdit={async (data) => editPersonDetails({ data })}
        onSaved={async () => {
          toast.success(`${person.name} : coordonnées enregistrées`)
          await router.invalidate()
        }}
        onFindDuplicate={(data) => findDuplicate({ data })}
        onOpenDuplicate={(duplicate) => {
          setEditing(false)
          void open(duplicate.id)
        }}
      />
    </>
  )
}
