export type InMemoryTable<Row extends { id: string }> = ReturnType<
  typeof createInMemoryTable<Row>
>

export function createInMemoryTable<Row extends { id: string }>(
  rows: readonly Row[]
) {
  const table: Row[] = rows.map((row) => ({ ...row }))

  function find(id: string): Row {
    const row = table.find((candidate) => candidate.id === id)
    if (!row) throw new Error(`Ligne introuvable : ${id}`)
    return row
  }

  return {
    all: (): Row[] => table.map((row) => ({ ...row })),
    get: (id: string): Row | undefined => {
      const row = table.find((candidate) => candidate.id === id)
      return row && { ...row }
    },
    insert: (input: Omit<Row, "id">): Row => {
      const row = { ...input, id: crypto.randomUUID() } as Row
      table.push(row)
      return { ...row }
    },
    update: (id: string, patch: Partial<Omit<Row, "id">>): Row => {
      Object.assign(find(id), patch)
      return { ...find(id) }
    },
    remove: (id: string): void => {
      table.splice(table.indexOf(find(id)), 1)
    }
  }
}
