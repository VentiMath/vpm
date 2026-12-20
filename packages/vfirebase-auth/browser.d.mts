import type { Auth, User, UserCredential, Unsubscribe } from "./index.mjs";

type Container =
  typeof globalThis extends Record<"HTMLElement", { prototype: infer T }>
    ? T
    : never;
export interface GoogleButtonOptions {
  clientId: string;
  /** Omit for sign-in. An explicit missing or stale user fails closed. */
  linkTo?: User;
  useFedCMForButton?: boolean;
  button?: {
    type?: "standard" | "icon";
    theme?: "outline" | "filled_blue" | "filled_black";
    size?: "large" | "medium" | "small";
    text?: "signin_with" | "signup_with" | "continue_with" | "signin";
    shape?: "rectangular" | "pill" | "circle" | "square";
    logo_alignment?: "left" | "center";
    width?: number | string;
    locale?: string;
  };
  onSuccess(result: UserCredential): void;
  onError(error: unknown): void;
}
/** Mount a Google Identity Services button. Call the returned cleanup when its owner unmounts. */
export function renderGoogleButton(
  auth: Auth,
  container: Container,
  options: GoogleButtonOptions,
): Unsubscribe;

export interface AppleSignInOptions {
  clientId: string;
  redirectURI: string;
  /** Omit for sign-in. Supply the current user for linking. */
  linkTo?: User;
}
export interface AppleSignIn {
  /** Invoke directly from a user gesture. Each attempt can start once. */
  start(): Promise<UserCredential>;
  /** Discard a pending provider reply. Does not close Apple's own window. */
  cancel(): void;
}
export function prepareAppleSignIn(
  auth: Auth,
  options: AppleSignInOptions,
): Promise<AppleSignIn>;
