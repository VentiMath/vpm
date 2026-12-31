"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
const { browser, bundle, scene } = require("./browser.cjs");
const root = path.join(__dirname, "react");
const candidate = path.resolve(
  __dirname,
  "../../packages/vreact-google-maps-api/index.mjs",
);
const source = process.env.VPM_MAPS_CALLER
  ? require("node:fs").readFileSync(process.env.VPM_MAPS_CALLER, "utf8")
  : `import {useJsApiLoader,GoogleMap,Marker} from "@react-google-maps/api";
  export default function SimpleMap(){
    const {isLoaded}=useJsApiLoader({googleMapsApiKey:import.meta.env.VITE_MAP_KEY,id:"google-map-script"});
    if(!isLoaded)return null;
    const point={lat:48.43,lng:-123.37};
    return <GoogleMap center={point} zoom={10} mapContainerStyle={{width:"100%",height:400}}>
       <Marker position={point}/>
    </GoogleMap>
  }`;
const mount = (strict = false) => `
import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
const root=createRoot(document.querySelector("main"));
window.show=()=>root.render(${strict ? "<StrictMode><SimpleMap/></StrictMode>" : "<SimpleMap/>"});
window.hide=()=>root.render(null);
show();`;
const lifecycle = `
import {useJsApiLoader,GoogleMap,Marker} from "@react-google-maps/api";
import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
const root=createRoot(document.querySelector("main"));
function Screen({lat,zoom,apiKey,visible}){
  const {isLoaded,loadError}=useJsApiLoader({googleMapsApiKey:apiKey});
  if(loadError) return <output>{loadError.message}</output>;
  if(!isLoaded) return null;
  return <GoogleMap center={{lat,lng:1}} zoom={zoom} id={"step"+lat}>
     {visible && <Marker position={{lat,lng:2}}/>}
  </GoogleMap>
}
window.update=(lat,zoom=9,visible=true,apiKey="fixture-key")=>root.render(
  <StrictMode><Screen {...{lat,zoom,visible,apiKey}}/></StrictMode>);
update(1,9,true,"");`;
function compile(target, mode, code) {
  return bundle(root, code, mode, {
    react: path.join(root, "node_modules/react"),
    "react-dom": path.join(root, "node_modules/react-dom"),
    "@react-google-maps/api":
      target === "vpm" ? candidate : path.join(root, "node_modules", target),
  });
}
const wait = (page, fn) => page.waitForFunction(fn, null, { timeout: 5000 });
async function snapshot(page, requests) {
  await wait(page, () => window.markers.some((m) => m.map));
  const result = await page.evaluate(() => {
    const map = window.maps[0],
      marker = window.markers[0];
    return {
      id: document.querySelector("script[src]").id,
      host: map.element.outerHTML,
      center: map.center,
      zoom: map.zoom,
      position: marker.position,
      attached: marker.map === map,
    };
  });
  assert.equal(result.id, "google-map-script");
  assert.equal(result.zoom, 10);
  assert.deepEqual(result.position, result.center);
  assert.ok(result.attached);
  assert.match(result.host, /width: 100%/);
  assert.match(result.host, /height: 400px/);
  await page.evaluate(() => window.hide());
  await wait(
    page,
    () =>
      !window.markers.some((m) => m.map) && !document.querySelector("main div"),
  );
  await page.evaluate(() => window.show());
  await wait(
    page,
    () =>
      window.markers.length === 2 && window.markers[1].map === window.maps[1],
  );
  assert.equal(requests.length, 1);
  for (const key of [
    "key",
    "language",
    "region",
    "libraries",
    "v",
    "auth_referrer_policy",
  ])
    result[key] = requests[0].searchParams.get(key);
  return result;
}
async function exercise(page, requests) {
  await wait(page, () => document.querySelector("output"));
  assert.equal(requests.length, 0);
  await page.evaluate(() => window.update(1));
  await wait(page, () => window.markers[0]?.map);
  await page.evaluate(() => {
    window.maps[0].setCenter({ lat: 55, lng: 56 });
    window.maps[0].setZoom(12);
    window.update(1, 9, false);
  });
  await wait(page, () => !window.markers[0].map);
  assert.deepEqual(
    await page.evaluate(() => [
      window.maps.length,
      window.maps[0].center,
      window.maps[0].zoom,
    ]),
    [1, { lat: 55, lng: 56 }, 12],
  );
  await page.evaluate(() => window.update(1));
  await wait(page, () => window.markers[1]?.map);
  await page.evaluate(() => window.update(4, 0));
  await wait(
    page,
    () => window.markers[1].position.lat === 4 && window.maps[0].zoom === 0,
  );
  assert.deepEqual(
    await page.evaluate(() => [
      window.maps.length,
      window.maps[0].center,
      window.markers.length,
      window.markers[1].map === window.maps[0],
    ]),
    [1, { lat: 4, lng: 1 }, 2, true],
  );
  await page.evaluate(() => window.update(4, 0, true, "other-key"));
  await wait(
    page,
    () =>
      document.querySelector("output") && !window.markers.some((m) => m.map),
  );
  assert.match(await page.locator("output").innerText(), /different options/);
  assert.equal(requests.length, 1);
}
// An SDK loaded by a different script can expose only importLibrary.
// Strict Mode subscribers must still share a single request per library.
const modular = `
 window.imports=[];
 window.google={maps:{async importLibrary(name){
   window.imports.push(name);
   if(name==="maps")return {Map:class {
     constructor(element,opts){Object.assign(this,opts); window.maps.push(this)}
   }};
   if(name==="marker")return {Marker:class {
     constructor(opts){Object.assign(this,opts);window.markers.push(this)}
     setPosition(point){this.position=point}
     setMap(map){this.map=map}
   }};
   throw Error("Unexpected library");
 }}};
`;
async function checkModular(page, requests) {
  await wait(page, () => window.markers[0]?.map);
  assert.deepEqual(
    await page.evaluate(() => [
      window.imports,
      window.maps.length,
      window.markers.length,
      window.markers[0].map === window.maps[0],
    ]),
    [["maps", "marker"], 1, 1, true],
  );
  await page.evaluate(() => window.hide());
  await wait(page, () => !window.markers[0].map);
  assert.equal(requests.length, 0);
}
browser(async (instance) => {
  for (const mode of ["production", "development"]) {
    const baseline = await scene(
      instance,
      await compile("maps-app", mode, source + mount()),
      snapshot,
    );
    for (const target of ["@react-google-maps/api", "vpm"]) {
      assert.deepEqual(
        await scene(
          instance,
          await compile(target, mode, source + mount()),
          snapshot,
        ),
        baseline,
      );
    }
    await scene(instance, await compile("vpm", mode, lifecycle), exercise);
    await scene(
      instance,
      await compile("vpm", mode, modular + source + mount(true)),
      checkModular,
    );
    console.log(
      mode,
      "2.20.6, 2.20.8 and VPM match",
      baseline.center,
      "plus VPM lifecycle",
    );
  }
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
