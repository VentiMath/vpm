import type { FirebaseNamespace, FirebaseApp } from "vfirebase-app-types";
declare module "vfirebase-app-types" {
  interface FirebaseApp {
    fixture(): { bucket: string };
  }
  interface FirebaseNamespace {
    fixture(app?: FirebaseApp): { bucket: string };
  }
}
declare const firebase: FirebaseNamespace;
const app = firebase.app();
firebase.fixture(app).bucket.trim();
app.fixture().bucket.trim();
// @ts-expect-error runtime clients expose getters for identity
app.name = "new-name";
// @ts-expect-error the options reference is fixed
app.options = {};
// @ts-expect-error listing clients does not replace the registry
firebase.apps = [];
