import { Observable, Subject } from "vrxjs";
import { mergeMap, map, takeUntil } from "vrxjs/operators";
const packets = new Observable<Uint8Array>((observer) => {
  observer.next(new Uint8Array(5));
  return () => {};
});
const exit = new Subject<void>();
const result: Observable<number> = packets.pipe(
  mergeMap((x) => [x, x]),
  map((x) => x.length),
  takeUntil(exit),
);
exit.next();
