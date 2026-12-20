export interface UserInfo {
  readonly uid: string;
  readonly providerId: string;
  readonly displayName: string | null;
  readonly email: string | null;
  readonly phoneNumber: string | null;
  readonly photoURL: string | null;
}
export interface IdTokenResult {
  readonly claims: Record<string, unknown>;
  readonly token: string;
  readonly authTime: string;
  readonly issuedAtTime: string;
  readonly expirationTime: string;
  readonly signInProvider: string | null;
  readonly signInSecondFactor: string | null;
}
export interface User extends UserInfo {
  readonly emailVerified: boolean;
  readonly isAnonymous: boolean;
  readonly providerData: UserInfo[];
  readonly metadata: { creationTime?: string; lastSignInTime?: string };
  readonly tenantId: string | null;
  readonly refreshToken: string;
  getIdToken(forceRefresh?: boolean): Promise<string>;
  getIdTokenResult(forceRefresh?: boolean): Promise<IdTokenResult>;
  toJSON(): object;
}
export interface UserCredential {
  readonly user: User;
  readonly operationType: "link" | "signIn";
  readonly providerId: string | null;
}
export class AuthError extends Error {
  constructor(code: string);
  readonly code: string;
}
export interface AuthCredential {
  readonly providerId: string;
  readonly signInMethod: string;
}
export interface OAuthCredential extends AuthCredential {
  readonly accessToken?: string;
  readonly idToken?: string;
  readonly nonce?: string;
}
export class OAuthProvider {
  readonly providerId: string;
  constructor(providerId: string);
  addScope(scope: string): this;
  getScopes(): string[];
  credential(options: {
    idToken?: string;
    accessToken?: string;
    rawNonce?: string;
  }): OAuthCredential;
}
export class GoogleAuthProvider extends OAuthProvider {
  static readonly PROVIDER_ID: "google.com";
  static readonly GOOGLE_SIGN_IN_METHOD: "google.com";
  constructor();
  static credential(
    idToken?: string | null,
    accessToken?: string | null,
  ): OAuthCredential;
}
export type Unsubscribe = () => void;
export type NextOrObserver<T> =
  | ((value: T) => unknown)
  | { next?: (value: T) => unknown; error?: (err: AuthError) => unknown };
export interface Persistence {
  readonly type: "LOCAL" | "SESSION" | "NONE";
}
export const inMemoryPersistence: Persistence;
export const browserSessionPersistence: Persistence;
export const browserLocalPersistence: Persistence;
export const indexedDBLocalPersistence: Persistence;
declare const popup: unique symbol;
export interface PopupRedirectResolver {
  readonly [popup]: true;
}
export const browserPopupRedirectResolver: PopupRedirectResolver;
export interface Dependencies {
  persistence?: Persistence | Persistence[];
  popupRedirectResolver?: PopupRedirectResolver | undefined;
}
interface App {
  readonly name: string;
  readonly options: { apiKey?: string; appId?: string; projectId?: string };
}
export interface Auth<A extends App = App> {
  readonly app: A;
  readonly name: string;
  readonly currentUser: User | null;
  authStateReady(): Promise<void>;
  signOut(): Promise<void>;
  onAuthStateChanged(
    listener: NextOrObserver<User | null>,
    error?: (error: AuthError) => void,
  ): Unsubscribe;
  onIdTokenChanged(
    listener: NextOrObserver<User | null>,
    error?: (error: AuthError) => void,
  ): Unsubscribe;
}
export function initializeAuth<A extends App>(
  app: A,
  options?: Dependencies,
): Auth<A>;
export function getAuth<A extends App>(app: A): Auth<A>;
export function connectAuthEmulator(
  auth: Auth,
  url: string,
  options?: { disableWarnings?: boolean },
): void;
export function signInAnonymously(auth: Auth): Promise<UserCredential>;
export function signInWithEmailAndPassword(
  auth: Auth,
  email: string,
  password: string,
): Promise<UserCredential>;
export function signInWithCustomToken(
  auth: Auth,
  token: string,
): Promise<UserCredential>;
export function signInWithCredential(
  auth: Auth,
  credential: OAuthCredential,
): Promise<UserCredential>;
export function linkWithCredential(
  user: User,
  credential: OAuthCredential,
): Promise<UserCredential>;
export function signInWithPopup(
  auth: Auth,
  provider: OAuthProvider,
): Promise<UserCredential>;
export function linkWithPopup(
  user: User,
  provider: OAuthProvider,
): Promise<UserCredential>;
export function signOut(auth: Auth): Promise<void>;
export function onAuthStateChanged(
  auth: Auth,
  ...args: Parameters<Auth["onAuthStateChanged"]>
): Unsubscribe;
export function onIdTokenChanged(
  auth: Auth,
  ...args: Parameters<Auth["onIdTokenChanged"]>
): Unsubscribe;
export function getIdToken(user: User, forceRefresh?: boolean): Promise<string>;
export function getIdTokenResult(
  user: User,
  forceRefresh?: boolean,
): Promise<IdTokenResult>;
