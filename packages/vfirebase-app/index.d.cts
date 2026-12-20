import type {
  Component,
  ComponentContainer,
  Name,
  Provider,
} from "vfirebase-component";
import type { LogCallback, LogLevelString, LogOptions } from "vfirebase-logger";
export { FirebaseError } from "vfirebase-util";
export interface FirebaseOptions {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  appId?: string;
  storageBucket?: string;
  databaseURL?: string;
  measurementId?: string;
  messagingSenderId?: string;
}
export interface FirebaseAppSettings {
  name?: string;
  automaticDataCollectionEnabled?: boolean;
}
export interface FirebaseApp {
  readonly name: string;
  readonly options: FirebaseOptions;
  automaticDataCollectionEnabled: boolean;
}
export interface _FirebaseAppInternal extends FirebaseApp {
  readonly container: ComponentContainer;
  readonly config: FirebaseAppSettings;
  isDeleted: boolean;
  checkDestroyed(): void;
}
export interface _FirebaseService {
  app: FirebaseApp;
  _delete(): Promise<void>;
}
export const SDK_VERSION: string;
export function initializeApp(
  options?: FirebaseOptions,
  settings?: string | FirebaseAppSettings,
): FirebaseApp;
export function getApp(name?: string): FirebaseApp;
export function getApps(): FirebaseApp[];
export function deleteApp(app: FirebaseApp): Promise<void>;
export function onLog(callback: LogCallback | null, options?: LogOptions): void;
export function setLogLevel(level: LogLevelString): void;
export function registerVersion(
  library: string,
  version: string,
  variant?: string,
): void;
export const _DEFAULT_ENTRY_NAME: "[DEFAULT]";
export const _apps: Map<string, FirebaseApp>;
export const _components: Map<string, Component<any>>;
export function _getProvider<K extends Name>(
  app: FirebaseApp,
  name: K,
): Provider<K>;
export function _registerComponent<K extends Name>(
  component: Component<K>,
): boolean;
export function _removeServiceInstance<K extends Name>(
  app: FirebaseApp,
  name: K,
  id?: string,
): void;
export function _addComponent<K extends Name>(
  app: FirebaseApp,
  component: Component<K>,
): void;
export function _addOrOverwriteComponent<K extends Name>(
  app: FirebaseApp,
  component: Component<K>,
): void;
export function _clearComponents(): void;
export function _isFirebaseApp(value: unknown): value is FirebaseApp;
export function _isFirebaseServerApp(value: unknown): boolean;
export function _isFirebaseServerAppSettings(value: unknown): boolean;
declare module "vfirebase-component" {
  interface NameServiceMapping {
    app: FirebaseApp;
    "platform-logger": { getPlatformInfoString(): string };
    heartbeat: {
      triggerHeartbeat(): Promise<void>;
      getHeartbeatsHeader(): Promise<string>;
    };
  }
}
