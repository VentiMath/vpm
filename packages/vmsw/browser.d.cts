import type { HttpHandler } from "./index.cjs";
export interface StartOptions {
  quiet?: boolean;
  onUnhandledRequest?: "bypass";
  serviceWorker?: { url?: string; options?: RegistrationOptions };
}
export interface SetupWorker {
  start(options?: StartOptions): Promise<ServiceWorkerRegistration | undefined>;
  stop(): void;
}
export declare function setupWorker(...handlers: HttpHandler[]): SetupWorker;
