import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const pnpmCli = process.env["npm_execpath"] ?? "";
if (!pnpmCli) {
  throw new Error(
    "Run this fixture through pnpm test:consumer or pnpm pack:check.",
  );
}

const [boundary, ...extraAngularVersions] = process.argv.slice(2);
if (
  (extraAngularVersions.length > 0 && boundary !== "--packed") ||
  extraAngularVersions.some((version) => !/^\d+\.\d+\.\d+$/.test(version)) ||
  (boundary !== undefined &&
    boundary !== "--latest" &&
    boundary !== "--min-rxjs" &&
    boundary !== "--packed" &&
    boundary !== "--registry")
) {
  throw new Error(
    "Usage: pnpm test:consumer [--latest | --min-rxjs | --packed [angular-version ...] | --registry]",
  );
}

const dist = resolve("dist");
const releaseConsumer = boundary === "--packed" || boundary === "--registry";
const packageName = "@r-zubkov/ngx-blocknote";
const { version: releaseVersion, peerDependencies } = JSON.parse(
  readFileSync("package.json", "utf8"),
) as { version: string; peerDependencies: Record<string, string> };
const supportedAngularRange = peerDependencies["@angular/core"] ?? "";
assert.ok(supportedAngularRange);
const minimumAngularVersion = supportedAngularRange.match(
  /^\^(\d+\.\d+\.\d+)(?:\s|$)/,
)?.[1];
assert.ok(
  minimumAngularVersion,
  "Expected the minimum Angular caret range first",
);

function runNode(fixture: string, args: string[]): void {
  execFileSync(process.execPath, args, { cwd: fixture, stdio: "inherit" });
}

function installedVersion(name: string, from: string): string {
  const manifestPath = join(from, "node_modules", name, "package.json");
  const { version } = JSON.parse(readFileSync(manifestPath, "utf8")) as {
    version?: string;
  };
  assert.ok(version, `Could not read the installed version of ${name}`);
  return version;
}

function packLibrary(pnpmCli: string, tarball: string): void {
  const { files } = JSON.parse(
    execFileSync(
      process.execPath,
      [pnpmCli, "pack", "--json", "--out", tarball],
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
    "docs/ui-implementation.md",
    "docs/usage.md",
    "fesm2022/r-zubkov-ngx-blocknote.mjs",
    "fesm2022/r-zubkov-ngx-blocknote.mjs.map",
    "package.json",
    "types/r-zubkov-ngx-blocknote.d.ts",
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

function checkPackedBrowser(
  fixture: string,
  installManifest: string,
  angularCli: string,
  chromiumOnly: boolean,
): void {
  const packageDir = dirname(installManifest);
  const readme = readFileSync(join(packageDir, "README.md"), "utf8");
  const usage = readFileSync(join(packageDir, "docs", "usage.md"), "utf8");
  const quickStart = readme.match(
    /### Mount the editor\r?\n[\s\S]*?\n```ts\r?\n([\s\S]+?)\r?\n```/,
  )?.[1];
  const editorExample = usage.match(
    /### Example with events and a store signal\r?\n[\s\S]*?\n```ts\r?\n([\s\S]+?)\r?\n```/,
  )?.[1];
  const styles = readme.match(
    /### Add the editor styles\r?\n[\s\S]*?\n```css\r?\n([\s\S]+?)\r?\n```/,
  )?.[1];
  const styleTypes = readme.match(
    /### Add the editor styles\r?\n[\s\S]*?\n```ts\r?\n([\s\S]+?)\r?\n```/,
  )?.[1];
  const appConfig = usage.match(
    /## Server rendering and hydration\r?\n[\s\S]*?\n```ts\r?\n([\s\S]+?)\r?\n```/,
  )?.[1];
  const customSchema = usage.match(
    /### Example with a custom schema\r?\n[\s\S]*?\n```ts\r?\n([\s\S]+?)\r?\n```/,
  )?.[1];
  assert.ok(
    quickStart &&
      editorExample &&
      styles &&
      styleTypes &&
      appConfig &&
      customSchema,
    "Expected the TypeScript and CSS examples in the packaged documentation",
  );

  cpSync(
    join(fixture, "packed-app", "angular.json"),
    join(fixture, "angular.json"),
  );
  writeFileSync(join(fixture, "packed-app", "quick-start.ts"), quickStart);
  writeFileSync(join(fixture, "packed-app", "main.ts"), editorExample);
  writeFileSync(join(fixture, "packed-app", "styles.css"), styles);
  writeFileSync(join(fixture, "styles.d.ts"), styleTypes);
  writeFileSync(join(fixture, "packed-app", "app.config.ts"), appConfig);
  writeFileSync(join(fixture, "packed-app", "custom-schema.ts"), customSchema);
  runNode(fixture, [angularCli, "build", "packed-app"]);
  runNode(fixture, [
    angularCli,
    "build",
    "packed-app",
    "--configuration",
    "quick-start",
  ]);
  runNode(fixture, [
    angularCli,
    "build",
    "packed-app",
    "--configuration",
    "custom-schema",
  ]);

  const customBrowserDir = join(fixture, "build-custom", "browser");
  const customHtml = readFileSync(join(customBrowserDir, "index.html"), "utf8");
  assert.match(customHtml, /<custom-schema-editor\b[^>]*>/);
  assert.match(customHtml, /<div class="ngx-blocknote-mount"><\/div>/);
  assert.doesNotMatch(customHtml, /contenteditable|data-alert=/);

  execFileSync(
    process.execPath,
    [
      fileURLToPath(import.meta.resolve("@playwright/test/cli")),
      "test",
      "--config",
      "tests/packed-consumer.playwright.config.ts",
      ...(chromiumOnly ? ["--project=chromium"] : []),
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        PACKED_CONSUMER_BROWSER_DIR: join(fixture, "build", "browser"),
        PACKED_QUICK_START_BROWSER_DIR: join(
          fixture,
          "build-quick-start",
          "browser",
        ),
        PACKED_CUSTOM_SCHEMA_BROWSER_DIR: customBrowserDir,
      },
    },
  );
}

function checkConsumer(angularVersion?: string, tarball?: string): void {
  const fixture = mkdtempSync(join(dist, "clean-consumer-"));
  try {
    cpSync("tests/clean-consumer", fixture, { recursive: true });
    const manifestPath = join(fixture, "package.json");
    const require = createRequire(manifestPath);
    const packedVersions = new Map<string, string>();

    if (boundary) {
      const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
        dependencies: Record<string, string>;
        devDependencies: Record<string, string>;
      };
      if (boundary === "--latest") {
        for (const name of Object.keys(manifest.dependencies)) {
          if (name.startsWith("@angular/")) {
            manifest.dependencies[name] = supportedAngularRange;
          }
        }
        const blockNoteRange = peerDependencies["@blocknote/core"];
        assert.ok(blockNoteRange);
        manifest.dependencies["@blocknote/core"] = blockNoteRange;
        manifest.dependencies["rxjs"] = "7.x";
        manifest.devDependencies["typescript"] = "6.0.x";
      } else if (boundary === "--min-rxjs") {
        manifest.dependencies["rxjs"] = "7.4.0";
      } else {
        if (tarball) {
          copyFileSync(tarball, join(fixture, "ngx-blocknote.tgz"));
        }
        const cliPackages = new Set([
          "@angular/build",
          "@angular/cli",
          "@angular/ssr",
        ]);
        for (const [dependencies, names] of [
          [manifest.dependencies, ["@angular/router", "@angular/ssr"]],
          [
            manifest.devDependencies,
            ["@angular/build", "@angular/cli", "@angular/compiler-cli"],
          ],
        ] as const) {
          for (const name of new Set([
            ...Object.keys(dependencies),
            ...names,
          ])) {
            if (name === packageName) continue;
            const useConsumerVersion =
              name.startsWith("@angular/") &&
              (angularVersion === supportedAngularRange ||
                !cliPackages.has(name));
            const version =
              useConsumerVersion && angularVersion
                ? angularVersion
                : installedVersion(name, process.cwd());
            dependencies[name] = version;
            if (version !== supportedAngularRange)
              packedVersions.set(name, version);
          }
        }
        manifest.dependencies[packageName] = tarball
          ? "file:./ngx-blocknote.tgz"
          : releaseVersion;
      }
      writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    }

    runNode(fixture, [
      pnpmCli,
      "install",
      "--no-frozen-lockfile",
      "--ignore-scripts",
    ]);
    if (releaseConsumer) {
      for (const [name, version] of packedVersions) {
        assert.equal(
          installedVersion(name, fixture),
          version,
          `Expected ${name} at ${version} in the consumer`,
        );
      }
      const installedManifest = require.resolve(`${packageName}/package.json`);
      const manifestText = readFileSync(installedManifest, "utf8");
      const manifest = JSON.parse(manifestText) as {
        name: string;
        version: string;
        type: string;
        license: string;
        exports: unknown;
        peerDependencies: Record<string, string>;
        sideEffects: unknown;
      };
      assert.equal(manifest.name, packageName);
      assert.equal(manifest.version, releaseVersion);
      assert.equal(manifest.type, "module");
      assert.equal(manifest.license, "MPL-2.0");
      assert.deepEqual(manifest.exports, {
        ".": {
          types: "./types/r-zubkov-ngx-blocknote.d.ts",
          default: "./fesm2022/r-zubkov-ngx-blocknote.mjs",
        },
        "./package.json": { default: "./package.json" },
      });
      assert.deepEqual(manifest.peerDependencies, peerDependencies);
      const requireFromAdapter = createRequire(installedManifest);
      for (const name of ["@angular/common", "@angular/core"]) {
        assert.equal(
          requireFromAdapter.resolve(`${name}/package.json`),
          require.resolve(`${name}/package.json`),
          `The adapter must use the consumer's ${name}`,
        );
      }
      console.log(
        "Consumer Angular:",
        installedVersion("@angular/core", fixture),
      );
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
        consumer.dependencies?.[packageName],
        "Packed library missing from the dependency tree",
      );
      checkDependencies(consumer);
    }
    runNode(fixture, [
      require.resolve("typescript/bin/tsc"),
      "-p",
      "tsconfig.json",
    ]);
    runNode(fixture, ["--test", "smoke.test.ts"]);
    if (releaseConsumer) {
      checkPackedBrowser(
        fixture,
        require.resolve(`${packageName}/package.json`),
        require.resolve("@angular/cli/bin/ng.js"),
        angularVersion !== undefined &&
          angularVersion !== minimumAngularVersion,
      );
    }
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
}

mkdirSync(dist, { recursive: true });
if (boundary === "--packed") {
  assert.equal(
    installedVersion("@angular/compiler-cli", process.cwd()),
    minimumAngularVersion,
    "Build the package with the minimum supported Angular compiler",
  );
  const archive = mkdtempSync(join(dist, "packed-library-"));
  const tarball = join(archive, "ngx-blocknote.tgz");
  try {
    packLibrary(pnpmCli, tarball);
    for (const version of new Set([
      minimumAngularVersion,
      supportedAngularRange,
      ...extraAngularVersions,
    ])) {
      checkConsumer(version, tarball);
    }
    const outputTarball = process.env["PACK_CHECK_TARBALL"];
    if (outputTarball) copyFileSync(tarball, outputTarball);
  } finally {
    rmSync(archive, { recursive: true, force: true });
  }
} else {
  checkConsumer();
}
