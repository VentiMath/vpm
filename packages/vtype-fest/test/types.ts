import type { PartialDeep, PartialDeepOptions } from 'vtype-fest';
import type { PartialDeep as LegacyPath } from 'vtype-fest/source/partial-deep';

type Nav = {
  readonly id: string;
  label: string;
  children: readonly Nav[];
  onOpen: (index: number) => string;
};
type User = {
  settings: { layout: { width: number; color: 'light' | 'dark' }; contrast: number };
  profile: { joined: Date; matcher: RegExp; score: number | null };
  navigation: Nav[];
};

const patch: PartialDeep<User> = {
  settings: { layout: { color: 'dark' } },
  profile: { score: null, joined: new Date() },
};
const alias: LegacyPath<User> = patch;
const back: PartialDeep<User> = alias;
// @ts-expect-error nested literal values stay narrow
patch.settings = { layout: { color: 'system' } };
// @ts-expect-error a partial object is not a Date
patch.profile = { joined: {} };
// @ts-expect-error preserve the RegExp interface
patch.profile = { matcher: { source: 'q' } };
// @ts-expect-error replacing an array requires complete items
patch.navigation = [{ label: 'Calendar' }];

const update: PartialDeep<Nav> = { onOpen: n => String(n) };
// @ts-expect-error patching does not remove readonly
update.id = 'next';
// @ts-expect-error a callback keeps its parameter type
update.onOpen = (index: string) => index;
// @ts-expect-error child arrays keep their read-only contract
update.children?.pop();

const nested: PartialDeep<Nav, {recurseIntoArrays: true}> =
  { children: [{ children: [{ label: 'Session' }] }, undefined] };
// @ts-expect-error recursive arrays also retain readonly
nested.children?.push({});
type StrictLists = { recurseIntoArrays: true; allowUndefinedInNonTupleArrays: false };
const options: PartialDeepOptions = { recurseIntoArrays: true, allowUndefinedInNonTupleArrays: false };
const rows: PartialDeep<Nav[], StrictLists> = [{}];
rows.push({ label: 'Events' });
// @ts-expect-error explicit opt-out applies at every depth
rows.push({ children: [undefined] });
const tuple: PartialDeep<readonly [Nav, number], StrictLists> = [{ id: 'a' }];
// @ts-expect-error the second slot retains its own type
const wrong: typeof tuple = [{}, '2'];
// @ts-expect-error fixed lengths remain bounded
const extra: typeof tuple = [{}, 2, 3];

type Section = { kind: 'link'; href: string } | { kind: 'menu'; open: boolean };
const entry: PartialDeep<Section> = { kind: 'link' };
// @ts-expect-error narrowing still separates the two variants
const mixed: PartialDeep<Section> = { kind: 'link', open: true };

const lookup: PartialDeep<Map<Nav, Set<User>>> = new Map();
lookup.set({ id: 'a' }, new Set([patch]));
// @ts-expect-error map keys still respect the model
lookup.set({ id: 123 }, new Set());
const view: PartialDeep<ReadonlyMap<Nav, ReadonlySet<User>>> = lookup;
// @ts-expect-error do not expose mutable map methods
view.clear();
// @ts-expect-error nested sets remain read-only
view.get({})?.add({});
type Counter = ((a: number) => string) & { count: number };
// @ts-expect-error keep required static metadata on callable values
const incomplete: PartialDeep<Counter> = (n: number) => String(n);
type Code = string & {readonly brand: unique symbol};
// @ts-expect-error branding cannot be erased
const invalidCode: PartialDeep<Code> = 'any';

class Label { constructor(public id: string) {} }
// @ts-expect-error keep class constructors constructible
const invalidConstructor: PartialDeep<typeof Label> = {};
const list: PartialDeep<User, {recurseIntoArrays: true}> = { navigation: [undefined, { label: 'Notes' }] };
const top: PartialDeep<number | string | null> = null;
// @ts-expect-error a primitive union cannot accept a new member
const invalidTop: typeof top = false;
