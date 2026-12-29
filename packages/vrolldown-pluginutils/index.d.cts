type Pattern = string | RegExp;
type PathOptions = { cleanUrl?: boolean };
type PathTest<K> = { kind: K; pattern: Pattern; params: PathOptions };
type Group<K> = { kind: K; args: FilterExpression[] };
type Wrapper<K> = { kind: K; expr: FilterExpression };
type Query = { kind: "query"; key: string; pattern: Pattern | boolean };
type Code = { kind: "code"; pattern: Pattern };
type ModuleType = { kind: "moduleType"; pattern: string };
export type QueryFilterObject = Record<string, Pattern | boolean>;
export type FilterExpression =
  | PathTest<"id">
  | PathTest<"importerId">
  | Group<"and">
  | Group<"or">
  | Wrapper<"not">
  | Query
  | Code
  | ModuleType;
export type FilterExpressionKind = FilterExpression["kind"];
export type TopLevelFilterExpression = Wrapper<"include"> | Wrapper<"exclude">;
export function and(...conditions: FilterExpression[]): Group<"and">;
export function or(...conditions: FilterExpression[]): Group<"or">;
export function not(condition: FilterExpression): Wrapper<"not">;
export function include(condition: FilterExpression): Wrapper<"include">;
export function exclude(condition: FilterExpression): Wrapper<"exclude">;
export function id(pattern: Pattern, options?: PathOptions): PathTest<"id">;
export function importerId(
  pattern: Pattern,
  options?: PathOptions,
): PathTest<"importerId">;
export function code(pattern: Pattern): Code;
export function moduleType(type: string): ModuleType;
export function query(key: string, pattern: Pattern | boolean): Query;
export function queries(fields: QueryFilterObject): Group<"and">;
type Inputs = [
  code?: string,
  id?: string,
  moduleType?: string,
  importerId?: string,
];
export function exprInterpreter(
  test: FilterExpression,
  ...context: [...Inputs, options?: object]
): boolean;
export function interpreterImpl(
  rules: readonly TopLevelFilterExpression[],
  ...context: [...Inputs, options?: object]
): boolean;
export function interpreter(
  rules: TopLevelFilterExpression | readonly TopLevelFilterExpression[],
  ...context: Inputs
): boolean;
export function exactRegex(input: string, flags?: string): RegExp;
export function prefixRegex(input: string, flags?: string): RegExp;
export function wordRegex(input: string, flags?: string): RegExp;
type Widen<T> = T extends string ? string : RegExp;
export function makeIdFiltersToMatchWithQuery<T extends Pattern>(
  input: T,
): Widen<T>;
export function makeIdFiltersToMatchWithQuery<T extends Pattern>(
  input: readonly T[],
): Widen<T>[];
export function makeIdFiltersToMatchWithQuery(
  input: Pattern | readonly Pattern[],
): Pattern | Pattern[];
type Plugins<T> = T | false | undefined | null | readonly Plugins<T>[];
export function filterVitePlugins<T>(plugins: Plugins<T>): T[];
