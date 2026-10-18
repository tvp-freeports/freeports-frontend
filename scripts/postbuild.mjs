// Static hosts without a fallback to index.html (GitHub Pages) serve 404.html for an unknown
// path: a copy of index.html lets every route be opened directly.
import { copyFileSync, existsSync } from "node:fs";

const index = "build/client/index.html";
if (!existsSync(index)) {
  console.error(`postbuild: ${index} not found — run react-router build first`);
  process.exit(1);
}
copyFileSync(index, "build/client/404.html");
console.log("postbuild: build/client/404.html written");
