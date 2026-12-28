import ask from "./index.cjs";
export const prompt: typeof ask;
export const inject: typeof ask.inject;
export default ask;
export type {
  Question,
  Options,
  Answers,
  Input,
  Output,
  Choice,
} from "./index.cjs";
