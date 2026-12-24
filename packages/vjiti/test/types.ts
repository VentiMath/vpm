import { createJiti, type Jiti } from "vjiti";
const j: Jiti = createJiti("/app/cli.mjs", { moduleCache: false, jsx: true });
const path: string = j.resolve("./theme");
const theme: Promise<{ name: string }> = j.import<{ name: string }>(path, {
  default: true,
});
// @ts-expect-error optional lookups may miss
const name: string = j.resolve("./maybe", { try: true });
