import type {
  FirebaseFirestore,
  DocumentData,
  QueryDocumentSnapshot,
  Query,
  CollectionReference,
  FirestoreDataConverter,
  FieldValue,
  FieldPath,
  Timestamp,
} from "vfirebase-firestore-types";

declare const db: FirebaseFirestore;
declare const fields: typeof FieldValue;
declare const keys: typeof FieldPath;
declare const clock: typeof Timestamp;
db.useEmulator("localhost", 8080);
const latest = db
  .collection("results")
  .where("year", "==", 2025)
  .orderBy("rank", "asc")
  .limit(100);
const stop = latest.onSnapshot(
  (page) => {
    const ids: string[] = page.docs.map((row) => row.id);
    const values: DocumentData[] = page.docs.map((row) => row.data());
    page.docChanges().map((change) => change.doc.ref.path);
  },
  (err) => err.message.toLowerCase(),
);
stop();

async function recordChange(id: string) {
  const form = db.collection("forms").doc(id);
  const log = form.collection("versions").doc();
  const version: number = await db.runTransaction(async (tx) => {
    const previous = await tx.get(form);
    if (!previous.exists) throw new Error("Missing record");
    const next = Number(previous.data()?.version ?? 0) + 1;
    const stamp = fields.serverTimestamp();
    tx.update(form, { version: next, updatedAt: stamp });
    tx.set(log, { version: next, changedAt: stamp });
    return next;
  });
  return version;
}
async function tagPreference(tag: string) {
  const prefs = db.collection("preferences");
  const matches = await prefs.where("tag", "==", tag).get();
  const batch = db.batch();
  if (matches.empty) batch.set(prefs.doc(), { tag, preference: "show" });
  else batch.update(matches.docs[0].ref, { preference: "show" });
  await batch.commit();
}
const detach = db
  .doc("rooms/current")
  .onSnapshot({ includeMetadataChanges: true }, (snap) => {
    const data: DocumentData | undefined = snap.data({
      serverTimestamps: "estimate",
    });
    if (snap.exists) snap.ref.collection("entries").doc();
  });
detach();
db.collectionGroup("rows")
  .orderBy(keys.documentId())
  .limit(5)
  .get({ source: "server" });
clock.fromMillis(123).toDate().getTime();

interface Rank {
  name: string;
  rank: number;
}
const converter: FirestoreDataConverter<Rank> = {
  toFirestore: (model: Partial<Rank>) => ({ ...model }),
  fromFirestore: (row: QueryDocumentSnapshot) => ({
    name: String(row.get("name")),
    rank: Number(row.get("rank")),
  }),
};
const typed: CollectionReference<Rank> = db
  .collection("results")
  .withConverter(converter);
const top: Query<Rank> = typed.orderBy("rank").limit(5);
top.onSnapshot((snapshot) => snapshot.docs[0].data().rank.toFixed());
typed
  .doc("first")
  .get()
  .then((row) => row.data()?.name.toUpperCase());
typed.doc("first").set({ rank: 1 }, { merge: true });
typed.add({ name: "example", rank: 2 });

const singleRead = typed.doc("missing").get();
// @ts-expect-error an absent document can have no data
singleRead.then((row) => row.data().rank);
// @ts-expect-error a whole document must include the name
typed.doc("first").set({ rank: 4 });
// @ts-expect-error invalid direction
top.orderBy("rank", "descending");
// @ts-expect-error filter operators are not JavaScript expressions
top.where("rank", "===", 1);
// @ts-expect-error unsupported source
top.get({ source: "local" });
// @ts-expect-error using a query does not create a document
top.doc();
// @ts-expect-error transactions must return a promise
db.runTransaction(() => 12);
