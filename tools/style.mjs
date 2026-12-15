// The look spec for Node tools (the same file the scenes read).
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./lib.mjs";

export const STYLE = JSON.parse(fs.readFileSync(path.join(ROOT, "src", "kit", "style.json"), "utf8"));
