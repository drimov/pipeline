import {
  useForm,
  useSelector,
  type StandardSchemaV1
} from "@tanstack/react-form"
import { useState, type ComponentProps, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog"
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
import { sourceLabels } from "@/routes/-components/labels"
import type {
  Duplicate,
  PersonDetail,
  PersonType,
  Source
} from "@/services/person.service"
import {
  decodeNewPersonInput,
  decodePersonDetailsInput,
  newPersonInputValidator,
  personDetailsInputValidator,
  type DuplicateQueryInput,
  type NewPersonInput,
  type PersonDetailsInput
} from "@/services/person.validator"

type FollowUpChoice = NewPersonInput["followUp"]

const followUpItems: Record<FollowUpChoice, string> = {
  none: "Pas de relance",
  today: "Aujourd’hui",
  tomorrow: "Demain",
  date: "Choisir une date…"
}

const duplicateMatch: Record<Duplicate["match"], string> = {
  phone: "même téléphone",
  email: "même email",
  name: "même nom"
}

export type PersonFormMode =
  | { kind: "create"; defaultType: PersonType }
  | { kind: "edit"; person: PersonDetail }

export type PersonFormProps = {
  mode: PersonFormMode
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (input: NewPersonInput) => Promise<string>
  onEdit: (input: PersonDetailsInput) => Promise<void>
  onSaved: (result: {
    id: string
    type: PersonType
    followUp: FollowUpChoice
  }) => Promise<void> | void
  onFindDuplicate: (query: DuplicateQueryInput) => Promise<Duplicate | null>
  onOpenDuplicate: (duplicate: Duplicate) => void
}

function Field({
  id,
  label,
  error,
  className,
  children
}: {
  id: string
  label: string
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={className ?? "flex flex-col gap-1.5"}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export function PersonFormDialog(props: PersonFormProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90dvh] gap-6 overflow-y-auto">
        {props.open && <PersonForm {...props} />}
      </DialogContent>
    </Dialog>
  )
}

type PersonFormValues = Partial<
  (typeof NewPersonInput)["Encoded"] & (typeof PersonDetailsInput)["Encoded"]
>

const duplicateFields: ReadonlyArray<string> = [
  "firstName",
  "lastName",
  "phone",
  "email"
]

function PersonForm({
  mode,
  onOpenChange,
  onCreate,
  onEdit,
  onSaved,
  onFindDuplicate,
  onOpenDuplicate
}: PersonFormProps) {
  const editing = mode.kind === "edit" ? mode.person : null
  const [failed, setFailed] = useState(false)
  const [duplicate, setDuplicate] = useState<Duplicate | null>(null)

  const defaultValues: PersonFormValues = {
    id: editing?.id,
    type:
      editing?.type ?? (mode.kind === "create" ? mode.defaultType : "prospect"),
    firstName: editing?.firstName ?? "",
    lastName: editing?.lastName ?? "",
    company: editing?.company ?? "",
    phone: editing?.phone ?? "",
    email: editing?.email ?? "",
    source: editing?.source ?? undefined,
    referredBy:
      editing?.source === "referral" ? (editing.referredBy ?? "") : "",
    clientSince: editing?.clientSince ?? "",
    followUp: "none",
    followUpDate: undefined,
    followUpReason: ""
  }

  const validator: StandardSchemaV1<PersonFormValues> = editing
    ? personDetailsInputValidator
    : newPersonInputValidator

  const form = useForm({
    defaultValues,
    validators: { onSubmit: validator },
    listeners: {
      onBlur: ({ fieldApi, formApi }) => {
        if (!duplicateFields.includes(fieldApi.name)) return
        const { firstName, lastName, phone, email } = formApi.state.values
        void onFindDuplicate({
          excludeId: editing?.id,
          firstName,
          lastName,
          phone,
          email
        }).then(setDuplicate)
      }
    },
    onSubmit: async ({ value }) => {
      try {
        if (editing) {
          await onEdit(decodePersonDetailsInput(value))
          await onSaved({
            id: editing.id,
            type: editing.type,
            followUp: "none"
          })
        } else {
          const input = decodeNewPersonInput(value)
          const id = await onCreate(input)
          await onSaved({ id, type: input.type, followUp: input.followUp })
        }
      } catch {
        setFailed(true)
        return
      }
      onOpenChange(false)
    }
  })

  const type = useSelector(form.store, (state) => state.values.type)
  const source = useSelector(form.store, (state) => state.values.source)
  const followUp = useSelector(form.store, (state) => state.values.followUp)

  const textField = (
    name:
      | "firstName"
      | "lastName"
      | "company"
      | "phone"
      | "email"
      | "referredBy"
      | "clientSince"
      | "followUpReason",
    label: string,
    inputProps: ComponentProps<typeof Input> = {},
    className?: string
  ) => (
    <form.Field name={name}>
      {(field) => {
        const error = field.state.meta.errors[0]?.message
        return (
          <Field id={name} label={label} error={error} className={className}>
            <Input
              {...inputProps}
              id={name}
              name={name}
              value={field.state.value ?? ""}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${name}-error` : undefined}
            />
          </Field>
        )
      }}
    </form.Field>
  )

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-serif text-3xl font-normal italic">
          {editing ? "Modifier la personne" : "Nouvelle personne"}
        </DialogTitle>
        <DialogDescription>
          {editing
            ? "Les coordonnées sont mises à jour partout."
            : type === "client"
              ? "Quelqu’un avec qui tu as déjà travaillé. Il n’entre pas dans le pipeline."
              : "Quelqu’un à démarcher. Il entre dans le pipeline en « À contacter »."}
        </DialogDescription>
      </DialogHeader>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void form.handleSubmit()
        }}
        className="flex flex-col gap-5"
      >
        {!editing && (
          <form.Field
            name="type"
            listeners={{
              onChange: ({ value }) => {
                if (value !== "client") form.setFieldValue("clientSince", "")
              }
            }}
          >
            {(field) => (
              <ToggleGroup
                aria-label="Type"
                variant="outline"
                spacing={0}
                value={field.state.value ? [field.state.value] : []}
                onValueChange={(value: string[]) => {
                  const next = value[0]
                  if (next === "prospect" || next === "client")
                    field.handleChange(next)
                }}
                className="w-full"
              >
                <ToggleGroupItem value="prospect" className="h-10 flex-1">
                  Prospect
                </ToggleGroupItem>
                <ToggleGroupItem value="client" className="h-10 flex-1">
                  Client existant
                </ToggleGroupItem>
              </ToggleGroup>
            )}
          </form.Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {textField("firstName", "Prénom")}
          {textField("lastName", "Nom")}
          {textField(
            "company",
            "Entreprise (facultatif)",
            {},
            "flex flex-col gap-1.5 sm:col-span-2"
          )}
          {textField("phone", "Téléphone", { type: "tel" })}
          {textField("email", "Email", { type: "email" })}
        </div>
        <p className="-mt-2 text-xs text-muted-foreground">
          Au moins un téléphone ou un email.
        </p>
        {duplicate && (
          <output className="flex flex-wrap items-center justify-between gap-2 border border-status-negotiation px-3 py-2 text-sm">
            <span>
              <strong className="font-semibold">Doublon possible :</strong>{" "}
              {duplicate.name} existe déjà ({duplicateMatch[duplicate.match]}
              {duplicate.archived ? ", archivé" : ""}).
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenDuplicate(duplicate)}
            >
              Voir sa fiche
            </Button>
          </output>
        )}
        {type === "client" &&
          textField("clientSince", "Client depuis (facultatif)", {
            type: "month"
          })}
        {!editing && (
          <div className="flex flex-col gap-3">
            <form.Field
              name="followUp"
              listeners={{
                onChange: ({ value }) => {
                  if (value !== "date")
                    form.setFieldValue("followUpDate", undefined)
                  if (value === "none") form.setFieldValue("followUpReason", "")
                }
              }}
            >
              {(field) => (
                <Field id="followUp" label="Première relance">
                  <Select
                    items={followUpItems}
                    value={field.state.value}
                    onValueChange={(value) =>
                      field.handleChange(value as FollowUpChoice)
                    }
                  >
                    <SelectTrigger id="followUp" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(followUpItems).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            </form.Field>
            {followUp === "date" && (
              <form.Field name="followUpDate">
                {(field) => {
                  const error = field.state.meta.errors[0]?.message
                  return (
                    <Field id="followUpDate" label="Date" error={error}>
                      <Input
                        id="followUpDate"
                        name="followUpDate"
                        type="date"
                        value={field.state.value ?? ""}
                        onChange={(event) =>
                          field.handleChange(event.target.value || undefined)
                        }
                        onBlur={field.handleBlur}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={
                          error ? "followUpDate-error" : undefined
                        }
                      />
                    </Field>
                  )
                }}
              </form.Field>
            )}
            {followUp !== "none" &&
              textField("followUpReason", "Motif (facultatif)", {
                placeholder:
                  type === "client" ? "Prendre des nouvelles" : "Premier appel"
              })}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field
            name="source"
            listeners={{
              onChange: ({ value }) =>
                form.setFieldValue(
                  "referredBy",
                  value === "referral" ? (editing?.referredBy ?? "") : ""
                )
            }}
          >
            {(field) => (
              <Field id="source" label="D’où vient la personne ?">
                <Select
                  items={sourceLabels}
                  value={field.state.value ?? null}
                  onValueChange={(value) =>
                    field.handleChange((value as Source | null) ?? undefined)
                  }
                >
                  <SelectTrigger id="source" className="w-full">
                    <SelectValue placeholder="Choisir…" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(sourceLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          </form.Field>
          {source === "referral" &&
            textField("referredBy", "Recommandé par", {
              placeholder: "Ex. Hugo Faure"
            })}
        </div>
        {failed && (
          <p role="alert" className="text-sm text-destructive">
            Impossible d’enregistrer. Réessaie.
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Annuler
          </Button>
          <Button type="submit">
            {editing
              ? "Enregistrer"
              : followUp === "today"
                ? "Ajouter et appeler aujourd’hui"
                : "Ajouter"}
          </Button>
        </div>
      </form>
    </>
  )
}
