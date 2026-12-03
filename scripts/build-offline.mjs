import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const output = new URL("../dist/", import.meta.url);
const directory = fileURLToPath(output);
const assets = (await readdir(output, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name !== "sw.js")
  .map((entry) => relative(directory, resolve(entry.parentPath, entry.name)).replaceAll("\\", "/"))
  .sort();

const hash = createHash("sha256");
for (const asset of assets) {
  hash.update(asset).update(await readFile(new URL(asset, output)));
}
const template = await readFile(new URL("./service-worker.js", import.meta.url), "utf8");
const worker = template.replace("__BUILD_ID__", hash.digest("hex").slice(0, 16))
  .replace("__APP_ASSETS__", JSON.stringify(assets));
await writeFile(new URL("sw.js", output), worker);
