export declare enum ExceptionCode {
  Unimplemented = "UNIMPLEMENTED",
  Unavailable = "UNAVAILABLE",
}
export type ExceptionData = Record<string, any>;
export declare class CapacitorException extends Error {
  readonly code?: ExceptionCode;
  readonly data?: ExceptionData;
  constructor(message: string, code?: ExceptionCode, data?: ExceptionData);
}
export type ListenerCallback = (value: any, ...args: any[]) => void;
export interface PluginListenerHandle {
  remove(): Promise<void>;
}
export interface Plugin {
  addListener(
    eventName: string,
    listener: ListenerCallback,
  ): Promise<PluginListenerHandle>;
  removeAllListeners(): Promise<void>;
}
export type PluginImplementations = Record<string, unknown>;
export type RegisterPlugin = <T>(
  name: string,
  implementations?: Readonly<PluginImplementations>,
) => T;
export type PermissionState =
  | "prompt"
  | "prompt-with-rationale"
  | "granted"
  | "denied";
export interface CapacitorGlobal {
  getPlatform(): string;
  isNativePlatform(): boolean;
  isPluginAvailable(name: string): boolean;
  registerPlugin: RegisterPlugin;
  convertFileSrc(value: string): string;
  Exception: typeof CapacitorException;
  DEBUG?: boolean;
  isLoggingEnabled?: boolean;
}
export declare const Capacitor: CapacitorGlobal;
export declare const registerPlugin: RegisterPlugin;
export declare class WebPlugin implements Plugin {
  addListener(
    eventName: string,
    listener: ListenerCallback,
  ): Promise<PluginListenerHandle>;
  removeAllListeners(): Promise<void>;
  protected hasListeners(eventName: string): boolean;
  protected notifyListeners(
    eventName: string,
    data: any,
    retainUntilConsumed?: boolean,
  ): void;
  protected registerWindowListener(
    windowEvent: string,
    pluginEvent: string,
  ): void;
  protected unimplemented(message?: string): CapacitorException;
  protected unavailable(message?: string): CapacitorException;
}
