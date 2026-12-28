# Maintenance

## Changelog and release notes

Apply these rules to every changelog edit, dependency update, release note
and PR description. Omit **Breaking change** by default. Use it only when
a confirmed incompatibility in the adapter's public API, configuration,
data format or documented behavior forces existing users to change their
code, settings or usage.

For version increases in changelogs and release notes, including updates
to `peerDependencies`, use this exact wording.

```markdown
- Bumped the `<package>` version to `<version>`.
```

Example for BlockNote core

- Bumped the `@blocknote/core` version to `0.58.0`.

Use the package name and exact new version without range operators such as
`^` or `~`. For a peer minimum increase, use the new minimum. Do not use
“Requires”, “Raised the minimum supported version” and similar wording.
Omit compatibility commentary and transitive dependency details. Describe
other changes, such as a new upper bound or a removed peer, briefly in the
past tense. Use “Bumped” only for an actual increase.

Never name or imply a last compatible adapter release. Major dependency
upgrades, higher minimums, peer range changes and dropped version support
do not justify the label on their own. Neither do package manager conflicts
with older versions or edits to `package.json` or a lockfile. If existing
code, settings and data still work as documented with the required
dependencies, omit the label.

Internal adaptations, refactoring, private API changes and the adapter's
version number are insufficient grounds. Never infer a break from past
changelog entries, previous releases or another project's wording, including
an upstream **Breaking change** notice.

Before using the label, answer all five questions.

1. Which previously supported public contract changed?
2. Which existing code, configuration or workflow fails?
3. Does it still fail with the required dependencies installed?
4. What confirms the incompatibility? Compare public APIs, types or
   documentation, or provide a reproducible example.
5. What must users change to migrate? Is a replacement available?

If the incompatibility is unconfirmed, omit the label. Never speculate about
impact or migration. For a confirmed break, label a separate bullet describing
the change, its impact and how to migrate. Say explicitly if no replacement
exists. If the release also updates a dependency, give it a separate bullet
without the label.

## Update Angular or BlockNote

Use `Update Angular [version]` or `Update BlockNote [version]` in Codex. Start
with one dependency family so its migrations and regressions can be reviewed
together.

1. Read the installed or locked version, declared support range, and npm
   dist-tags and versions. Use the requested version when given. For an
   unversioned request, use the dependency's target below. Identify any peer
   range change the update requires.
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
   [CHANGELOG.md](../CHANGELOG.md) following the
   [changelog and release notes rules](#changelog-and-release-notes).
   Dependency changes can be reviewed and merged independently of publication.

### Angular

Use the [Angular Update Guide](https://angular.dev/update-guide),
[release notes](https://github.com/angular/angular/releases), and the
[compatibility table](https://angular.dev/reference/versions). Pin workspace
Angular packages, including the framework, compiler, CLI, Build, and SSR, to
one version. For an unversioned update, choose the newest stable version
published for all of them within the supported major. Check Node.js,
TypeScript, and RxJS before applying CLI migrations.

Support one Angular major by default. The `@angular/core` and `@angular/common`
peer ranges record the verified minimum for that major. Angular 22 starts at
`^22.0.0`. If two majors are maintained, list each verified range explicitly,
for example `^22.0.0 || ^23.0.0`.

1. Before updating Angular, read the minimum declared in `peerDependencies`.
2. Update the workspace pins and build the package in partial compilation mode
   with the updated workspace compiler. Run the normal checks on that version.
3. Run `pnpm pack:check --min-angular` against the recorded minimum in one clean
   consumer. Keep the peer range when the consumer passes its AOT build and
   browser checks. The packaging check uses the workspace version by default
   in CI and for releases.
4. If the check fails, distinguish a consumer API or compiler incompatibility
   from a general regression or environment failure. For confirmed version
   incompatibility, use `pnpm pack:check <angular-version>` to find the earliest
   compatible stable release. Raise both peer minima to that version, update
   the README, and rerun `pnpm pack:check --min-angular`. Follow the
   [changelog and release notes rules](#changelog-and-release-notes) for
   both Angular peer version increases.

Angular's upstream guidance requires the consumer to use an Angular version at
least as recent as the library's build version. The minimum-version check
verifies this project's support for earlier versions of the same major.
[Angular library version compatibility](https://angular.dev/tools/libraries/creating-libraries#ensuring-library-version-compatibility)

Move one major at a time for an explicitly requested major upgrade and verify
each step. For each new major, check partial compilation, public schema types,
dynamic rendering, SSR and hydration, and the packed consumer.

### BlockNote

For an unversioned update, target the latest stable BlockNote release. Read
[BlockNote releases](https://github.com/TypeCellOS/BlockNote/releases) for
migration notes. Treat a new `0.x` minor as a compatibility upgrade and read
the intervening minors in order. Check declared exports and types, editor
lifecycle, extension stores, custom renderers, HTML serialization, and SSR.
Verify that documented APIs, examples, and integration guidance match the
target BlockNote version, including extension stores, method signatures,
and return types.
Update versioned BlockNote source links in `docs/` to the target release
and verify that each link and line range points to the intended code.
Keep the peer range within one validated minor line, starting at its lowest
verified patch. Move the range to the new minor after verification.

### Verification

- Run `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`,
  `pnpm typecheck`, `pnpm test`, and `pnpm e2e --project=chromium`. For Angular
  updates and peer minimum changes, run `pnpm pack:check --min-angular`.
  For other packaging changes and releases, run `pnpm pack:check`.
- For a BlockNote patch or a changed BlockNote range, verify the supported
  minimum and the proposed version. After `pnpm build`, use `pnpm test:consumer`
  with the workspace pins, `pnpm test:consumer --min-rxjs` for the minimum RxJS 7
  version accepted by the workspace Angular version, and
  `pnpm test:consumer --latest` for a consumer using the latest supported
  BlockNote, RxJS, and TypeScript versions with the workspace Angular version.
- When changing support ranges, align `package.json`, the
  [README compatibility table](../README.md#compatibility), the clean-consumer
  manifest, the range settings in [the consumer runner](../tests/run-clean-consumer.ts),
  and CI as applicable. Follow the [public documentation rules](../AGENTS.md#public-documentation).
  Record any compatibility issue and resolve it before publishing a new range.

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
3. Recheck every entry for the current release against the
   [changelog and release notes rules](#changelog-and-release-notes), including
   earlier drafts and text copied from templates. Compare the entries with
   the actual changes since the relevant published version. Correct unsupported
   labels and add any missing confirmed breaks before handoff. GitHub uses
   this section as the release description.
4. Run the relevant quality checks and `pnpm pack:check`. The latter builds and
   inspects the tarball, compiles the consumer examples with the workspace
   Angular version, and runs Chromium, Firefox, and WebKit. Install browsers if
   needed with `pnpm exec playwright install chromium firefox webkit`.
5. Hand off the package name, candidate version, tag, release notes, check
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
