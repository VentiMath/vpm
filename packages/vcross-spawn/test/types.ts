import spawn = require('../index.cjs');
import type {SpawnOptions} from 'node:child_process';
declare const nativeOptions: SpawnOptions;
const child = spawn('node', ['--version'], nativeOptions);
child.stdout?.setEncoding('utf8').on('data', text => String(text));
child.on('error', error => { const message: string = error.message; void message; });
const text: string | null = spawn.sync('node', ['--version'], {encoding:'utf8'}).stdout;
const bytes: Uint8Array | null = spawn.spawnSync('node').stdout;
// @ts-expect-error command must be a string
spawn(3);
// @ts-expect-error argument list elements must be strings
spawn('node', [3]);
void [text, bytes];

declare const dynamic: spawn.SpawnSyncOptions;
const mixed: string | Uint8Array | null = spawn.sync('node', [], dynamic).stdout;
void mixed;
