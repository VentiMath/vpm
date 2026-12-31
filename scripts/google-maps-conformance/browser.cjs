"use strict";
const { chromium } = require("playwright-core");
const { existsSync } = require("node:fs");
const assert = require("node:assert/strict");
const { build } = require("esbuild");
async function bundle(resolveDir, contents, mode = "production", alias = {}) {
  const result = await build({
    stdin: { contents, loader: "tsx", resolveDir },
    bundle: true,
    write: false,
    platform: "browser",
    format: "iife",
    jsx: "automatic",
    define: {
      "process.env.NODE_ENV": JSON.stringify(mode),
      "import.meta.env.VITE_MAP_KEY": JSON.stringify("fixture-key"),
    },
    alias,
  });
  return result.outputFiles[0].text;
}
async function browser(run) {
  const executablePath =
    process.env.CHROME_BIN ||
    [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
    ].find(existsSync);
  if (!executablePath) throw Error("Set CHROME_BIN");
  const instance = await chromium.launch({ executablePath, headless: true });
  try {
    await run(instance);
  } finally {
    await instance.close();
  }
}
// Stop every request at the browser boundary. Stand in for the remote SDK,
// while leaving script creation, callbacks and component effects intact.
async function scene(instance, code, inspect) {
  const page = await instance.newPage();
  const errors = [],
    requests = [];
  page.on("pageerror", (err) => errors.push(err.message));
  try {
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (
        url.origin !== "https://maps.googleapis.com" ||
        url.pathname !== "/maps/api/js"
      ) {
        errors.push("Unexpected network destination");
        return route.abort();
      }
      requests.push(url);
      const cb = url.searchParams.get("callback");
      return route.fulfill({
        contentType: "application/javascript",
        body: `{
 class Map {
  constructor(element,opts={}){this.element=element;this.setOptions(opts);window.maps.push(this)}
  setOptions(opts){Object.assign(this,opts)}
  setCenter(point){this.center=point}
  setZoom(zoom){this.zoom=zoom}
  getZoom(){return this.zoom}
  getCenter(){return this.center}
 }
 class Marker {
  constructor(opts){this.setOptions(opts);window.markers.push(this)}
  setOptions(opts){Object.assign(this,opts)}
  setPosition(point){this.position=point}
  setMap(map){this.map=map}
  getMap(){return this.map}
 }
 const api={Map,Marker,event:{clearInstanceListeners(){},removeListener(){}},importLibrary:async name=>name==="maps"?{Map}:name==="marker"?{Marker}:{}}
 window.google??={}; Object.assign(window.google.maps??={},api)
 const fn=${JSON.stringify(cb)}
 if(fn)fn.split(".").reduce((o,k)=>o[k],window)()
 }`,
      });
    });
    await page.setContent(
      '<!doctype html><head><script nonce="host-nonce"></script></head><body><main></main></body>',
    );
    await page.evaluate(() => {
      window.maps = [];
      window.markers = [];
    });
    await page.addScriptTag({ content: code });
    const result = await inspect(page, requests);
    assert.deepEqual(errors, []);
    return result;
  } finally {
    await page.close();
  }
}
module.exports = { bundle, browser, scene };
