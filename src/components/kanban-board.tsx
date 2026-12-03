import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Board } from "@/services/record-service";

export function KanbanBoard({ board }: { board: Board }) {
  return (
    <div className="grid gap-6 md:grid-cols-4">
      {board.map((column) => (
        <section
          key={column.status}
          aria-labelledby={`column-${column.status}`}
          className="flex flex-col gap-3"
        >
          <h2 id={`column-${column.status}`} className="text-lg font-medium">
            {column.label}
          </h2>
          {column.records.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucune fiche</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {column.records.map((record) => (
                <li key={record.id}>
                  <Card>
                    <CardHeader>
                      <CardTitle>
                        {record.firstName} {record.lastName}
                      </CardTitle>
                      {record.company && <CardDescription>{record.company}</CardDescription>}
                    </CardHeader>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
