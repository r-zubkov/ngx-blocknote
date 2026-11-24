import assert from "node:assert/strict";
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
  throw new Error(
    "Run this fixture through pnpm test:consumer or pnpm pack:check.",
  );
}

const [boundary, ...extraArgs] = process.argv.slice(2);
if (
  extraArgs.length ||
  (boundary !== undefined &&
    boundary !== "--latest" &&
    boundary !== "--min-rxjs" &&
    boundary !== "--packed")
) {
  throw new Error(
    "Usage: pnpm test:consumer [--latest | --min-rxjs | --packed]",
  );
}

const fixture = mkdtempSync(join(resolve("dist"), "clean-consumer-"));

function runNode(args: string[]): void {
  execFileSync(process.execPath, args, { cwd: fixture, stdio: "inherit" });
}

function packLibrary(pnpmCli: string): void {
  const { files } = JSON.parse(
    execFileSync(
      process.execPath,
      [pnpmCli, "pack", "--json", "--out", join(fixture, "ngx-blocknote.tgz")],
      {
        cwd: resolve("dist/ngx-blocknote"),
        encoding: "utf8",
      },
    ),
  ) as { files: { path: string }[] };
  const paths = files.map(({ path }) => path).sort();
  assert.deepEqual(paths, [
    "CHANGELOG.md",
    "LICENSE",
    "NOTICE",
    "README.md",
    "fesm2022/ngx-blocknote.mjs",
    "fesm2022/ngx-blocknote.mjs.map",
    "package.json",
    "types/ngx-blocknote.d.ts",
  ]);
  console.log("Packed files:", paths.join(", "));
}

const forbiddenPackage =
  /^(?:zone\.js|react(?:-dom|-is|-reconciler|-test-renderer)?|@blocknote\/react|@tiptap\/react|@taiga-ui\/.+|@angular\/(?:material|cdk)(?:-.*)?)$/;

interface InstalledPackage {
  name?: string;
  from?: string;
  dependencies?: Record<string, InstalledPackage>;
  optionalDependencies?: Record<string, InstalledPackage>;
}

function checkDependencies(pkg: InstalledPackage): void {
  for (const [name, dependency] of Object.entries({
    ...pkg.dependencies,
    ...pkg.optionalDependencies,
  })) {
    assert.ok(
      ![name, dependency.name, dependency.from].some(
        (id) => id && forbiddenPackage.test(id),
      ),
      `Unexpected dependency in the packed consumer: ${name}`,
    );
    checkDependencies(dependency);
  }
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
    } else if (boundary === "--min-rxjs") {
      manifest.dependencies["rxjs"] = "7.4.0";
    } else {
      packLibrary(pnpmCli);
      manifest.dependencies["ngx-blocknote"] = "file:./ngx-blocknote.tgz";
    }
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  }

  runNode([pnpmCli, "install", "--no-frozen-lockfile", "--ignore-scripts"]);
  if (boundary === "--packed") {
    const manifestText = readFileSync(
      require.resolve("ngx-blocknote/package.json"),
      "utf8",
    );
    const manifest = JSON.parse(manifestText) as {
      name: string;
      type: string;
      license: string;
      exports: unknown;
      peerDependencies: Record<string, string>;
      sideEffects: unknown;
    };
    assert.equal(manifest.name, "ngx-blocknote");
    assert.equal(manifest.type, "module");
    assert.equal(manifest.license, "MPL-2.0");
    assert.deepEqual(manifest.exports, {
      ".": {
        types: "./types/ngx-blocknote.d.ts",
        default: "./fesm2022/ngx-blocknote.mjs",
      },
      "./package.json": { default: "./package.json" },
    });
    assert.deepEqual(Object.keys(manifest.peerDependencies).sort(), [
      "@angular/common",
      "@angular/core",
      "@blocknote/core",
      "rxjs",
    ]);
    assert.equal(manifest.sideEffects, false);
    assert.ok(
      !manifestText.includes("workspace:"),
      "Unexpected workspace: reference",
    );

    const [consumer] = JSON.parse(
      execFileSync(
        process.execPath,
        [pnpmCli, "list", "--prod", "--depth", "Infinity", "--json"],
        {
          cwd: fixture,
          encoding: "utf8",
        },
      ),
    ) as [InstalledPackage];
    assert.ok(
      consumer.dependencies?.["ngx-blocknote"],
      "Packed library missing from the dependency tree",
    );
    checkDependencies(consumer);
  }
  runNode([require.resolve("typescript/bin/tsc"), "-p", "tsconfig.json"]);
  runNode(["--test", "smoke.test.ts"]);
} finally {
  rmSync(fixture, { recursive: true, force: true });
}
