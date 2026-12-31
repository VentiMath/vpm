"use strict";
const assert = require("node:assert/strict");
const { bundle, browser, scene } = require("./browser.cjs");
async function exercise(instance, name, modern) {
  const code = await bundle(
    __dirname,
    `
 import * as api from "${name}"
 const options={language:"fr",region:"CA",mapIds:["demo"],authReferrerPolicy:"origin"}
 window.run=async()=>{
 if(${modern}){
 api.setOptions({...options,key:"fixture-key",v:"weekly"})
 const [maps,marker,again]=await Promise.all(["maps","marker","maps"].map(n=>api.importLibrary(n)))
 return [maps.Map===google.maps.Map,marker.Marker===google.maps.Marker,again.Map===maps.Map]
 }
 const loader=new api.Loader({...options,apiKey:"fixture-key",version:"weekly",id:"google-map-script",libraries:["maps"]})
 const [a,b]=await Promise.all([loader.load(),loader.load()])
 return [a===google,b===a,!!document.getElementById("google-map-script")]
 }
 `,
  );
  return scene(instance, code, async (page, requests) => {
    const matches = await page.evaluate(() =>
      Promise.race([
        window.run(),
        new Promise((_, reject) =>
          setTimeout(() => reject(Error("Loader timed out")), 3500),
        ),
      ]),
    );
    assert.deepEqual(matches, [true, true, true]);
    assert.equal(requests.length, 1);
    const p = requests[0].searchParams;
    assert.equal(p.get("key"), "fixture-key");
    const nonce = await page
      .locator('script[src*="maps.googleapis.com"]')
      .evaluate((el) => el.nonce);
    return [
      matches,
      ...["language", "region", "map_ids", "auth_referrer_policy", "v"].map(
        (k) => p.get(k),
      ),
      nonce,
    ];
  });
}
browser(async (instance) => {
  for (const modern of [false, true]) {
    const ref = await exercise(
      instance,
      modern ? "@googlemaps/js-api-loader" : "loader-app",
      modern,
    );
    const result = await exercise(
      instance,
      "../../packages/vgooglemaps-js-api-loader/index.mjs",
      modern,
    );
    assert.deepEqual(result, ref);
    console.log(modern ? "setOptions + importLibrary" : "Loader.load", result);
  }
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
