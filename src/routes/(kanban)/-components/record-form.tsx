import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { fieldErrorsFrom, type FieldErrors } from "@/lib/field-errors"
import type { RecordInput } from "@/services/record.validator"

type Field = keyof typeof RecordInput.Encoded

const fields: ReadonlyArray<{
  name: Field
  label: string
  type: string
  optional?: boolean
  wide?: boolean
}> = [
  { name: "firstName", label: "Prénom", type: "text" },
  { name: "lastName", label: "Nom", type: "text" },
  { name: "email", label: "Email", type: "email", wide: true },
  { name: "phone", label: "Téléphone", type: "tel" },
  { name: "company", label: "Entreprise", type: "text", optional: true }
]

export function RecordForm({
  onSubmit,
  onCreated,
  onCancel
}: {
  onSubmit: (input: typeof RecordInput.Encoded) => Promise<unknown>
  onCreated: () => Promise<void> | void
  onCancel?: () => void
}) {
  const [errors, setErrors] = useState<FieldErrors>({})
  const [failed, setFailed] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const value = (name: Field) => {
      const entry = data.get(name)
      return typeof entry === "string" ? entry : ""
    }

    try {
      await onSubmit({
        firstName: value("firstName"),
        lastName: value("lastName"),
        email: value("email"),
        phone: value("phone"),
        company: value("company")
      })
    } catch (error) {
      const fieldErrors = fieldErrorsFrom(error)
      setErrors(fieldErrors ?? {})
      setFailed(!fieldErrors)
      return
    }

    form.reset()
    setErrors({})
    setFailed(false)
    await onCreated()
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      className="flex flex-col gap-6"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {fields.map(({ name, label, type, optional, wide }) => {
          const error = errors[name]
          return (
            <div
              key={name}
              className={
                wide
                  ? "flex flex-col gap-1.5 sm:col-span-2"
                  : "flex flex-col gap-1.5"
              }
            >
              <Label htmlFor={name}>
                {label}
                {optional && (
                  <span className="font-normal text-muted-foreground">
                    {" "}
                    (facultatif)
                  </span>
                )}
              </Label>
              <Input
                id={name}
                name={name}
                type={type}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${name}-error` : undefined}
              />
              {error && (
                <p id={`${name}-error`} className="text-xs text-destructive">
                  {error}
                </p>
              )}
            </div>
          )
        })}
      </div>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          Impossible d'ajouter la fiche. Réessayez.
        </p>
      )}
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Annuler
          </Button>
        )}
        <Button type="submit">Ajouter</Button>
      </div>
    </form>
  )
}
