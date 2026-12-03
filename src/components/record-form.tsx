import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fieldErrorsFrom, type FieldErrors } from "@/lib/field-errors";
import type { RecordInput } from "@/services/record-service";

type Field = keyof typeof RecordInput.Encoded;

const fields: ReadonlyArray<{ name: Field; label: string; type: string }> = [
  { name: "firstName", label: "Prénom", type: "text" },
  { name: "lastName", label: "Nom", type: "text" },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Téléphone", type: "tel" },
  { name: "company", label: "Entreprise (facultatif)", type: "text" },
];

export function RecordForm({
  onSubmit,
  onCreated,
}: {
  onSubmit: (input: typeof RecordInput.Encoded) => Promise<unknown>;
  onCreated: () => Promise<void> | void;
}) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (name: Field) => {
      const entry = data.get(name);
      return typeof entry === "string" ? entry : "";
    };

    try {
      await onSubmit({
        firstName: value("firstName"),
        lastName: value("lastName"),
        email: value("email"),
        phone: value("phone"),
        company: value("company"),
      });
    } catch (error) {
      const fieldErrors = fieldErrorsFrom(error);
      setErrors(fieldErrors ?? {});
      setFailed(!fieldErrors);
      return;
    }

    form.reset();
    setErrors({});
    setFailed(false);
    await onCreated();
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      className="grid items-start gap-4 md:grid-cols-[repeat(5,1fr)_auto]"
    >
      {fields.map(({ name, label, type }) => {
        const error = errors[name];
        return (
          <div key={name} className="flex flex-col gap-2">
            <Label htmlFor={name}>{label}</Label>
            <Input
              id={name}
              name={name}
              type={type}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${name}-error` : undefined}
            />
            {error && (
              <p id={`${name}-error`} className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
        );
      })}
      <Button type="submit" className="self-end">
        Ajouter
      </Button>
      {failed && (
        <p role="alert" className="text-sm text-destructive md:col-span-full">
          Impossible d'ajouter la fiche. Réessayez.
        </p>
      )}
    </form>
  );
}
