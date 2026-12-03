import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { ExampleList } from "@/routes/-components/example-list";

describe("ExampleList", () => {
  it("affiche les identifiants", () => {
    render(<ExampleList items={[{ id: "a" }, { id: "b" }]} />);

    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["a", "b"]);
  });

  it("affiche un message quand la liste est vide", () => {
    render(<ExampleList items={[]} />);

    expect(screen.getByText("Aucun élément")).toBeTruthy();
  });
});
