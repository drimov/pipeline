import { createFileRoute, useRouter } from "@tanstack/react-router";

import { KanbanBoard } from "@/components/kanban-board";
import { RecordForm } from "@/components/record-form";
import { createRecord, getBoard } from "@/services/record-server";

export const Route = createFileRoute("/")({
  loader: () => getBoard(),
  component: KanbanPage,
});

function KanbanPage() {
  const board = Route.useLoaderData();
  const router = useRouter();

  return (
    <main className="flex flex-col gap-8 p-8">
      <h1 className="text-4xl">Pipeline</h1>
      <RecordForm
        onSubmit={(data) => createRecord({ data })}
        onCreated={() => router.invalidate()}
      />
      <KanbanBoard board={board} />
    </main>
  );
}
