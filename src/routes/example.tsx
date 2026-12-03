import { createFileRoute } from "@tanstack/react-router";

import { ExampleList } from "@/routes/-components/example-list";
import { listExamples } from "@/services/example-server";

export const Route = createFileRoute("/example")({
  loader: () => listExamples(),
  component: ExamplePage,
});

function ExamplePage() {
  const items = Route.useLoaderData();

  return (
    <main className="flex flex-col items-start gap-4 p-8">
      <h1 className="text-3xl font-bold">Exemple</h1>
      <ExampleList items={items} />
    </main>
  );
}
