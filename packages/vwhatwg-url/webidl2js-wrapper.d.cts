interface Installer {
  install(window: object, globals?: readonly string[]): void;
}
export declare const URL: Installer;
export declare const URLSearchParams: Installer;
