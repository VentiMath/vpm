import rx = require("vrxjs");
import ops = require("vrxjs/operators");
const input = new rx.Subject<[number, string]>();
const exit = Promise.resolve();
const stream: rx.Observable<string> = input.pipe(
  rx.filter(([id]) => id === 1),
  rx.map(([, s]) => s),
  ops.takeUntil(exit),
);
const subscription: rx.Subscription = stream.subscribe(
  new rx.Subject<string>(),
);
subscription.unsubscribe();
// @ts-expect-error routing keys are numbers
input.next(["id", "value"]);
