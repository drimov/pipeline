import type { FieldErrors } from "@/lib/field-errors"

type Issue = {
  readonly message: string
  readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }>
}

type Result<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<Issue> }

export type StandardValidator<Output> = {
  readonly "~standard": {
    readonly validate: (
      input: unknown
    ) => Result<Output> | Promise<Result<Output>>
  }
}

export type Validated<Output> =
  | { ok: true; value: Output }
  | { ok: false; errors: FieldErrors }

export async function validate<Output>(
  validator: StandardValidator<Output>,
  input: unknown
): Promise<Validated<Output>> {
  const result = await validator["~standard"].validate(input)
  if (!result.issues) return { ok: true, value: result.value }
  const errors: FieldErrors = {}
  for (const { path, message } of result.issues) {
    const first = path?.[0]
    const key = typeof first === "object" && first !== null ? first.key : first
    errors[String(key ?? "form")] ??= message
  }
  return { ok: false, errors }
}
