# vreact-google-maps-api

The React 19 map and marker used by VentiMath’s documentation example.
The comparison targets are @react-google-maps/api 2.20.8 and the installed
2.20.6. This package uses one [VPM loader](../vgooglemaps-js-api-loader)
and the application's React instance.

```tsx
import { GoogleMap, Marker, useJsApiLoader } from "vreact-google-maps-api";

const point = { lat: 48.43, lng: -123.37 };

export function Location({ browserKey }: { browserKey: string }) {
  const { isLoaded, loadError } = useJsApiLoader({ googleMapsApiKey: browserKey });
  if (loadError) return <p>Map unavailable</p>;
  if (!isLoaded) return null;
  return (
    <GoogleMap center={point} zoom={10} mapContainerStyle={{ width: "100%", height: 400 }}>
      <Marker position={point} />
    </GoogleMap>
  );
}
```

The hook requests the weekly Maps SDK in English with the US region. It
accepts `id`, `version`, `language`, `region` and `nonce`. Use the same key
and locale for all maps on a page. Server rendering leaves the hook pending.
The browser needs a configured Google Maps key and network access.

Pass literal latitude and longitude pairs. Recreating an equal pair leaves
a user's pan and zoom intact. A changed coordinate moves the existing marker.
Removing a marker detaches it. The adapter uses the existing `Marker`
constructor. Clustering, info boxes, overlays, places, event props and advanced
markers are outside this scope.

[Checks](../../scripts/google-maps-conformance) · [Measurements](bench/results)

A trial install in the application replaced nine lockfile records with two.
The site typecheck and the map example in development and production Chrome
passed with an intercepted SDK. Live keys, service availability and map tiles
were outside the test. In isolated React 19.3.1 measurements against 2.20.6,
an unchanged map rerender took 30% less time on Node and 17% less on Bun.
Moving the center and marker together took 39% and 14% less, respectively.
The measurements use recording constructors and measure React work only.
