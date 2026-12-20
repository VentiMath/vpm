/** All eight web config entries are optional strings. */
type ConfigKey =
  | "projectId"
  | "appId"
  | "apiKey"
  | "authDomain"
  | "measurementId"
  | "messagingSenderId"
  | "storageBucket"
  | "databaseURL";
export type FirebaseOptions = Partial<Record<ConfigKey, string>>;

export interface FirebaseAppConfig {
  automaticDataCollectionEnabled?: boolean;
  name?: string;
}

/** Service modules extend this interface when they are imported. */
export interface FirebaseApp {
  readonly options: FirebaseOptions;
  readonly name: string;
  delete(): Promise<void>;
  automaticDataCollectionEnabled: boolean;
}

// A constructor token for namespace.app.App and instanceof checks. Clients
// come from initializeApp, never from constructing a bare options object.
export declare const FirebaseApp: abstract new (
  ...args: never[]
) => FirebaseApp;

type Level = "silent" | "error" | "warn" | "info" | "verbose" | "debug";
type LogEntry = {
  type: string;
  level: Level;
  args: unknown[];
  message: string;
};

export interface FirebaseNamespace {
  readonly SDK_VERSION: string;
  readonly apps: FirebaseApp[];
  readonly app: {
    (name?: string): FirebaseApp;
    App: typeof FirebaseApp;
  };
  initializeApp(
    options: FirebaseOptions,
    settings?: string | FirebaseAppConfig,
  ): FirebaseApp;
  onLog(
    handler: ((event: LogEntry) => void) | null,
    filter?: { level: Level },
  ): void;
  setLogLevel(level: Level): void;
  registerVersion(library: string, version: string, variant?: string): void;
}

export interface VersionService {
  version: string;
  library: string;
}

declare module "vfirebase-component" {
  interface NameServiceMapping {
    "app-version": VersionService;
    "platform-identifier": VersionService;
  }
}
