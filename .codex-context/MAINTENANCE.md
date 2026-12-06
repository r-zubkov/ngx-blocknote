# Maintenance

## Update Angular or BlockNote

Use `Update Angular [version]` or `Update BlockNote [version]` in Codex. Start
with one dependency family so its migrations and regressions can be reviewed
together.

1. Read the installed or locked version, declared support range, and npm
   dist-tags and versions. Identify the latest stable version inside the
   support range and any newer stable version outside it. Use the requested
   version when given. Otherwise target the newest stable release inside the
   current range and report any separate compatibility upgrade.
2. Read upstream release notes for the full version interval, including
   breaking changes and available migration guides. Summarize the proposed
   jumps, the changes that affect the adapter or consumers, and the migrations
   and checks for each step before editing dependencies.
3. Apply each step with pnpm, review `package.json` and `pnpm-lock.yaml`, and
   verify the result before continuing. Match the baseline consumer pins to
   the workspace versions. Keep peer ranges unchanged until boundary checks
   justify a support change.
4. Report actual resolved versions, migrations and skipped steps, check results,
   and any remaining blockers. Record significant compatibility work in the
   [development log](DEVELOPMENT_LOG.md) and consumer-facing changes in
   [CHANGELOG.md](../CHANGELOG.md). Dependency changes can be reviewed and
   merged independently of publication.

### Angular

Use the [Angular Update Guide](https://angular.dev/update-guide),
[release notes](https://github.com/angular/angular/releases), and the
[compatibility table](https://angular.dev/reference/versions). Keep Angular
framework, CLI, compiler, and build tooling on a compatible line. Check Node.js,
TypeScript, and RxJS before applying CLI migrations.

Move one major at a time for an explicitly requested major upgrade and verify
each step. For each new major, check partial compilation, public schema types,
dynamic rendering, SSR and hydration, and the packed consumer.

### BlockNote

Read [BlockNote releases](https://github.com/TypeCellOS/BlockNote/releases) for
migration notes. Treat a new `0.x` minor as a compatibility upgrade and read
the intervening minors in order. Check declared exports and types, editor
lifecycle, extension stores, custom renderers, HTML serialization, and SSR.
Keep one validated BlockNote minor line by default.

### Verification

- Run `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`,
  `pnpm typecheck`, and `pnpm test`. Run `pnpm e2e --project=chromium` and
  `pnpm pack:check` to cover browser behavior and the packed clean consumer.
- For a BlockNote patch or a changed support range, verify the supported minimum
  and the proposed version. After `pnpm build`, use `pnpm test:consumer` with
  the workspace pins, `pnpm test:consumer --min-rxjs` for the minimum RxJS 7
  version accepted by the workspace Angular version, and
  `pnpm test:consumer --latest` for the latest supported consumer. The packed
  check also uses the workspace versions.
- When changing support ranges, align `package.json`, the
  [README compatibility table](../README.md#compatibility), the clean-consumer
  manifest, the range settings in [the consumer runner](../tests/run-clean-consumer.ts),
  and CI as applicable. Follow the [public documentation rules](../AGENTS.md#public-documentation).
  Keep the existing range if the candidate fails and record the compatibility issue.

## Prepare an npm release

| Codex request                                         | Candidate      | npm tag  |
| ----------------------------------------------------- | -------------- | -------- |
| `Prepare release next`                                | `X.Y.Z-next.N` | `next`   |
| `Prepare stable release` or `Prepare release release` | `X.Y.Z`        | `latest` |

An exact version can be included in the request. If the request lacks both a
version and a channel, ask which channel to prepare. Each publication moves
its selected npm tag. The other tag keeps its previous version.

1. Check npm versions and dist-tags. Review the changes since the relevant
   published version and select or validate an unused candidate version.
2. Set the version in [package.json](../package.json). Update
   [CHANGELOG.md](../CHANGELOG.md) with a matching dated heading and release
   notes. Update the version in the README compatibility table and local
   tarball install example. Keep the npm registry install command versionless.
3. Run the relevant quality checks and `pnpm pack:check`. The latter builds and
   inspects the tarball, compiles the consumer examples, and exercises the
   package in Chromium, Firefox, and WebKit. Install browsers if needed with
   `pnpm exec playwright install chromium firefox webkit`.
4. Hand off the package name, candidate version, tag, release notes, check
   results, and blockers. The maintainer puts the reviewed candidate on
   `main` and runs **Publish to npm** in GitHub Actions.

### First stable release

Review prerelease feedback, resolve release blockers, and review the public API.
Confirm the supported ranges in `package.json` and the covered capabilities in
the public usage guide.
Include migration and support or deprecation notes as applicable. Record the
verified stable release in the development log after publication and the registry
consumer check complete.

### Publication and verification

The [release workflow](../.github/workflows/release.yml) uses npm
[Trusted Publishing](https://docs.npmjs.com/trusted-publishers/#for-github-actions)
for `r-zubkov/ngx-blocknote` and `release.yml`. The registry verification job
waits for the selected tag to resolve to the exact version in the same npm
metadata used by pnpm before testing the registry package. After that check
passes, the workflow publishes the same tarball to GitHub Packages with
the same distribution tag. It then creates the GitHub Release and its
`v<version>` tag on the release commit. Versions on `next` are GitHub
prereleases. The workflow copies the Markdown under the matching
`## X.Y.Z (YYYY-MM-DD)` heading in [CHANGELOG.md](../CHANGELOG.md) into the
release description. The next level-two heading ends the section. A missing
or empty section produces an empty description, which can be edited on GitHub
after publication.

After the first GitHub Packages publication, set the package visibility to
Public in its package settings to show it to repository visitors.

If a job fails after the npm publish job succeeds, use **Re-run failed jobs**
in the original workflow run to resume at registry verification or the failed
GitHub job. To run the registry check locally, use
`pnpm test:consumer --registry` from the release commit.

For older runs that tested the registry in the npm publish job, a failed
consumer check can leave the version already published to npm. After the local
registry check passes, use the original run's release package artifact to
publish to GitHub Packages and create the GitHub Release on that run's commit.
