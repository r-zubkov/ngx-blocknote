import { execFileSync } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const pnpmCli = process.env["npm_execpath"];
if (!pnpmCli) {
  throw new Error("Run this fixture through pnpm test:consumer.");
}

const [boundary, ...extraArgs] = process.argv.slice(2);
if (
  extraArgs.length ||
  (boundary !== undefined &&
    boundary !== "--latest" &&
    boundary !== "--min-rxjs")
) {
  throw new Error("Usage: pnpm test:consumer [--latest | --min-rxjs]");
}

const fixture = mkdtempSync(join(resolve("dist"), "clean-consumer-"));

function runNode(args: string[]): void {
  execFileSync(process.execPath, args, { cwd: fixture, stdio: "inherit" });
}

try {
  cpSync("tests/clean-consumer", fixture, { recursive: true });
  const manifestPath = join(fixture, "package.json");
  const require = createRequire(manifestPath);

  if (boundary) {
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    if (boundary === "--latest") {
      for (const name of Object.keys(manifest.dependencies)) {
        if (name.startsWith("@angular/")) {
          manifest.dependencies[name] = ">=22.3.0 <23.0.0";
        }
      }
      manifest.dependencies["@blocknote/core"] = "0.57.x";
      manifest.dependencies["rxjs"] = "7.x";
      manifest.devDependencies["typescript"] = "6.0.x";
    } else {
      manifest.dependencies["rxjs"] = "7.4.0";
    }
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  }

  runNode([pnpmCli, "install", "--no-frozen-lockfile", "--ignore-scripts"]);
  runNode([require.resolve("typescript/bin/tsc"), "-p", "tsconfig.json"]);
  runNode(["--test", "smoke.test.ts"]);
} finally {
  rmSync(fixture, { recursive: true, force: true });
}
