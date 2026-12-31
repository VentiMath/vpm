"use strict";
require("../../../scripts/check-bun.cjs");
process.env.NODE_ENV = "production";
const path = require("node:path");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const { run } = require("../../../scripts/bench-process.cjs");
const { JSDOM } = require("../../vjsdom");
const fixture = "../../scripts/google-maps-conformance/react/";
const root = path.resolve(__dirname, "..");
const upstream = "maps-app",
  vpm = "vreact-google-maps-api";
const roots = [];
let dom;
function host(line, server = false) {
  if (!server && !dom) {
    dom = new JSDOM("<body></body>");
    globalThis.window = dom.window;
    globalThis.document = window.document;
    globalThis.google = window.google = {
      maps: {
        Map: class {
          constructor(el, opts) {
            el.map = this;
            this.setOptions(opts);
          }
          setOptions(opts) {
            Object.assign(this, opts);
          }
          setCenter(point) {
            this.center = point;
          }
          setZoom(zoom) {
            this.zoom = zoom;
          }
        },
        Marker: class {
          constructor(opts) {
            this.setOptions(opts);
          }
          setOptions(opts) {
            Object.assign(this, opts);
            if (this.map) this.map.marker = this;
          }
          setPosition(point) {
            this.position = point;
          }
          setMap(map) {
            this.map = map;
            if (map) map.marker = this;
          }
        },
        event: { clearInstanceListeners() {}, removeListener() {} },
      },
    };
  }
  const from = createRequire(
    path.join(root, line === vpm ? "" : fixture, "package.json"),
  );
  return {
    api: from(line === vpm ? root : line),
    h: from("react").createElement,
    createRoot: !server && from("react-dom/client").createRoot,
    flushSync: from("react-dom").flushSync,
    html: from("react-dom/server").renderToString,
  };
}
async function mounted(line, change) {
  const { api, h, createRoot, flushSync } = host(line);
  const container = document.body.appendChild(document.createElement("main"));
  const tree = createRoot(container);
  roots.push(tree);
  const mapContainerStyle = { width: "100%", height: "400px" };
  const center = { lat: 10, lng: 12 };
  const shifted = { lat: 14, lng: 12 };
  const render = (point) =>
    flushSync(() =>
      tree.render(
        h(
          api.GoogleMap,
          { center: point, zoom: 10, mapContainerStyle },
          h(api.Marker, { position: point }),
        ),
      ),
    );
  render(center);
  const limit = Date.now() + 3000;
  while (!container.firstChild?.map?.marker && Date.now() < limit) {
    await new Promise((resolve) => setTimeout(resolve, 1));
  }
  const map = container.firstChild.map,
    marker = map.marker;
  assert.ok(marker);
  let next = false;
  return () => {
    next = !next;
    const point = change && next ? shifted : center;
    render(point);
    return (
      container.firstChild.map === map &&
      marker.map === map &&
      marker.position.lat === point.lat &&
      map.center.lat === point.lat
    );
  };
}
run({
  root,
  upstream,
  vpm,
  files: [
    "index.cjs",
    "package.json",
    "PROVENANCE.json",
    "bench/compare.cjs",
    fixture + "package-lock.json",
    "../vgooglemaps-js-api-loader/index.cjs",
    "../vjsdom/package.json",
  ],
  cases: [
    {
      name: "Server render before loading",
      make(line) {
        const { api, h, html } = host(line, true);
        function Example() {
          return api.useJsApiLoader({
            id: "google-map-script",
            googleMapsApiKey: "fixture-key",
          }).isLoaded
            ? "unexpected"
            : null;
        }
        return () => html(h(Example));
      },
      validate(value) {
        assert.equal(value, "");
      },
    },
    ...[false, true].map((change) => ({
      name: change ? "Move center and marker" : "Rerender unchanged map",
      make: (line) => mounted(line, change),
      validate(value) {
        assert.equal(value, true);
      },
    })),
  ],
  cleanup() {
    for (const tree of roots) tree.unmount();
    dom?.window.close();
  },
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
