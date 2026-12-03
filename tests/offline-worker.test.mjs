import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

test("precaches the whole shell and leaves external or write requests alone", async () => {
  const scope = "https://mindsathi.example/";
  const files = ["index.html", "assets/index.js", "logo.png"];
  const source = await readFile(new URL("../scripts/service-worker.js", import.meta.url), "utf8");
  const handlers = new Map();
  const cache = new Map();
  const stored = {
    addAll: async (requests) => requests.forEach(({ url }) => cache.set(url, url)),
    match: async (request) => cache.get(request.url ?? request),
  };
  vm.runInNewContext(source.replace("__BUILD_ID__", "test").replace("__APP_ASSETS__", JSON.stringify(files)), {
    URL, Request,
    self: {
      registration: { scope },
      addEventListener: (event, handler) => handlers.set(event, handler),
    },
    caches: { open: async () => stored },
    fetch: () => { throw new Error("Network should not be used by this request"); },
  });
  await new Promise((resolve) => handlers.get("install")({ waitUntil: (job) => resolve(job) }));
  assert.deepEqual([...cache.keys()], files.map((file) => scope + file));

  function dispatch(request) {
    let response;
    handlers.get("fetch")({ request, respondWith: (job) => { response = job; } });
    return response;
  }

  assert.equal(await dispatch({ method: "GET", mode: "navigate", url: scope }), scope + "index.html");
  assert.equal(await dispatch({ method: "GET", url: scope + "assets/index.js" }), scope + "assets/index.js");
  assert.equal(dispatch({ method: "GET", url: "https://external.example/weather" }), undefined);
  assert.equal(dispatch({ method: "POST", url: scope + "api" }), undefined);
  assert.equal(dispatch({ method: "GET", url: scope + "unknown" }), undefined);
});
