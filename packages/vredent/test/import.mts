import redent, { type Options } from "vredent";
const options: Options = { includeEmptyLines: true };
const message: string = redent("  Team", 2, options);
// @ts-expect-error non-numeric repeat count
redent("x", " ");
