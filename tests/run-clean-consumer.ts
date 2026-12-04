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
    boundary !== "--packed" &&
    boundary !== "--registry")
) {
  throw new Error(
    "Usage: pnpm test:consumer [--latest | --min-rxjs | --packed | --registry]",
  );
}

mkdirSync("dist", { recursive: true });
const fixture = mkdtempSync(join(resolve("dist"), "clean-consumer-"));
const releaseConsumer = boundary === "--packed" || boundary === "--registry";
const tarball = join(fixture, "ngx-blocknote.tgz");
const packageName = "@r-zubkov/ngx-blocknote";

function runNode(args: string[]): void {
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

function packLibrary(pnpmCli: string): void {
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

function checkPackedBrowser(installManifest: string, angularCli: string): void {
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
  runNode([angularCli, "build", "packed-app"]);
  runNode([
    angularCli,
    "build",
    "packed-app",
    "--configuration",
    "quick-start",
  ]);
  runNode([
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

try {
  cpSync("tests/clean-consumer", fixture, { recursive: true });
  const manifestPath = join(fixture, "package.json");
  const require = createRequire(manifestPath);
  const packedVersions = new Map<string, string>();
  const { version: releaseVersion } = JSON.parse(
    readFileSync("package.json", "utf8"),
  ) as { version: string };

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
      if (boundary === "--packed") {
        packLibrary(pnpmCli);
      }
      for (const name of [
        ...Object.keys(manifest.dependencies).filter(
          (name) => name !== packageName,
        ),
        "@angular/router",
        "@angular/ssr",
      ]) {
        // Router is only installed in the consumer, and shares Angular core's version.
        const workspaceName =
          name === "@angular/router" ? "@angular/core" : name;
        const version = installedVersion(workspaceName, process.cwd());
        manifest.dependencies[name] = version;
        packedVersions.set(name, version);
      }
      for (const name of [
        ...Object.keys(manifest.devDependencies),
        "@angular/build",
        "@angular/cli",
        "@angular/compiler-cli",
      ]) {
        const version = installedVersion(name, process.cwd());
        manifest.devDependencies[name] = version;
        packedVersions.set(name, version);
      }
      manifest.dependencies[packageName] =
        boundary === "--packed" ? "file:./ngx-blocknote.tgz" : releaseVersion;
    }
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  }

  runNode([pnpmCli, "install", "--no-frozen-lockfile", "--ignore-scripts"]);
  if (releaseConsumer) {
    for (const [name, version] of packedVersions) {
      assert.equal(
        installedVersion(name, fixture),
        version,
        `Packed consumer must use the workspace version of ${name}`,
      );
    }
    const manifestText = readFileSync(
      require.resolve(`${packageName}/package.json`),
      "utf8",
    );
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
      consumer.dependencies?.[packageName],
      "Packed library missing from the dependency tree",
    );
    checkDependencies(consumer);
  }
  runNode([require.resolve("typescript/bin/tsc"), "-p", "tsconfig.json"]);
  runNode(["--test", "smoke.test.ts"]);
  if (releaseConsumer) {
    checkPackedBrowser(
      require.resolve(`${packageName}/package.json`),
      require.resolve("@angular/cli/bin/ng.js"),
    );
  }
  const outputTarball = process.env["PACK_CHECK_TARBALL"];
  if (boundary === "--packed" && outputTarball) {
    copyFileSync(tarball, outputTarball);
  }
} finally {
  rmSync(fixture, { recursive: true, force: true });
}
