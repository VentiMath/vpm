import type * as Core from "vfirebase-app";
import type { Component, Name, ComponentContainer } from "vfirebase-component";
import type * as Util from "vfirebase-util";

export interface FirebaseApp extends Core.FirebaseApp {
  delete(): Promise<void>;
  readonly _delegate: Core.FirebaseApp;
  readonly firebase: FirebaseNamespace;
  readonly container: ComponentContainer;
  toJSON(): Pick<
    Core.FirebaseApp,
    "name" | "options" | "automaticDataCollectionEnabled"
  >;
}

export interface FirebaseNamespace {
  initializeApp(
    options?: Core.FirebaseOptions,
    settings?: string | Core.FirebaseAppSettings,
  ): FirebaseApp;
  app: {
    (name?: string): FirebaseApp;
    App: abstract new (...args: never[]) => FirebaseApp;
  };
  readonly apps: FirebaseApp[];
  readonly SDK_VERSION: string;
  registerVersion: typeof Core.registerVersion;
  setLogLevel: typeof Core.setLogLevel;
  onLog: typeof Core.onLog;
}

export interface _FirebaseService {
  app: FirebaseApp;
  INTERNAL?: { delete(): Promise<void> };
}

export interface _FirebaseNamespace extends FirebaseNamespace {
  INTERNAL: {
    registerComponent<K extends Name>(
      component: Component<K>,
    ): ((app?: FirebaseApp) => unknown) | null;
    modularAPIs: typeof Core;
    createFirebaseNamespace(): _FirebaseNamespace;
    removeApp(name: string): void;
    extendNamespace(props: object): void;
    useAsService(app: FirebaseApp, key: string): string | null;
    ErrorFactory: typeof Util.ErrorFactory;
    createSubscribe: typeof Util.createSubscribe;
    deepExtend: typeof Util.deepExtend;
  };
}
declare module "vfirebase-component" {
  interface NameServiceMapping {
    "app-compat": FirebaseApp;
  }
}
declare const firebase: _FirebaseNamespace;
export default firebase;
