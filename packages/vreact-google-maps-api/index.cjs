"use strict";
const React = require("react");
const { Loader } = require("vgooglemaps-js-api-loader");

const MapContext = React.createContext(null);
const pending = Object.freeze({ isLoaded: false, loadError: undefined });
const ready = Object.freeze({ isLoaded: true, loadError: undefined });
const constructors = new WeakMap();

// Modular SDKs may return the constructors without installing global aliases.
async function prepare(options) {
  const loader = new Loader({
    ...options,
    libraries: ["maps"],
    authReferrerPolicy: "origin",
  });
  const { maps } = await loader.load();
  if (constructors.has(maps)) return;
  const Map = maps.Map ?? (await loader.importLibrary("maps")).Map;
  const Marker = maps.Marker ?? (await loader.importLibrary("marker")).Marker;
  if (typeof Map !== "function" || typeof Marker !== "function")
    throw new Error("Google Maps map or marker constructor is unavailable");
  constructors.set(maps, { Map, Marker });
}

function useJsApiLoader({
  googleMapsApiKey,
  id = "google-map-script",
  version = "weekly",
  language = "en",
  region = "US",
  nonce,
}) {
  const options = React.useMemo(
    () => ({ apiKey: googleMapsApiKey, id, version, language, region, nonce }),
    [googleMapsApiKey, id, version, language, region, nonce],
  );
  const [result, setResult] = React.useState(null);
  React.useEffect(() => {
    let active = true;
    prepare(options).then(
      () => {
        if (active) setResult({ options, status: ready });
      },
      (loadError) => {
        if (active)
          setResult({ options, status: { isLoaded: false, loadError } });
      },
    );
    return () => {
      active = false;
    };
  }, [options]);
  return result?.options === options ? result.status : pending;
}

function GoogleMap({
  id,
  mapContainerStyle,
  mapContainerClassName,
  center: { lat, lng },
  zoom,
  children,
}) {
  const host = React.useRef(null);
  const current = React.useRef(null);
  const [context, setContext] = React.useState(null);
  React.useEffect(() => {
    if (!current.current) {
      const maps = host.current.ownerDocument.defaultView.google?.maps;
      const sdk = constructors.get(maps) ?? maps;
      if (!sdk?.Map)
        throw new Error("Wait for useJsApiLoader before mounting GoogleMap");
      const map = new sdk.Map(host.current, { center: { lat, lng }, zoom });
      current.current = { map, lat, lng, zoom };
      setContext({ map, Marker: sdk.Marker });
      return;
    }
    // Compare React inputs, not the live viewport. A parent render must not undo a pan.
    const previous = current.current;
    if (previous.lat !== lat || previous.lng !== lng)
      previous.map.setCenter({ lat, lng });
    if (previous.zoom !== zoom) previous.map.setZoom(zoom);
    previous.lat = lat;
    previous.lng = lng;
    previous.zoom = zoom;
  }, [lat, lng, zoom]);
  return React.createElement(
    "div",
    {
      ref: host,
      id,
      style: mapContainerStyle,
      className: mapContainerClassName,
    },
    context &&
      React.createElement(MapContext.Provider, { value: context }, children),
  );
}

function Marker({ position: { lat, lng } }) {
  const context = React.useContext(MapContext);
  const ref = React.useRef(null);
  if (!context) throw new Error("Marker needs a GoogleMap parent");
  // A position change must not run the detach cleanup.
  React.useEffect(() => {
    if (!ref.current)
      ref.current = new context.Marker({ position: { lat, lng } });
    else ref.current.setPosition({ lat, lng });
  }, [context, lat, lng]);
  React.useEffect(() => {
    const marker = ref.current;
    marker.setMap(context.map);
    return () => marker.setMap(null);
  }, [context]);
  return null;
}
exports.useJsApiLoader = useJsApiLoader;
exports.GoogleMap = GoogleMap;
exports.Marker = Marker;
