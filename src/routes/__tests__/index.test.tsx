import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { createInMemoryRecordRepository } from "@/data/record-repository-fake";
import { Route } from "@/routes/index";
import { createRecordService } from "@/services/record-service";

const { getBoard } = vi.hoisted(() => ({ getBoard: vi.fn() }));

vi.mock("@/services/record-server", () => ({ getBoard, createRecord: vi.fn() }));

function renderIndex() {
  const rootRoute = createRootRoute();
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    loader: Route.options.loader,
    component: Route.options.component,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  render(<RouterProvider router={router} />);
}

describe("Page kanban", () => {
  it("affiche les fiches enregistrées, relues par le loader au chargement", async () => {
    const service = createRecordService(
      createInMemoryRecordRepository(),
      new Date("2026-12-03T10:00:00Z"),
    );
    await service.create({
      firstName: "Ana",
      lastName: "Durand",
      email: "ana@exemple.fr",
      phone: "0601020304",
    });
    getBoard.mockResolvedValue(await service.getBoard());

    renderIndex();

    const prospect = within(await screen.findByRole("region", { name: "Prospect" }));
    expect(prospect.getByText("Ana Durand")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "Pipeline" })).toBeTruthy();
  });
});
