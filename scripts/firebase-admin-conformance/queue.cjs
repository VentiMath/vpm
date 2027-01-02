"use strict";

// Only the RPC boundary is synthetic. Use the actual Admin app, Firestore
// registry, query serialization, transaction and snapshot decoding.
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const path = require("node:path");
const installed = process.argv[2] && createRequire(path.resolve(process.argv[2], "package.json"));
const { initializeApp, deleteApp } = installed
  ? installed("vfirebase-admin/app")
  : require("../../packages/vfirebase-admin/lib/app");
const { getFirestore } = installed
  ? installed("vfirebase-admin/firestore")
  : require("../../packages/vfirebase-admin/lib/firestore");

async function check() {
  const app = initializeApp({ projectId: "queue-test" }, "queue-test");
  try {
    const db = getFirestore(app);
    db.settings({ ignoreUndefinedProperties: true });
    const jobs = db.collection("jobs");
    const timestamp = { seconds: 1700000000, nanos: 0 };
    const cutoff = "2024-01-01T00:00:00.000Z";
    const token = Buffer.from("transaction");
    const documents = new Map();
    let commits = 0;
    db._getClient = async () => ({
      async *batchGetDocuments(request) {
        for (const name of request.documents.toReversed()) {
          const row = documents.get(name);
          yield {
            ...(row ? { found: row } : { missing: name }),
            readTime: timestamp,
            ...(request.newTransaction ? { transaction: token } : {}),
          };
        }
      },
      async commit({ writes, transaction }) {
        assert.deepEqual(transaction, token);
        for (const { update } of writes) {
          const { name, fields } = update;
          assert.equal(fields.unused, undefined);
          documents.set(name, {
            name,
            fields: { ...documents.get(name)?.fields, ...fields },
            createTime: timestamp,
            updateTime: timestamp,
          });
        }
        commits++;
        return [
          { writeResults: writes.map(() => ({ updateTime: timestamp })), commitTime: timestamp },
        ];
      },
      async *runQuery({ structuredQuery: q }) {
        assert.equal(q.where.fieldFilter.op, "LESS_THAN_OR_EQUAL");
        assert.equal(q.where.fieldFilter.value.stringValue, cutoff);
        assert.equal(q.orderBy[0].field.fieldPath, "due");
        assert.equal(q.limit.value ?? q.limit, 1000);
        const keys = q.select.fields.map((f) => f.fieldPath);
        assert.deepEqual(keys, ["state", "due"]);
        for (const row of documents.values()) {
          const fields = Object.fromEntries(keys.map((k) => [k, row.fields[k]]));
          yield { document: { ...row, fields }, readTime: timestamp };
        }
      },
      async *runAggregationQuery({
        structuredAggregationQuery: { structuredQuery: q, aggregations },
      }) {
        assert.equal(q.limit.value ?? q.limit, 1000);
        assert.equal(q.where.fieldFilter.field.fieldPath, "state");
        const status = q.where.fieldFilter.value.stringValue;
        assert.equal(aggregations.length, 1);
        assert.deepEqual(aggregations[0].count, {});
        const count = [...documents.values()].filter(
          (row) => row.fields.state.stringValue === status,
        ).length;
        yield {
          result: { aggregateFields: { [aggregations[0].alias]: { integerValue: String(count) } } },
          readTime: timestamp,
        };
      },
    });
    const item = jobs.doc("a");
    await db.runTransaction(async (tx) => {
      const [snapshot] = await tx.getAll(item);
      assert.equal(snapshot.exists, false);
      tx.create(item, { state: "queued", due: cutoff, attempt: 0, unused: undefined });
    });
    const rows = await db.getAll(item, jobs.doc("missing"));
    assert.deepEqual(
      rows.map((row) => row.exists),
      [true, false],
    );
    await db.runTransaction(async (tx) => {
      const current = await tx.get(item);
      tx.update(item, { state: "active", attempt: current.get("attempt") + 1 });
    });
    assert.equal(commits, 2);
    const count = (state) => jobs.where("state", "==", state).limit(1000).count().get();
    const [active, absent, page] = await Promise.all([
      count("active"),
      count("failed"),
      jobs.where("due", "<=", cutoff).orderBy("due").limit(1000).select("state", "due").get(),
    ]);
    assert.deepEqual([active.data().count, absent.data().count], [1, 0]);
    assert.deepEqual(
      page.docs.map((row) => row.data()),
      [{ state: "active", due: cutoff }],
    );
    console.log("Admin queue transactions, field projection and bounded counts passed");
  } finally {
    await deleteApp(app);
  }
}
check().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
