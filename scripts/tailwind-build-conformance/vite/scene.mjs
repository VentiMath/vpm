import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import reference from "@tailwindcss/vite";
import * as vite from "vite";
const here = path.dirname(fileURLToPath(import.meta.url));
const install = process.env.VPM_INSTALL;
const candidate = install
  ? path.join(install, "node_modules/vtailwindcss-vite/index.mjs")
  : path.resolve(here, "../../../packages/vtailwindcss-vite/index.mjs");
export { reference, vite };
export async function adapter() {
  return (await import(pathToFileURL(candidate))).default;
}
export function scene() {
  const root = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "vpm-vite-css-")),
  );
  const write = (name, body) => fs.writeFileSync(path.join(root, name), body);
  fs.symlinkSync(
    install
      ? path.join(install, "node_modules")
      : path.join(here, "node_modules"),
    path.join(root, "node_modules"),
    "dir",
  );
  const file = path.join(root, "sheet.css");
  const input = [
    "@layer theme, utilities;",
    '@import "./brand.css";',
    '@import "tailwindcss/theme.css" layer(theme);',
    '@import "tailwindcss/utilities.css" layer(utilities);',
    '@plugin "./icons.mjs";',
    "@custom-variant dark (&:where(.dark, .dark *));",
  ].join("\n");
  write("brand.css", "@theme inline {--color-campus: var(--ink);}");
  write(
    "icons.mjs",
    'export default function({addUtilities}){addUtilities({".mark":{"height":"13px"}})}',
  );
  write("sheet.css", input);
  write("plain.css", ".plain { display: block; }");
  write(
    "page.html",
    '<div class="mark text-campus p-4 dark:grid sm:flex hover:underline">test</div>',
  );
  write(
    "board.tsx",
    'export const Board = () => <canvas className="w-full aspect-video touch-none" />;',
  );
  function config(plugin, opt) {
    return {
      root,
      plugins: plugin(opt),
      configFile: false,
      logLevel: "silent",
      publicDir: false,
      optimizeDeps: { noDiscovery: true },
      server: { middlewareMode: true, watch: null, hmr: false },
      build: {
        write: false,
        cssTarget: ["edge88", "firefox78", "chrome88", "safari14"],
        rolldownOptions: { input: file },
      },
    };
  }
  return {
    root,
    input,
    file,
    write,
    config,
    close() {
      fs.rmSync(root, { recursive: true, force: true });
    },
  };
}
