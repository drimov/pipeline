export type FieldErrors = Partial<Record<string, string>>

function isIssue(
  value: unknown
): value is { path: [string, ...unknown[]]; message: string } {
  if (typeof value !== "object" || value === null) return false
  const { path, message } = value as { path?: unknown; message?: unknown }
  return (
    Array.isArray(path) &&
    typeof path[0] === "string" &&
    typeof message === "string"
  )
}

function parse(message: string): unknown {
  try {
    return JSON.parse(message)
  } catch {
    return undefined
  }
}

export function fieldErrorsFrom(error: unknown): FieldErrors | undefined {
  if (!(error instanceof Error)) return undefined
  const issues = parse(error.message)
  if (!Array.isArray(issues) || !issues.every(isIssue)) return undefined

  const errors: FieldErrors = {}
  for (const { path, message } of issues) errors[path[0]] ??= message
  return errors
}
