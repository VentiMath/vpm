import { createElement as h } from "react";
import { GoogleMap, Marker, useJsApiLoader } from "vreact-google-maps-api";
const point = { lat: 10, lng: -20 };
export function Example() {
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: "fixture-key",
    id: "google-map-script",
  });
  if (loadError) return loadError.message;
  return isLoaded
    ? h(
        GoogleMap,
        {
          mapContainerStyle: { width: "100%", height: "400px" },
          center: point,
          zoom: 10,
        },
        h(Marker, { position: point }),
      )
    : null;
}
// @ts-expect-error longitude required
h(Marker, { position: { lat: 10 } });
// @ts-expect-error numeric zoom
h(GoogleMap, { center: point, zoom: "10" });
