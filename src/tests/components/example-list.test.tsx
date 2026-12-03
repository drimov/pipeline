import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { ExampleList } from "@/components/example-list";

describe("ExampleList", () => {
  it("affiche les identifiants", () => {
    const html = renderToString(<ExampleList items={[{ id: "a" }, { id: "b" }]} />);

    expect(html).toContain("<li>a</li>");
    expect(html).toContain("<li>b</li>");
  });

  it("affiche un message quand la liste est vide", () => {
    expect(renderToString(<ExampleList items={[]} />)).toContain("Aucun élément");
  });
});
