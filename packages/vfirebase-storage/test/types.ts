import {
  getStorage,
  ref,
  uploadBytesResumable,
  connectStorageEmulator,
  type UploadTaskSnapshot,
} from "vfirebase-storage";
interface FirebaseApp {
  readonly name: string;
  readonly options: { storageBucket?: string; appId?: string };
  readonly automaticDataCollectionEnabled: boolean;
}
declare const app: FirebaseApp;
const storage = getStorage(app);
const same: FirebaseApp = storage.app;
const object = ref(storage, "trip-uploads/test/pass.png");
connectStorageEmulator(storage, "127.0.0.1", 9199);
const task = uploadBytesResumable(object, new Uint8Array([0]), {
  contentType: "image/png",
});
task.on(
  "state_changed",
  (s) => s.bytesTransferred.toFixed(),
  (e) => e.code.toUpperCase(),
);
task.then((s: UploadTaskSnapshot) => s.metadata.fullPath);
task.on("state_changed")({ complete() {} })();
// @ts-expect-error callers must pass binary content
uploadBytesResumable(object, "data:image/png");
// @ts-expect-error binding the current client is required
getStorage();
void same;
