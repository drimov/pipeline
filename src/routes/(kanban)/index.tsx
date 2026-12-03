import { createFileRoute, useRouter } from "@tanstack/react-router";

import { AddRecordDialog } from "@/routes/(kanban)/-components/add-record-dialog";
import { KanbanBoard } from "@/routes/(kanban)/-components/kanban-board";
import { StatusSummary } from "@/routes/(kanban)/-components/status-summary";
import { AppSidebar } from "@/routes/-components/app-sidebar";
import { createRecord, getBoard } from "@/services/record.functions";

export const Route = createFileRoute("/(kanban)/")({
  loader: () => getBoard(),
  component: KanbanPage,
});

function KanbanPage() {
  const board = Route.useLoaderData();
  const router = useRouter();

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <AppSidebar>
        <StatusSummary board={board} />
        <div className="px-3 md:mt-auto">
          <AddRecordDialog
            onSubmit={(data) => createRecord({ data })}
            onCreated={() => router.invalidate()}
          />
        </div>
      </AppSidebar>
      <main className="flex min-w-0 flex-1 flex-col gap-8 p-6 sm:p-10">
        <h1 className="text-4xl">Kanban</h1>
        <KanbanBoard board={board} />
      </main>
    </div>
  );
}
