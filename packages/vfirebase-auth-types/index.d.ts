import type { FirebaseApp } from "vfirebase-app-types";

type NullableText = string | null;
export interface UserInfo {
  uid: string;
  providerId: string;
  displayName: NullableText;
  email: NullableText;
  photoURL: NullableText;
  phoneNumber: NullableText;
}
export type UserMetadata = Partial<
  Record<"lastSignInTime" | "creationTime", string>
>;
export interface AdditionalUserInfo {
  isNewUser: boolean;
  profile: object | null;
  username?: NullableText;
  providerId: NullableText;
}

export interface Error extends globalThis.Error {
  code: string;
}
export interface AuthError extends Error {
  email?: string;
  credential?: AuthCredential;
  phoneNumber?: string;
  tenantId?: string;
}
export interface IdTokenResult {
  token: string;
  claims: Record<string, unknown>;
  authTime: string;
  issuedAtTime: string;
  expirationTime: string;
  signInProvider: NullableText;
  signInSecondFactor: NullableText;
}
export interface UserCredential {
  user: User | null;
  credential: AuthCredential | null;
  operationType?: NullableText;
  additionalUserInfo?: AdditionalUserInfo | null;
}

export interface AuthProvider {
  providerId: string;
}
export declare abstract class AuthCredential {
  providerId: string;
  signInMethod: string;
  toJSON(): object;
}
export interface OAuthCredentialOptions {
  accessToken?: string;
  idToken?: string;
  rawNonce?: string;
}
export declare class OAuthCredential extends AuthCredential {
  private constructor();
  accessToken?: string;
  idToken?: string;
  secret?: string;
}

type AuthResult = Promise<UserCredential>;
interface InteractiveActions {
  linkWithCredential(value: AuthCredential): AuthResult;
  linkWithPopup(provider: AuthProvider): AuthResult;
  reauthenticateWithCredential(value: AuthCredential): AuthResult;
  reauthenticateWithPopup(provider: AuthProvider): AuthResult;
}
export interface User extends UserInfo, InteractiveActions {
  emailVerified: boolean;
  isAnonymous: boolean;
  metadata: UserMetadata;
  providerData: Array<UserInfo | null>;
  refreshToken: string;
  getIdToken(forceRefresh?: boolean): Promise<string>;
  getIdTokenResult(forceRefresh?: boolean): Promise<IdTokenResult>;
  reload(): Promise<void>;
  unlink(providerId: string): Promise<User>;
  updateProfile(
    fields: Partial<Pick<UserInfo, "displayName" | "photoURL">>,
  ): Promise<void>;
  updateEmail(email: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
  delete(): Promise<void>;
  toJSON(): object;
}

// The compatibility SDK exposes factories as static properties and also
// publishes their instance constructors on the auth namespace.
declare class ScopedProvider implements AuthProvider {
  providerId: string;
  addScope(scope: string): AuthProvider;
  setCustomParameters(parameters: object): AuthProvider;
}
export declare class GoogleAuthProvider_Instance extends ScopedProvider {}
export declare class GoogleAuthProvider extends GoogleAuthProvider_Instance {
  static PROVIDER_ID: string;
  static GOOGLE_SIGN_IN_METHOD: string;
  static credential(
    idToken?: NullableText,
    accessToken?: NullableText,
  ): AuthCredential;
}
export declare class OAuthProvider extends ScopedProvider {
  constructor(providerId: string);
  credential(
    options: OAuthCredentialOptions | NullableText,
    accessToken?: string,
  ): OAuthCredential;
}
export declare class EmailAuthProvider_Instance implements AuthProvider {
  providerId: string;
}
export declare class EmailAuthProvider extends EmailAuthProvider_Instance {
  static PROVIDER_ID: string;
  static EMAIL_PASSWORD_SIGN_IN_METHOD: string;
  static EMAIL_LINK_SIGN_IN_METHOD: string;
  static credential(email: string, password: string): AuthCredential;
  static credentialWithLink(email: string, link: string): AuthCredential;
}
export declare class SAMLAuthProvider implements AuthProvider {
  constructor(id: string);
  providerId: string;
}
declare class TokenProvider extends ScopedProvider {
  static PROVIDER_ID: string;
  static credential(token: string): AuthCredential;
}
export declare class GithubAuthProvider_Instance extends ScopedProvider {}
export declare class GithubAuthProvider extends TokenProvider {
  static GITHUB_SIGN_IN_METHOD: string;
}
export declare class FacebookAuthProvider_Instance extends ScopedProvider {}
export declare class FacebookAuthProvider extends TokenProvider {
  static FACEBOOK_SIGN_IN_METHOD: string;
}
export declare class TwitterAuthProvider_Instance extends ScopedProvider {}
export declare class TwitterAuthProvider extends TwitterAuthProvider_Instance {
  static PROVIDER_ID: string;
  static TWITTER_SIGN_IN_METHOD: string;
  static credential(token: string, secret: string): AuthCredential;
}

export interface ApplicationVerifier {
  readonly type: string;
  verify(): Promise<string>;
}
// A server typecheck has no DOM library. Keep the ID form available there
// and accept an element only when the host supplies its declaration.
type HostElement = typeof globalThis extends {
  HTMLElement: { prototype: infer Element };
}
  ? Element
  : never;
export declare class RecaptchaVerifier_Instance implements ApplicationVerifier {
  constructor(
    container: string | HostElement,
    parameters?: object,
    app?: FirebaseApp,
  );
  readonly type: string;
  render(): Promise<number>;
  verify(): Promise<string>;
  clear(): void;
}
export declare class RecaptchaVerifier extends RecaptchaVerifier_Instance {}
export declare class PhoneAuthCredential extends AuthCredential {
  private constructor();
}
export declare class PhoneAuthProvider_Instance implements AuthProvider {
  constructor(auth?: FirebaseAuth);
  providerId: string;
  verifyPhoneNumber(
    phoneNumber: string,
    verifier: ApplicationVerifier,
  ): Promise<string>;
}
export declare class PhoneAuthProvider extends PhoneAuthProvider_Instance {
  static PROVIDER_ID: string;
  static PHONE_SIGN_IN_METHOD: string;
  static credential(id: string, code: string): PhoneAuthCredential;
}
export interface PhoneMultiFactorAssertion {
  readonly factorId: string;
}
export declare class PhoneMultiFactorGenerator {
  static FACTOR_ID: string;
  static assertion(value: PhoneAuthCredential): PhoneMultiFactorAssertion;
}

type UserEvent = (user: User | null) => void;
type Failure = (reason: Error) => void;
type Observer = { next: UserEvent; error?: Failure; complete?: () => void };
type Subscribe = (
  listener: UserEvent | Observer,
  error?: Failure,
  complete?: () => void,
) => () => void;
export interface AuthSettings {
  appVerificationDisabledForTesting: boolean;
}
export type Persistence = string;
export interface EmulatorConfig {
  readonly host: string;
  readonly port: number | null;
  readonly protocol: string;
  readonly options: { readonly disableWarnings: boolean };
}
export declare class FirebaseAuth {
  private constructor();
  static Persistence: Record<"SESSION" | "NONE" | "LOCAL", Persistence>;
  readonly app: FirebaseApp;
  readonly currentUser: User | null;
  readonly emulatorConfig: EmulatorConfig | null;
  readonly settings: AuthSettings;
  languageCode: NullableText;
  tenantId: NullableText;
  onAuthStateChanged: Subscribe;
  onIdTokenChanged: Subscribe;
  signInWithCredential(value: AuthCredential): AuthResult;
  signInWithPopup(provider: AuthProvider): AuthResult;
  signInWithEmailAndPassword(email: string, password: string): AuthResult;
  signInAnonymously(): AuthResult;
  signInWithCustomToken(token: string): AuthResult;
  signOut(): Promise<void>;
  useEmulator(url: string, options?: { disableWarnings?: boolean }): void;
  setPersistence(value: Persistence): Promise<void>;
  useDeviceLanguage(): void;
  updateCurrentUser(user: User | null): Promise<void>;
}

// The callable service and its static constructors share a single property.
type ProviderKey = keyof typeof import("./index.js") &
  (
    | `${string}Provider`
    | `${string}Provider_Instance`
    | "RecaptchaVerifier"
    | "RecaptchaVerifier_Instance"
    | "PhoneMultiFactorGenerator"
  );
type Constructors = Pick<typeof import("./index.js"), ProviderKey>;
export type AuthNamespace = Constructors & {
  (client?: FirebaseApp): FirebaseAuth;
  Auth: typeof FirebaseAuth;
};
declare module "vfirebase-app-types" {
  interface FirebaseApp {
    auth?(): FirebaseAuth;
  }
  interface FirebaseNamespace {
    auth?: AuthNamespace;
  }
}
declare module "vfirebase-component" {
  interface NameServiceMapping {
    "auth-compat": FirebaseAuth;
  }
}
