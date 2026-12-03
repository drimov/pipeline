import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { Button } from "@/components/ui/button";

describe("Button (shadcn)", () => {
  it("applique les classes du variant par défaut", () => {
    const html = renderToString(<Button>Valider</Button>);

    expect(html).toContain('data-slot="button"');
    expect(html).toContain("bg-primary");
    expect(html).toContain("Valider");
  });

  it("fusionne les classes passées en prop", () => {
    const html = renderToString(
      <Button variant="outline" className="px-10">
        Annuler
      </Button>,
    );

    expect(html).toContain("border");
    expect(html).toContain("px-10");
    // tailwind-merge (via cn) retire le padding par défaut écrasé
    expect(html).not.toContain("px-4");
  });

  it("rend l'enfant avec asChild", () => {
    const html = renderToString(
      <Button asChild>
        <a href="/records">Fiches</a>
      </Button>,
    );

    expect(html).toMatch(/^<a [^>]*href="\/records"/);
    expect(html).not.toContain("<button");
  });
});
