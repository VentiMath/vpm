import firebase, {
  type FirebaseApp,
  type FirebaseNamespace,
} from "vfirebase-app-compat";

interface Fixture {
  app: FirebaseApp;
  path: string;
}
declare module "vfirebase-app-compat" {
  interface FirebaseApp {
    fixture(): Fixture;
  }
  interface FirebaseNamespace {
    fixture(app?: FirebaseApp): Fixture;
  }
}
const sdk: FirebaseNamespace = firebase;
const app: FirebaseApp = sdk.initializeApp(
  { projectId: "demo" },
  { name: "demo" },
);
sdk.fixture(app).path.toUpperCase();
firebase.app("demo").fixture().path.toLowerCase();
app.automaticDataCollectionEnabled = true;
firebase.INTERNAL.modularAPIs.getApp(app.name).options.appId?.toLowerCase();
firebase.apps[0].delete().then(() => {});
// @ts-expect-error app keys are strings
firebase.app(42);
// @ts-expect-error services require an app
firebase.fixture({ name: "other" });
