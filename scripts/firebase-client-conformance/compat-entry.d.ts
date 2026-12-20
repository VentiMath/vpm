// Typecheck the site's imports through the service declarations. The real
// firebase/compat bundle also defines its own namespace, which can conceal
// a missing method in one of the underlying packages.
import sdk from "@firebase/app-compat";
import "@firebase/auth-compat";
import "@firebase/storage-compat";
import "@firebase/firestore-compat";
import type * as Store from "@firebase/firestore-types";
import type * as Auth from "@firebase/auth-types";

declare const firebase: typeof sdk;
declare namespace firebase {
  type User = Auth.User;
  namespace auth {
    type UserCredential = Auth.UserCredential;
  }
  namespace firestore {
    type DocumentData = Store.DocumentData;
    type CollectionReference<T = DocumentData> = Store.CollectionReference<T>;
    type DocumentReference<T = DocumentData> = Store.DocumentReference<T>;
    type Query<T = DocumentData> = Store.Query<T>;
  }
}
export default firebase;
