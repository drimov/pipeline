import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Schema } from "effect";
import { useState } from "react";
import { describe, expect, it } from "vite-plus/test";

import { KanbanBoard } from "@/components/kanban-board";
import { RecordForm } from "@/components/record-form";
import { createInMemoryRecordRepository } from "@/data/record-repository-fake";
import { type Board, RecordInput, createRecordService } from "@/services/record-service";

const validator = Schema.toStandardSchemaV1(RecordInput, { parseOptions: { errors: "all" } });

async function renderKanban() {
  const service = createRecordService(
    createInMemoryRecordRepository(),
    new Date("2026-12-03T10:00:00Z"),
  );

  // Mirrors createServerFn: a failed validator throws its issues as JSON.
  async function submit(input: typeof RecordInput.Encoded) {
    const result = await validator["~standard"].validate(input);
    if (result.issues) throw new Error(JSON.stringify(result.issues, undefined, 2));
    return service.create(result.value);
  }

  function Kanban({ initialBoard }: { initialBoard: Board }) {
    const [board, setBoard] = useState(initialBoard);
    return (
      <>
        <RecordForm onSubmit={submit} onCreated={async () => setBoard(await service.getBoard())} />
        <KanbanBoard board={board} />
      </>
    );
  }

  render(<Kanban initialBoard={await service.getBoard()} />);
  return userEvent.setup();
}

const labels = {
  firstName: "Prénom",
  lastName: "Nom",
  email: "Email",
  phone: "Téléphone",
  company: "Entreprise (facultatif)",
};

const complete = {
  firstName: "Ana",
  lastName: "Durand",
  email: "ana@exemple.fr",
  phone: "0601020304",
  company: "Atelier Durand",
};

type Field = keyof typeof labels;

async function fill(
  user: ReturnType<typeof userEvent.setup>,
  values: Partial<Record<Field, string>>,
) {
  for (const [field, value] of Object.entries(values)) {
    if (value) await user.type(screen.getByLabelText(labels[field as Field]), value);
  }
}

function column(name: string) {
  return within(screen.getByRole("region", { name }));
}

describe("Kanban · ajouter une fiche", () => {
  it("affiche les quatre colonnes, vides par défaut", async () => {
    await renderKanban();

    for (const name of ["Prospect", "Contact", "Négociation", "Gagné"]) {
      expect(column(name).getByText("Aucune fiche")).toBeTruthy();
    }
  });

  it("place une fiche complète dans la colonne Prospect", async () => {
    const user = await renderKanban();

    await fill(user, complete);
    await user.click(screen.getByRole("button", { name: "Ajouter" }));

    expect(await column("Prospect").findByText("Ana Durand")).toBeTruthy();
    expect(column("Prospect").getByText("Atelier Durand")).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>("Prénom").value).toBe("");
  });

  it.each(["firstName", "lastName", "email", "phone"] as const)(
    "refuse la fiche sans %s et signale le champ",
    async (field) => {
      const user = await renderKanban();

      await fill(user, { ...complete, [field]: "" });
      await user.click(screen.getByRole("button", { name: "Ajouter" }));

      const input = screen.getByLabelText(labels[field]);
      expect(await screen.findByText("Champ obligatoire")).toBeTruthy();
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(input.getAttribute("aria-describedby")).toBe(`${field}-error`);
      expect(column("Prospect").getByText("Aucune fiche")).toBeTruthy();
    },
  );

  it("crée une fiche sans entreprise", async () => {
    const user = await renderKanban();

    await fill(user, { ...complete, company: "" });
    await user.click(screen.getByRole("button", { name: "Ajouter" }));

    expect(await column("Prospect").findByText("Ana Durand")).toBeTruthy();
  });

  it("efface les erreurs une fois la fiche créée", async () => {
    const user = await renderKanban();

    await fill(user, { ...complete, email: "" });
    await user.click(screen.getByRole("button", { name: "Ajouter" }));
    await screen.findByText("Champ obligatoire");
    await user.type(screen.getByLabelText("Email"), complete.email);
    await user.click(screen.getByRole("button", { name: "Ajouter" }));

    await column("Prospect").findByText("Ana Durand");
    expect(screen.queryByText("Champ obligatoire")).toBeNull();
  });
});

describe("RecordForm", () => {
  it("signale un échec sans rapport avec la validation", async () => {
    const user = userEvent.setup();
    render(
      <RecordForm
        onSubmit={async () => {
          throw new Error("Réseau indisponible");
        }}
        onCreated={() => {}}
      />,
    );

    await fill(user, complete);
    await user.click(screen.getByRole("button", { name: "Ajouter" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Impossible d'ajouter la fiche. Réessayez.",
    );
  });
});
