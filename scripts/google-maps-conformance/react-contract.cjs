"use strict";
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const root = process.env.VPM_MAPS_INSTALL;
const pkg = "vreact-google-maps-api";
const dir = root
  ? path.join(root, "node_modules", pkg)
  : path.resolve(__dirname, "../../packages", pkg);
const from = createRequire(path.join(root || dir, "package.json"));
async function run() {
  const api = from(root ? pkg : dir);
  const esm = await import(pathToFileURL(path.join(dir, "index.mjs")).href);
  for (const name of ["Marker", "GoogleMap", "useJsApiLoader"])
    assert.equal(api[name], esm[name]);
  const { createElement: h } = from("react");
  const { renderToString } = from("react-dom/server");
  const point = { lat: 1, lng: 2 };
  function View() {
    const { isLoaded, loadError } = esm.useJsApiLoader({
      googleMapsApiKey: "fixture-key",
    });
    assert.equal(loadError, undefined);
    return isLoaded ? "unexpected" : null;
  }
  assert.equal(renderToString(h(View)), "");
  assert.equal(
    renderToString(
      h(
        api.GoogleMap,
        {
          center: point,
          zoom: 10,
          mapContainerStyle: { width: "100%", height: "400px" },
        },
        h(esm.Marker, { position: point }),
      ),
    ),
    '<div style="width:100%;height:400px"></div>',
  );
  if (root) {
    for (const id of [
      "@react-google-maps/api",
      "@googlemaps/js-api-loader",
      "@googlemaps/markerclusterer",
    ]) {
      assert.throws(() => from.resolve(id));
    }
    assert.equal(
      createRequire(path.join(dir, "index.cjs")).resolve("react"),
      from.resolve("react"),
    );
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
