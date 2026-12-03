import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { Button } from "@/components/ui/button";

describe("Button (shadcn)", () => {
  it("applique les classes du variant par défaut", () => {
    render(<Button>Valider</Button>);

    const button = screen.getByRole("button", { name: "Valider" });
    expect(button.dataset.slot).toBe("button");
    expect(button.className).toContain("bg-primary");
  });

  it("fusionne les classes passées en prop", () => {
    render(
      <Button variant="outline" className="px-10">
        Annuler
      </Button>,
    );

    const { classList } = screen.getByRole("button", { name: "Annuler" });
    expect(classList.contains("border")).toBe(true);
    expect(classList.contains("px-10")).toBe(true);
    // tailwind-merge (via cn) retire le padding par défaut écrasé
    expect(classList.contains("px-4")).toBe(false);
  });

  it("rend l'enfant avec asChild", () => {
    render(
      <Button asChild>
        <a href="/records">Fiches</a>
      </Button>,
    );

    expect(screen.getByRole("link", { name: "Fiches" }).getAttribute("href")).toBe("/records");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
