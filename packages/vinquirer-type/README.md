# vinquirer-type

TypeScript contracts for Inquirer core 10.3.2 and confirm 5.1.21 on the
MSW 2.7.5 setup path. The reference is `@inquirer/type` 3.0.10. This
declaration-only package has no JavaScript entry point or runtime dependencies.

```ts
import type { Context, Prompt } from "vinquirer-type";

declare const ask: Prompt<boolean, { message: string }>;
const controller = new AbortController();
const io: Context = { signal: controller.signal, clearPromptOnDone: true };
const answer: Promise<boolean> = ask({ message: "Save the worker directory?" }, io);
```

The `vinquirer-type/portable` entry shares these contracts with the core and
confirm packages using only the stream and abort methods they need. Consumers
of that entry can compile without installing global Node or DOM types.

The supported exports are `Prompt`, `Context`, `InquirerReadline`, `Prettify`
and `PartialDeep`. The prompt result retains the legacy `cancel()` method.
Use the context signal for new cancellation logic. Your type environment
must provide Node stream declarations. VPM tests use `vnode-types` and
TypeScript 7. Other general-purpose upstream utility types are outside scope.

A partial theme may omit a formatter. When supplied, it must have the
expected parameters and result. The reference accepts a string for
`theme.style.answer`, which fails when the prompt calls it. This package
rejects that assignment and incompatible callback signatures during
type checking.

[Caller and install checks](../../scripts/terminal-layout-conformance#prompt-types) ·
[Compiler measurements](bench/results)
