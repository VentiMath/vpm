import isPlainObject from "vis-plain-object";
declare const data: unknown;
if (isPlainObject(data)) {
  const opts: Record<string, unknown> = data;
  // @ts-expect-error A property needs its own type check.
  data.plugins.push("transform");
}
