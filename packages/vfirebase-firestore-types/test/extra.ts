import type {
  CollectionReference,
  DocumentReference,
  FirebaseFirestore,
  QueryDocumentSnapshot,
} from "vfirebase-firestore-types";
interface Model {
  tag: string;
  rank: number;
}
declare const items: CollectionReference<Model>;
declare const db: FirebaseFirestore;
const ref: DocumentReference<Model> = items.doc("demo");
const batch = db.batch();
batch.set(ref, { rank: 2 }, { mergeFields: ["rank"] }).delete(ref);
batch.set(ref, { rank: 1, tag: "abc" }).commit();
db.runTransaction(async (transaction) => {
  const result = await transaction.get(ref);
  const version: number | undefined = result.data()?.rank;
  // @ts-expect-error no commit method on a transaction
  transaction.commit();
  // @ts-expect-error transaction writes cannot forget the tag
  transaction.set(ref, { rank: 2 });
  return version;
});
items.where("rank", ">", 1).onSnapshot({
  next(snapshot) {
    const found: QueryDocumentSnapshot<Model> = snapshot.docs[0];
    found.data().rank.toFixed();
    // @ts-expect-error numeric field
    found.data().rank.toLowerCase();
  },
});
// @ts-expect-error set requires a complete model unless merging
batch.set(ref, { tag: "omit-rank" });
// @ts-expect-error explicit mask and merge cannot both be requested
ref.set({ tag: "test" }, { merge: true, mergeFields: ["tag"] });
// @ts-expect-error a write batch cannot read
batch.get(ref);
// @ts-expect-error document identifiers cannot be assigned
ref.id = "wrong";

db.app.options.projectId?.toLowerCase();
// @ts-expect-error Firestore exposes the same typed web client as Storage
db.app.notAService();
