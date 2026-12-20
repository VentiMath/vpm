import type {
  FirebaseStorage,
  UploadTask,
  UploadTaskSnapshot,
  Reference,
  FullMetadata,
} from "vfirebase-storage-types";

declare const storage: FirebaseStorage;
declare const file: File;
declare const updateChecklist: (fields: {
  boardingPassOutboundPath: string;
}) => Promise<void>;
async function upload(trip: string, name: string) {
  const path = `trip-uploads/${trip}/${name}`;
  const dest: Reference = storage.ref(path);
  const task: UploadTask = dest.put(file, { contentType: file.type });
  const stop = task.on(
    "state_changed",
    (snapshot) => {
      const progress: number = snapshot.bytesTransferred / snapshot.totalBytes;
      snapshot.ref.fullPath.toLowerCase();
    },
    (error) => error.status.toFixed(),
  );
  const result: UploadTaskSnapshot = await task;
  stop();
  await updateChecklist({ boardingPassOutboundPath: path });
  const meta: FullMetadata = result.metadata;
  return [meta.contentType, meta.size, meta.fullPath];
}
storage.useEmulator("localhost", 9199);
const ref = storage.ref("trips").child("passes");
ref.put(new Uint8Array(5), { customMetadata: { trip: "demo" } });
ref.putString("example", "raw");
ref.list({ maxResults: 5 }).then((page) => page.items.map((item) => item.name));
ref.parent?.getMetadata().then((meta) => meta.bucket);
ref.getDownloadURL().then((url) => url.slice(0, 5));
// @ts-expect-error upload paths must be strings
storage.ref(501);
// @ts-expect-error use putString to upload a string
ref.put("not a File");
// @ts-expect-error custom metadata values must be strings
ref.put(file, { customMetadata: { number: 12 } });
// @ts-expect-error a MIME type is a string
ref.put(file, { contentType: 500 });
// @ts-expect-error a reference at the bucket root may have no parent
ref.parent.fullPath;
