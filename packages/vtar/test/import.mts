import { extract, x, type ExtractOptions } from "vtar";
const opts: ExtractOptions = { file: "project.tar.gz", cwd: "./app" };
const tasks: Promise<void>[] = [extract(opts), x(opts)];
