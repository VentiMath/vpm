"use strict";
const { CONSTANTS } = require("./values.cjs");
const { base64Decode } = require("./bytes.cjs");
const getGlobal = () => globalThis;
const getUA = () => globalThis.navigator?.userAgent || "";
function getDefaults() {
  try {
    if (globalThis.__FIREBASE_DEFAULTS__)
      return globalThis.__FIREBASE_DEFAULTS__;
    const env = globalThis.process?.env?.__FIREBASE_DEFAULTS__;
    if (env) return JSON.parse(env);
    const cookie = globalThis.document?.cookie?.match(
      /(?:^|;\s*)__FIREBASE_DEFAULTS__=([^;]+)/,
    );
    if (cookie) return JSON.parse(base64Decode(cookie[1])) ?? undefined;
  } catch {
    /* Storage may be unavailable in a restricted browser. */
  }
}
const getDefaultAppConfig = () => getDefaults()?.config;
const getDefaultEmulatorHost = (name) => getDefaults()?.emulatorHosts?.[name];
const getExperimentalSetting = (name) => getDefaults()?.["_" + name];
function getDefaultEmulatorHostnameAndPort(name) {
  const host = getDefaultEmulatorHost(name);
  if (!host) return;
  const parts = /^(?:\[([^\]]+)\]|([^:/\s]+)):(\d+)$/.exec(host);
  if (!parts || +parts[3] < 1 || +parts[3] > 65535)
    throw Error("Invalid emulator host or port");
  return [parts[1] ?? parts[2], Number(parts[3])];
}
const isNodeSdk = () => CONSTANTS.NODE_CLIENT;
function isNode() {
  const mode = getDefaults()?.forceEnvironment;
  return mode ? mode === "node" : Boolean(globalThis.process?.versions?.node);
}
const isAdmin = () => CONSTANTS.NODE_ADMIN;
const isBrowser = () =>
  typeof window !== "undefined" || typeof self !== "undefined";
const isWebWorker = () =>
  typeof WorkerGlobalScope !== "undefined" &&
  globalThis instanceof WorkerGlobalScope;
const isCloudflareWorker = () => getUA() === "Cloudflare-Workers";
const isReactNative = () => globalThis.navigator?.product === "ReactNative";
const isElectron = () => /Electron\//i.test(getUA());
const isIE = () => /MSIE |Trident\//i.test(getUA());
const isUWP = () => /MSAppHost\//i.test(getUA());
const isMobileCordova = () =>
  Boolean(globalThis.cordova || globalThis.phonegap || globalThis.PhoneGap) &&
  /android|iphone|ipad|ipod|iemobile/i.test(getUA());
const isSafari = () =>
  /Safari/i.test(getUA()) &&
  !/Chrome|Chromium|CriOS|FxiOS|Android|Edg\//i.test(getUA());
const isSafariOrWebkit = () => isSafari() || /iP(ad|hone|od)/i.test(getUA());
const isBrowserExtension = () =>
  Boolean(globalThis.chrome?.runtime?.id || globalThis.browser?.runtime?.id);
const isCloudWorkstation = (url) =>
  /(?:^|[./])cloudworkstations\.dev(?=[:/]|$)/i.test(url);
function areCookiesEnabled() {
  try {
    return globalThis.navigator?.cookieEnabled === true;
  } catch {
    return false;
  }
}
function isIndexedDBAvailable() {
  try {
    return typeof globalThis.indexedDB?.open === "function";
  } catch {
    return false;
  }
}
function validateIndexedDBOpenable() {
  return new Promise((resolve, reject) => {
    const name = "vfirebase-check-" + globalThis.crypto.randomUUID();
    const request = indexedDB.open(name);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(Error("IndexedDB blocked"));
    request.onsuccess = () => {
      request.result.close();
      indexedDB.deleteDatabase(name);
      resolve(true);
    };
  });
}
async function pingServer(endpoint) {
  try {
    await fetch(endpoint, {
      method: "GET",
      mode: "no-cors",
      credentials: "omit",
      signal: AbortSignal.timeout(5000),
    });
    return true;
  } catch {
    return false;
  }
}

// Firebase 12.10 still imports this hook, dropped in newer utilities.
const emulators = new Map();
function updateEmulatorBanner(name, running) {
  if (
    !globalThis.document?.body ||
    !isCloudWorkstation(globalThis.location?.hostname || "")
  )
    return;
  emulators.set(name, running);
  const id = "vfirebase-emulator-status";
  const status = document.getElementById(id) ?? document.createElement("aside");
  status.id = id;
  status.setAttribute("role", "status");
  status.textContent = Array.from(
    emulators,
    ([service, active]) => service + (active ? " (emulator)" : " (live)"),
  ).join(", ");
  if (!status.isConnected) document.body.prepend(status);
}
module.exports = {
  getGlobal,
  getUA,
  getDefaults,
  getDefaultAppConfig,
  getDefaultEmulatorHost,
  getDefaultEmulatorHostnameAndPort,
  getExperimentalSetting,
  isNodeSdk,
  isNode,
  isAdmin,
  isBrowser,
  isWebWorker,
  isCloudflareWorker,
  isReactNative,
  isElectron,
  isIE,
  isUWP,
  isMobileCordova,
  isSafari,
  isSafariOrWebkit,
  isBrowserExtension,
  isCloudWorkstation,
  areCookiesEnabled,
  isIndexedDBAvailable,
  validateIndexedDBOpenable,
  pingServer,
  updateEmulatorBanner,
};
