// Writes src/videos.gen.ts and copies each video's plates and assets to public/v/<slug>/.
import { sync } from "./lib.mjs";
console.log("videos:", sync().join(", ") || "(none)");
