import {
  initializeApp,
  getApp,
  getApps,
  deleteApp,
  setLogLevel,
  onLog,
  _getProvider,
  type FirebaseApp,
} from "vfirebase-app";
const app: FirebaseApp = initializeApp(
  { apiKey: "example", projectId: "demo" },
  { name: "custom" },
);
app.automaticDataCollectionEnabled = false;
getApps().forEach((value) => value.name.toLowerCase());
const again: FirebaseApp = getApp("custom");
_getProvider(again, "heartbeat")
  .getImmediate()
  .getHeartbeatsHeader()
  .then((s) => s.slice(1));
onLog((e) => e.message.toLowerCase(), { level: "warn" });
setLogLevel("silent");
deleteApp(again);
// @ts-expect-error name is immutable
app.name = "other";
// @ts-expect-error app settings require a boolean
initializeApp({}, { automaticDataCollectionEnabled: "true" });
