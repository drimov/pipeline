import { readFileSync } from "node:fs";

import { describe, expect, it } from "vite-plus/test";

const css = readFileSync("src/styles.css", "utf8");

function tokens(selector: string) {
  const block = css.match(new RegExp(`${selector} {([^}]*)}`))?.[1] ?? "";
  return [...block.matchAll(/(--[\w-]+):/g)].map(([, name]) => name);
}

describe("Thème", () => {
  it("définit chaque token de couleur en clair et en sombre", () => {
    const light = tokens(":root").filter((name) => name !== "--radius");

    expect(tokens(".dark")).toEqual(expect.arrayContaining(light));
    expect(light.length).toBeGreaterThan(0);
  });
});
