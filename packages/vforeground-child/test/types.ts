import {foregroundChild, normalizeFgArgs, type Cleanup} from '../index.cjs';
import type {SpawnOptions} from 'node:child_process';
declare const opts: SpawnOptions;
const cleanup:Cleanup=async (code, signal, info) => { const s: NodeJS.Signals | null=signal;void [code,s,info.watchdogPid];return false as const; };
const child=foregroundChild('node',['--version'],opts,cleanup);
const nullStdin:null=child.stdin;
foregroundChild(['node','--version'],opts,cleanup);
normalizeFgArgs(['node',opts,cleanup]);
// @ts-expect-error program is required
foregroundChild();
// @ts-expect-error arguments must be strings
foregroundChild('node',[4]);
void nullStdin;
