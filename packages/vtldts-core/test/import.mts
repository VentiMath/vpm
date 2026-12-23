import {
  getEmptyResult,
  resetResult,
  fastPathLookup,
  setDefaults,
  parseImpl,
  type IResult,
} from "vtldts-core";
const state: IResult = getEmptyResult();
resetResult(state);
const host: string | null = parseImpl(
  "site.example.com",
  5,
  fastPathLookup,
  setDefaults(),
  state,
).hostname;
