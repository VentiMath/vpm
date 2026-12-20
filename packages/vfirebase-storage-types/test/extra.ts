import type {
  Reference,
  TaskState,
  UploadTaskSnapshot,
} from "vfirebase-storage-types";
declare const ref: Reference;
const task = ref.put(new Blob(["fixture"]));
const bytes: Promise<number> = task.then((snapshot) => snapshot.totalBytes);
const path: Promise<string> = task.then(
  async (snapshot) => snapshot.ref.fullPath,
);
const recover: Promise<UploadTaskSnapshot | number> = task.catch(
  (error) => error.status,
);
// @ts-expect-error the result keeps its callback type
const wrong: Promise<string> = task.then((snapshot) => snapshot.totalBytes);
const off = task.on("state_changed")({
  next(snapshot) {
    const state: TaskState = snapshot.state;
    if (state === "success") snapshot.metadata.size.toFixed();
  },
});
off();
// @ts-expect-error invalid event
task.on("done", () => {});
// @ts-expect-error invalid encoding
ref.putString("data", "utf-16");
// @ts-expect-error snapshots expose immutable progress
task.snapshot.bytesTransferred = 0;
// @ts-expect-error client paths are immutable
ref.fullPath = "different";
