import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const pnpmCli = process.env["npm_execpath"];
if (!pnpmCli) {
  throw new Error("Run this fixture through pnpm test.");
}

const require = createRequire(import.meta.url);
const fixture = mkdtempSync(join(resolve("dist"), "clean-consumer-"));

function runNode(args: string[]): void {
  execFileSync(process.execPath, args, { cwd: fixture, stdio: "inherit" });
}

try {
  cpSync("tests/clean-consumer", fixture, { recursive: true });
  runNode([
    pnpmCli,
    "install",
    "--no-frozen-lockfile",
    "--prefer-offline",
    "--ignore-scripts",
  ]);
  runNode([require.resolve("typescript/bin/tsc"), "-p", "tsconfig.json"]);
  runNode(["--test", "smoke.test.ts"]);
} finally {
  rmSync(fixture, { recursive: true, force: true });
}
