import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Schema } from "effect";
import { useState } from "react";
import { describe, expect, it } from "vite-plus/test";

import { AddRecordDialog } from "@/routes/(kanban)/-components/add-record-dialog";
import { KanbanBoard } from "@/routes/(kanban)/-components/kanban-board";
import { RecordForm } from "@/routes/(kanban)/-components/record-form";
import { createInMemoryRecordRepository } from "@/data/record-repository-fake";
import { type Board, RecordInput, createRecordService } from "@/services/record-service";

const validator = Schema.toStandardSchemaV1(RecordInput, { parseOptions: { errors: "all" } });

type User = ReturnType<typeof userEvent.setup>;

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
        <AddRecordDialog
          onSubmit={submit}
          onCreated={async () => setBoard(await service.getBoard())}
        />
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

async function openForm(user: User) {
  await user.click(screen.getByRole("button", { name: "Nouvelle fiche" }));
  return within(screen.getByRole("dialog", { name: "Nouvelle fiche" }));
}

async function fill(user: User, values: Partial<Record<Field, string>>) {
  for (const [field, value] of Object.entries(values)) {
    if (value) await user.type(screen.getByLabelText(labels[field as Field]), value);
  }
}

async function submit(user: User) {
  await user.click(screen.getByRole("button", { name: "Ajouter" }));
}

function column(name: string) {
  return within(screen.getByRole("region", { name, hidden: true }));
}

async function dialogClosed() {
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

describe("Kanban · ajouter une fiche", () => {
  it("affiche les quatre colonnes vides, sans formulaire ouvert", async () => {
    await renderKanban();

    for (const name of ["Prospect", "Contact", "Négociation", "Gagné"]) {
      expect(column(name).getByText("Aucune fiche")).toBeTruthy();
    }
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("ouvre le formulaire dans une fenêtre", async () => {
    const user = await renderKanban();

    const dialog = await openForm(user);

    for (const label of Object.values(labels)) {
      expect(dialog.getByLabelText(label)).toBeTruthy();
    }
  });

  it("place une fiche complète dans la colonne Prospect et ferme la fenêtre", async () => {
    const user = await renderKanban();

    await openForm(user);
    await fill(user, complete);
    await submit(user);

    await dialogClosed();
    expect(column("Prospect").getByText("Ana Durand")).toBeTruthy();
    expect(column("Prospect").getByText("Atelier Durand")).toBeTruthy();
  });

  it("affiche sur la carte le statut, l'email et le téléphone, et compte la fiche", async () => {
    const user = await renderKanban();
    expect(column("Prospect").getByText("00")).toBeTruthy();

    await openForm(user);
    await fill(user, complete);
    await submit(user);
    await dialogClosed();

    const prospect = column("Prospect");
    const card = within(prospect.getByRole("article"));
    expect(card.getByText("AD")).toBeTruthy();
    expect(card.getByText("Prospect")).toBeTruthy();
    expect(card.getByText(complete.email)).toBeTruthy();
    expect(card.getByText(complete.phone)).toBeTruthy();
    expect(prospect.getByText("01")).toBeTruthy();
  });

  it("ferme la fenêtre sans créer de fiche quand on annule", async () => {
    const user = await renderKanban();

    await openForm(user);
    await fill(user, complete);
    await user.click(screen.getByRole("button", { name: "Annuler" }));

    await dialogClosed();
    expect(column("Prospect").getByText("Aucune fiche")).toBeTruthy();
  });

  it.each(["firstName", "lastName", "email", "phone"] as const)(
    "refuse la fiche sans %s et signale le champ",
    async (field) => {
      const user = await renderKanban();

      await openForm(user);
      await fill(user, { ...complete, [field]: "" });
      await submit(user);

      const input = screen.getByLabelText(labels[field]);
      expect(await screen.findByText("Champ obligatoire")).toBeTruthy();
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(input.getAttribute("aria-describedby")).toBe(`${field}-error`);
      expect(screen.getByRole("dialog")).toBeTruthy();
      expect(column("Prospect").getByText("Aucune fiche")).toBeTruthy();
    },
  );

  it.each([
    ["firstName", "Lu", "3 caractères minimum"],
    ["lastName", "Ng", "3 caractères minimum"],
    ["email", "ana@exemple", "Adresse email invalide"],
    ["phone", "06 12 ab 56 78", "Numéro de téléphone invalide"],
  ] as const)("refuse un %s mal formé et signale le champ", async (field, value, message) => {
    const user = await renderKanban();

    await openForm(user);
    await fill(user, { ...complete, [field]: value });
    await submit(user);

    const input = screen.getByLabelText(labels[field]);
    expect(await screen.findByText(message)).toBeTruthy();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(column("Prospect").getByText("Aucune fiche")).toBeTruthy();
  });

  it("crée une fiche sans entreprise", async () => {
    const user = await renderKanban();

    await openForm(user);
    await fill(user, { ...complete, company: "" });
    await submit(user);

    await dialogClosed();
    expect(column("Prospect").getByText("Ana Durand")).toBeTruthy();
  });

  it("rouvre un formulaire vierge après une création", async () => {
    const user = await renderKanban();

    await openForm(user);
    await fill(user, { ...complete, email: "" });
    await submit(user);
    await screen.findByText("Champ obligatoire");
    await user.type(screen.getByLabelText("Email"), complete.email);
    await submit(user);
    await dialogClosed();

    const dialog = await openForm(user);
    expect(dialog.queryByText("Champ obligatoire")).toBeNull();
    expect(dialog.getByLabelText<HTMLInputElement>("Prénom").value).toBe("");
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
    await submit(user);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Impossible d'ajouter la fiche. Réessayez.",
    );
  });
});
