"use strict";
const assert = require("node:assert/strict");
const dir = process.env.VPM_MAPS_INSTALL;
const base = dir
  ? dir + "/node_modules/vgooglemaps-js-api-loader"
  : require("node:path").resolve(
      __dirname,
      "../../packages/vgooglemaps-js-api-loader",
    );
async function run() {
  const loader = require(base);
  const esm = await import(
    require("node:url").pathToFileURL(base + "/index.mjs").href
  );
  for (const k of ["Loader", "importLibrary", "setOptions"])
    assert.equal(esm[k], loader[k]);
  await assert.rejects(loader.importLibrary("maps"), /browser document/);
  const google = { maps: { Map: class {}, Marker: class {} } };
  globalThis.document = { defaultView: { google } };
  try {
    loader.setOptions({ key: "example" });
    assert.equal((await esm.importLibrary("maps")).Map, google.maps.Map);
    assert.equal(await new loader.Loader({ apiKey: "example" }).load(), google);
    assert.equal(
      (await esm.importLibrary("marker")).Marker,
      google.maps.Marker,
    );
  } finally {
    delete globalThis.document;
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
