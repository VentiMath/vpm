import write from "./index.cjs";
export default write;
export const sync: typeof write.sync;
export type Options = write.Options;
export type Data = write.Data;
