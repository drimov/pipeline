// Agent `tools` cannot restrict Bash per command, so the read-only agents run this PreToolUse hook (#38).
import { readFileSync } from "node:fs"

const allowedByAgent = {
  review: [/^gh api\b/, /^git (-C \S+ )?(log|diff|show)\b/],
  security: [
    /^gh api\b/,
    /^git (-C \S+ )?(log|ls-files|grep|show)\b/,
    /^pnpm audit\b/
  ]
}
const filter = /^(head|tail|grep|jq|wc|sort|uniq|cut)\b/
const shellControl = ";&<>\n"
const ghWriteMethod = /(^|\s)(-X(?:\s+|=)?|--method(?:\s+|=))(?!\s|GET\b)/i
const ghBodyField = /(^|\s)(-[fF]|--field|--raw-field|--input)/
const ghExplicitGet = /(^|\s)(-X(?:\s+|=)?|--method(?:\s+|=))GET\b/i
const sortOutput = /(^|\s)(-[A-Za-z]*o|--output)/
const writingOption =
  /(^|\s)(--output|--open-files-in-pager|--fix)(\s|=|$)|(^|\s)-O/

function splitPipeline(command) {
  const parts = [""]
  let quote = null
  for (let i = 0; i < command.length; i++) {
    const char = command[i]
    if (char === "\\") return null
    const executes = char === "`" || (char === "$" && command[i + 1] === "(")
    if (quote === "'") {
      if (char === "'") quote = null
    } else if (quote === '"') {
      if (executes) return null
      if (char === '"') quote = null
    } else if (char === "'" || char === '"') {
      quote = char
    } else if (executes || shellControl.includes(char)) {
      return null
    } else if (char === "|") {
      parts.push("")
      continue
    }
    parts[parts.length - 1] += char
  }
  return quote ? null : parts.map((part) => part.trim())
}

function writesThroughFilter(part) {
  if (part.startsWith("sort")) return sortOutput.test(part)
  if (part.startsWith("uniq"))
    return (
      part
        .split(/\s+/)
        .slice(1)
        .filter((arg) => !arg.startsWith("-")).length > 1
    )
  return false
}

function refusal(agent, command) {
  const allowed = allowedByAgent[agent]
  if (!allowed) return `unknown agent "${agent}"`
  const parts = splitPipeline(command)
  if (!parts) return "no command chaining, redirection or substitution"
  const [first, ...filters] = parts
  if (!allowed.some((pattern) => pattern.test(first)))
    return `not allowed for ${agent}: ${first}`
  if (filters.some((part) => !filter.test(part)))
    return "pipe only into head, tail, grep, jq, wc, sort, uniq or cut"
  if (filters.some(writesThroughFilter))
    return "sort -o and uniq with an output file write files"
  if (writingOption.test(first))
    return "this option writes files or runs a command"
  if (first.startsWith("gh api")) {
    if (ghWriteMethod.test(first)) return "gh api is read-only here: GET only"
    if (ghBodyField.test(first) && !ghExplicitGet.test(first))
      return "gh api fields imply POST: add -X GET"
  }
  return null
}

const agent = process.argv[2]
const { tool_input: toolInput } = JSON.parse(readFileSync(0, "utf8"))
const reason = refusal(agent, (toolInput?.command ?? "").trim())
if (reason) {
  process.stderr.write(`Blocked (${agent} is read-only): ${reason}\n`)
  process.exit(2)
}
