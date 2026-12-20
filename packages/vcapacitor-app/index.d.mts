import type { PluginListenerHandle } from "vcapacitor-core";
export interface AppLaunchUrl {
  url: string;
}
export interface URLOpenListenerEvent extends AppLaunchUrl {
  iosSourceApplication?: any;
  iosOpenInPlace?: boolean;
}
export interface AppState {
  isActive: boolean;
}
export interface AppLanguageCode {
  value: string;
}
export interface AppInfo {
  id: string;
  name: string;
  version: string;
  build: string;
}
export interface RestoredListenerEvent {
  pluginId: string;
  methodName: string;
  success: boolean;
  data?: any;
  error?: { message: string };
}
export interface BackButtonListenerEvent {
  canGoBack: boolean;
}
export interface EdgeGestureListenerEvent {
  phase: "start" | "progress" | "cancel" | "commit";
  progress?: number;
  swipeEdge?: "left" | "right" | "none";
  touchX?: number;
  touchY?: number;
}
export interface ToggleBackButtonHandlerOptions {
  enabled: boolean;
}
export interface ToggleEdgeGestureHandlerOptions {
  enabled: boolean;
}
export type URLOpenListener = (event: URLOpenListenerEvent) => void;
export type StateChangeListener = (state: AppState) => void;
export type RestoredListener = (event: RestoredListenerEvent) => void;
export type BackButtonListener = (event: BackButtonListenerEvent) => void;
export type EdgeGestureListener = (event: EdgeGestureListenerEvent) => void;
interface Events {
  appUrlOpen: URLOpenListener;
  appStateChange: StateChangeListener;
  appRestoredResult: RestoredListener;
  pause: () => void;
  resume: () => void;
  backButton: BackButtonListener;
  edgeGesture: EdgeGestureListener;
}
export interface AppPlugin {
  getLaunchUrl(): Promise<AppLaunchUrl | undefined>;
  addListener<E extends keyof Events>(
    name: E,
    listener: Events[E],
  ): Promise<PluginListenerHandle>;
  removeAllListeners(): Promise<void>;
  getState(): Promise<AppState>;
  getInfo(): Promise<AppInfo>;
  getAppLanguage(): Promise<AppLanguageCode>;
  exitApp(): Promise<void>;
  minimizeApp(): Promise<void>;
  toggleBackButtonHandler(
    options: ToggleBackButtonHandlerOptions,
  ): Promise<void>;
  toggleEdgeGestureHandler(
    options: ToggleEdgeGestureHandlerOptions,
  ): Promise<void>;
}
export declare const App: AppPlugin;
