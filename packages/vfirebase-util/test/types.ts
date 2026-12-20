import {
  ErrorFactory,
  Deferred,
  createSubscribe,
  getExperimentalSetting,
  deepCopy,
  base64,
  createMockUserToken,
  type Observer,
  type FirebaseError,
} from "vfirebase-util";
const e = new ErrorFactory<"bad" | "ok", { bad: { name: string } }>(
  "app",
  "App",
  { bad: "invalid", ok: "ok" },
);
const err: FirebaseError = e.create("bad", { name: "n" });
e.create("ok");
// @ts-expect-error the bad message requires data
e.create("bad");
const d = new Deferred<number>();
const subscribe = createSubscribe<number>((o: Observer<number>) => o.next(1));
subscribe((x) => d.resolve(x));
const age: number | undefined = getExperimentalSetting("authIdTokenMaxAge");
base64.encodeByteArray(new Uint8Array(8), true);
deepCopy({ x: 3 }).x.toFixed();
createMockUserToken({ sub: "fixture" });
// @ts-expect-error missing user_id or sub
createMockUserToken({ uid: "test" });
