import {
  useState,
  type FocusEvent,
  type FormEvent,
  type ReactNode
} from "react"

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
import { fieldErrorsFrom, type FieldErrors } from "@/lib/field-errors"
import { validate } from "@/lib/validate"
import { sourceLabels } from "@/routes/-components/labels"
import type {
  Duplicate,
  PersonDetail,
  PersonType,
  Source
} from "@/services/person.service"
import {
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
  const [type, setType] = useState<PersonType>(
    editing?.type ?? (mode.kind === "create" ? mode.defaultType : "prospect")
  )
  const [source, setSource] = useState<Source | "">(editing?.source ?? "")
  const [followUp, setFollowUp] = useState<FollowUpChoice>("none")
  const [errors, setErrors] = useState<FieldErrors>({})
  const [failed, setFailed] = useState(false)
  const [duplicate, setDuplicate] = useState<Duplicate | null>(null)

  const text = (data: FormData, name: string) => {
    const value = data.get(name)
    return typeof value === "string" ? value : ""
  }

  async function checkDuplicate(form: HTMLFormElement | null) {
    if (!form) return
    const data = new FormData(form)
    setDuplicate(
      await onFindDuplicate({
        excludeId: editing?.id,
        firstName: text(data, "firstName"),
        lastName: text(data, "lastName"),
        phone: text(data, "phone"),
        email: text(data, "email")
      })
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const details = {
      firstName: text(data, "firstName"),
      lastName: text(data, "lastName"),
      company: text(data, "company"),
      phone: text(data, "phone"),
      email: text(data, "email"),
      source: source || undefined,
      referredBy: text(data, "referredBy"),
      clientSince: text(data, "clientSince")
    }
    try {
      if (editing) {
        const result = await validate(personDetailsInputValidator, {
          id: editing.id,
          ...details
        })
        if (!result.ok) return setErrors(result.errors)
        await onEdit(result.value)
        await onSaved({ id: editing.id, type: editing.type, followUp: "none" })
      } else {
        const result = await validate(newPersonInputValidator, {
          type,
          ...details,
          followUp,
          followUpDate: text(data, "followUpDate") || undefined,
          followUpReason: text(data, "followUpReason")
        })
        if (!result.ok) return setErrors(result.errors)
        const id = await onCreate(result.value)
        await onSaved({ id, type, followUp })
      }
    } catch (error) {
      const fieldErrors = fieldErrorsFrom(error)
      setErrors(fieldErrors ?? {})
      setFailed(!fieldErrors)
      return
    }
    onOpenChange(false)
  }

  const input = (name: string) => ({
    id: name,
    name,
    onBlur: ["firstName", "lastName", "phone", "email"].includes(name)
      ? (event: FocusEvent<HTMLInputElement>) =>
          void checkDuplicate(event.currentTarget.form)
      : undefined,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined
  })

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
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-5"
      >
        {!editing && (
          <ToggleGroup
            aria-label="Type"
            variant="outline"
            spacing={0}
            value={[type]}
            onValueChange={(value: string[]) => {
              const next = value[0]
              if (next === "prospect" || next === "client") setType(next)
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="firstName" label="Prénom" error={errors.firstName}>
            <Input {...input("firstName")} defaultValue={editing?.firstName} />
          </Field>
          <Field id="lastName" label="Nom" error={errors.lastName}>
            <Input {...input("lastName")} defaultValue={editing?.lastName} />
          </Field>
          <Field
            id="company"
            label="Entreprise (facultatif)"
            className="flex flex-col gap-1.5 sm:col-span-2"
          >
            <Input
              {...input("company")}
              defaultValue={editing?.company ?? ""}
            />
          </Field>
          <Field id="phone" label="Téléphone" error={errors.phone}>
            <Input
              {...input("phone")}
              type="tel"
              defaultValue={editing?.phone ?? ""}
            />
          </Field>
          <Field id="email" label="Email" error={errors.email}>
            <Input
              {...input("email")}
              type="email"
              defaultValue={editing?.email ?? ""}
            />
          </Field>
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
        {type === "client" && (
          <Field
            id="clientSince"
            label="Client depuis (facultatif)"
            error={errors.clientSince}
          >
            <Input
              {...input("clientSince")}
              type="month"
              defaultValue={editing?.clientSince ?? ""}
            />
          </Field>
        )}
        {!editing && (
          <div className="flex flex-col gap-3">
            <Field id="followUp" label="Première relance">
              <Select
                items={followUpItems}
                value={followUp}
                onValueChange={(value) => setFollowUp(value as FollowUpChoice)}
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
            {followUp === "date" && (
              <Field id="followUpDate" label="Date" error={errors.followUpDate}>
                <Input {...input("followUpDate")} type="date" />
              </Field>
            )}
            {followUp !== "none" && (
              <Field id="followUpReason" label="Motif (facultatif)">
                <Input
                  {...input("followUpReason")}
                  placeholder={
                    type === "client"
                      ? "Prendre des nouvelles"
                      : "Premier appel"
                  }
                />
              </Field>
            )}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="source" label="D’où vient la personne ?">
            <Select
              items={sourceLabels}
              value={source || null}
              onValueChange={(value) => setSource((value as Source) ?? "")}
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
          {source === "referral" && (
            <Field id="referredBy" label="Recommandé par">
              <Input
                {...input("referredBy")}
                placeholder="Ex. Hugo Faure"
                defaultValue={editing?.referredBy ?? ""}
              />
            </Field>
          )}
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
