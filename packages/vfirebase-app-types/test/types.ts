import type {
  FirebaseApp,
  FirebaseAppConfig,
  FirebaseNamespace,
  FirebaseOptions,
} from "vfirebase-app-types";
import type {
  _FirebaseNamespace,
  FirebaseService,
  FirebaseAuthTokenData,
} from "vfirebase-app-types/private";

declare const sdk: FirebaseNamespace;
declare function registerStorage(host: _FirebaseNamespace): void;
declare const internal: _FirebaseNamespace;
registerStorage(internal);
const settings: FirebaseAppConfig = {
  name: "aux",
  automaticDataCollectionEnabled: false,
};
const options: FirebaseOptions = {
  projectId: "demo",
  authDomain: "demo.invalid",
  storageBucket: "demo.appspot.com",
};
const named: FirebaseApp = sdk.initializeApp(options, settings);
sdk.initializeApp(options, named.name);
const primary = sdk.initializeApp(options);
const local: FirebaseService = { app: primary };
const token: FirebaseAuthTokenData = { accessToken: "local" };
token.accessToken.slice(0);
local.INTERNAL?.delete();
named.automaticDataCollectionEnabled = true;
if (primary instanceof sdk.app.App)
  primary.options.storageBucket?.toLowerCase();
sdk.apps.map((app) => app.name);
sdk
  .app()
  .delete()
  .then(() => sdk.app("aux"));
sdk.registerVersion("demo", sdk.SDK_VERSION);
sdk.setLogLevel("warn");
sdk.onLog((e) => e.message.trim(), { level: "info" });
// @ts-expect-error bucket names must be strings
sdk.initializeApp({ storageBucket: 42 });
// @ts-expect-error named lookups take strings
sdk.app(true);
// @ts-expect-error the opt-in setting is a boolean
sdk.initializeApp(options, { automaticDataCollectionEnabled: "yes" });
// @ts-expect-error unknown severity
sdk.setLogLevel("critical");
