import { mkdirSync, rmSync } from "node:fs";

rmSync("e2e/.data", { recursive: true, force: true });
mkdirSync("e2e/.data", { recursive: true });
