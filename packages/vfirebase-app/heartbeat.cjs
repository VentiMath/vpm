"use strict";

const { openDB } = require("vidb");
const {
  base64urlEncodeWithoutPadding,
  isIndexedDBAvailable,
} = require("vfirebase-util");

const store = "clients";
let connection;
function database() {
  if (!connection) {
    connection = openDB("vfirebase-app-heartbeats", 1, {
      upgrade(db) {
        db.createObjectStore(store);
      },
      terminated() {
        connection = undefined;
      },
    });
  }
  return connection;
}

// Coalesce consecutive days under one platform descriptor. Keep overflow for
// the next request. A single oversized descriptor must not block later dates.
function takeHeader(state) {
  const groups = new Map(),
    keep = [];
  let encoded = "";
  for (const { date, agent } of state.entries) {
    if (agent.length > 1024) continue;
    const dates = groups.get(agent) ?? [];
    if (!dates.length) groups.set(agent, dates);
    dates.push(date);
    const next = base64urlEncodeWithoutPadding(
      JSON.stringify({
        version: 2,
        heartbeats: Array.from(groups, ([agent, dates]) => ({ agent, dates })),
      }),
    );
    if (next.length <= 1024) encoded = next;
    else {
      dates.pop();
      if (!dates.length) groups.delete(agent);
      if (encoded) keep.push({ date, agent });
    }
  }
  state.entries = keep;
  return encoded;
}

function createHeartbeat(app, platform) {
  const key = JSON.stringify([app.name, app.options.appId]);
  let useStorage = isIndexedDBAvailable();
  let memory = { entries: [] };
  let queue = Promise.resolve(),
    recorded;
  // Keep the read and write in a single transaction across tabs. If storage
  // is unavailable (e.g. restricted frames), retain the in-memory record.
  async function edit(change) {
    let tx;
    if (useStorage) {
      try {
        const db = await database();
        tx = db.transaction(store, "readwrite");
        tx.done.catch(() => {});
        const previous = await tx.store.get(key);
        if (previous && Array.isArray(previous.entries)) memory = previous;
      } catch {
        useStorage = false;
        tx = null;
      }
    }
    const result = change(memory);
    if (tx) {
      try {
        await tx.store.put(memory, key);
        await tx.done;
      } catch {
        useStorage = false;
      }
    }
    return result;
  }
  function enqueue(change) {
    const task = queue.then(() => edit(change));
    queue = task.catch(() => {});
    return task;
  }
  return {
    triggerHeartbeat() {
      const now = new Date(),
        date = now.toISOString().slice(0, 10);
      if (recorded === date) return queue;
      recorded = date;
      const agent = platform.getPlatformInfoString();
      return enqueue((state) => {
        const cutoff = now.getTime() - 30 * 86400000;
        state.entries = state.entries.filter(
          (row) =>
            row &&
            typeof row.agent === "string" &&
            Date.parse(row.date) >= cutoff,
        );
        if (
          state.last === date ||
          state.entries.some((row) => row.date === date)
        )
          return;
        state.last = date;
        state.entries.push({ date, agent });
      });
    },
    getHeartbeatsHeader() {
      return enqueue(takeHeader);
    },
  };
}

module.exports = { createHeartbeat };
