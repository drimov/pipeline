import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { Button, buttonVariants } from "@/components/ui/button";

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

  it("donne l'apparence d'un bouton à un lien via buttonVariants", () => {
    render(
      <a href="/records" className={buttonVariants({ variant: "outline" })}>
        Fiches
      </a>,
    );

    const link = screen.getByRole("link", { name: "Fiches" });
    expect(link.getAttribute("href")).toBe("/records");
    expect(link.classList.contains("rounded-full")).toBe(true);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
