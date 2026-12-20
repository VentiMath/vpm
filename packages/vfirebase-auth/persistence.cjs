"use strict";
const { AuthError } = require("./transport.cjs");
const inMemoryPersistence = Object.freeze({ type: "NONE" });
const indexedDBLocalPersistence = Object.freeze({ type: "LOCAL" });
const browserLocalPersistence = Object.freeze({ type: "LOCAL" });
const browserSessionPersistence = Object.freeze({ type: "SESSION" });
const conflict = () => new AuthError("user-mismatch");
const expected = (current, previous) =>
  previous === undefined || current?.stsTokenManager?.refreshToken === previous;
function webStore(key, name) {
  const store = globalThis[name];
  if (!store) throw Error();
  const probe = key + ":check";
  store.setItem(probe, "1");
  store.removeItem(probe);
  function read() {
    const value = store.getItem(key);
    return value ? JSON.parse(value) : null;
  }
  return {
    read,
    save(value, previous) {
      if (!expected(read(), previous)) throw conflict();
      if (value) store.setItem(key, JSON.stringify(value));
      else store.removeItem(key);
    },
    close() {},
  };
}
async function database(key) {
  const table = "firebaseLocalStorage";
  const db = await new Promise((resolve, reject) => {
    const open = indexedDB.open("firebaseLocalStorageDb", 1);
    open.onupgradeneeded = () =>
      open.result.createObjectStore(table, { keyPath: "fbase_key" });
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  db.onversionchange = () => db.close();
  function transaction(value, previous) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(
        table,
        value === undefined ? "readonly" : "readwrite",
      );
      const store = tx.objectStore(table),
        query = store.get(key);
      let current;
      tx.onabort = () => reject(tx.error || conflict());
      tx.oncomplete = () => resolve(current);
      query.onsuccess = () => {
        current = query.result?.value ?? null;
        if (value === undefined) return;
        if (!expected(current, previous)) {
          tx.abort();
          return;
        }
        if (value) store.put({ fbase_key: key, value });
        else store.delete(key);
      };
    });
  }
  return {
    read: () => transaction(),
    save: transaction,
    close: () => db.close(),
  };
}
async function openSession(app, choices, notify) {
  const key = `firebase:authUser:${app.options.apiKey}:${app.name}`;
  const list =
    choices === undefined ? [] : Array.isArray(choices) ? choices : [choices];
  let selected,
    initial = null,
    shared = false;
  for (const choice of list) {
    let store;
    try {
      if (choice === indexedDBLocalPersistence) store = await database(key);
      else if (choice === browserLocalPersistence)
        store = webStore(key, "localStorage");
      else if (choice === browserSessionPersistence)
        store = webStore(key, "sessionStorage");
      else if (choice === inMemoryPersistence)
        store = { read: () => null, save() {}, close() {} };
      else continue;
      const value = await store.read();
      if (!selected || value) {
        selected?.close();
        selected = store;
        initial = value;
        shared = choice.type === "LOCAL";
        if (value) break;
      } else store.close();
    } catch {
      store?.close();
    }
  }
  const store = selected || { read: () => null, save() {}, close() {} };
  let channel;
  const changed = (e) => {
    if (e.key === key || e.key === null) notify();
  };
  if (shared && typeof window !== "undefined") {
    window.addEventListener("storage", changed);
    window.addEventListener("focus", notify);
    if (typeof BroadcastChannel === "function") {
      try {
        channel = new BroadcastChannel(key);
        channel.onmessage = notify;
      } catch {}
    }
  }
  return {
    initial,
    read: store.read,
    async save(record, previous) {
      await store.save(record, previous);
      channel?.postMessage(null);
    },
    close() {
      if (shared && typeof window !== "undefined") {
        window.removeEventListener("storage", changed);
        window.removeEventListener("focus", notify);
      }
      channel?.close();
      store.close();
    },
  };
}
module.exports = {
  openSession,
  inMemoryPersistence,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
};
