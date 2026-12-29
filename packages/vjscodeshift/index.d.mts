import query from "./index.cjs";
export default query;
export const withParser: typeof query.withParser;
export const types: typeof query.types;
export const match: typeof query.match;
export type Collection = query.Collection;
export type Grammar = query.Grammar;
export type Query = query.Query;
