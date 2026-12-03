import { prerender } from "react-dom/static";
import { describe, expect, it } from "vite-plus/test";

import { Route } from "@/routes/index";

describe("Home", () => {
  it("affiche le titre Pipeline", async () => {
    // Le composant de route est chargé en lazy (code-splitting) : prerender attend sa résolution.
    const Home = Route.options.component!;
    const { prelude } = await prerender(<Home />);
    const html = await new Response(prelude).text();

    expect(html).toContain("<h1");
    expect(html).toContain("Pipeline");
  });
});
