import type { FirebaseApp, FirebaseNamespace } from "./index.js";

/** Service handles passed across the compatibility SDK boundary. */
export interface FirebaseServiceInternals {
  delete(): Promise<void>;
}
export interface FirebaseService {
  readonly app: FirebaseApp;
  INTERNAL?: FirebaseServiceInternals;
}

export type AppHook = (event: string, client: FirebaseApp) => void;
export interface FirebaseServiceNamespace<Service extends FirebaseService> {
  (client?: FirebaseApp): Service;
}

export interface PlatformLoggerService {
  getPlatformInfoString(): string;
}

export interface FirebaseAuthTokenData {
  accessToken: string;
}
type TokenObserver = (value: string | null) => void;
export interface FirebaseAppInternals {
  getUid(): string | null;
  getToken(forceRefresh?: boolean): Promise<FirebaseAuthTokenData | null>;
  addAuthTokenListener(observer: TokenObserver): void;
  removeAuthTokenListener(observer: TokenObserver): void;
}

/** Registration is structurally typed so a consumer does not need a second
 * copy of the component runtime to describe the service it supplies. */
type Registration = {
  readonly name: string;
  readonly type: "PUBLIC" | "PRIVATE" | "VERSION";
  readonly instanceFactory: (...args: never[]) => unknown;
};
export interface _FirebaseNamespace extends FirebaseNamespace {
  INTERNAL: {
    registerComponent(
      component: Registration,
    ): ((client?: FirebaseApp) => unknown) | null;
    createFirebaseNamespace(): FirebaseNamespace;
    extendNamespace(fields: Record<string, unknown>): void;
    deepExtend(target: unknown, source: unknown): unknown;
  };
}
