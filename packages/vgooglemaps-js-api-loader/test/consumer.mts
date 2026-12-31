import { Loader, setOptions, importLibrary } from "vgooglemaps-js-api-loader";
setOptions({ key: "test", v: "weekly" });
const { Map } = await importLibrary("maps");
const map = new Map(document.body, { zoom: 10 });
const { Marker } = await new Loader({ apiKey: "test" }).importLibrary("marker");
new Marker({ map, position: { lat: 0, lng: 0 } }).setMap(null);
