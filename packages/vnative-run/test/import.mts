import { run, type Host } from "vnative-run";
declare const host: Host;
const args = ["ios", "--list", "--json"] as const;
const text: Promise<string> = run(args, host);
