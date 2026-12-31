"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const h = React.createElement;
const { renderToString } = require("react-dom/server");
const { GoogleMap, Marker, useJsApiLoader } = require("..");
const center = { lat: 21, lng: 34 };

test("server render needs neither the browser nor credentials", () => {
  function Screen() {
    const { isLoaded, loadError } = useJsApiLoader({
      googleMapsApiKey: "unused",
    });
    assert.equal(loadError, undefined);
    return isLoaded ? "ready" : null;
  }
  assert.equal(renderToString(h(Screen)), "");
});

test("server map reserves space but creates no marker", () => {
  assert.equal(
    renderToString(
      h(
        GoogleMap,
        {
          id: "map",
          center,
          zoom: 0,
          mapContainerClassName: "demo",
          mapContainerStyle: { height: 400, width: "100%" },
        },
        h(Marker, { position: center }),
      ),
    ),
    '<div id="map" style="height:400px;width:100%" class="demo"></div>',
  );
});
test("marker cannot attach to an unrelated map", () => {
  assert.throws(
    () => renderToString(h(Marker, { position: center })),
    /GoogleMap parent/,
  );
});
