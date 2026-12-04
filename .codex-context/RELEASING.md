# Package versioning and prereleases

Set the version in the root `package.json` and record changes under the matching
heading in `CHANGELOG.md`. The Angular production build copies the version and
changelog into the package.

Use SemVer prerelease versions such as `0.1.0-next.0` and increment the numeric
suffix for each candidate on that release line. The npm dist-tag for prereleases
is `next`. Consumers opt in with `pnpm add @r-zubkov/ngx-blocknote@next`. The
stable release uses the `latest` dist-tag.

Install the Playwright browsers with
`pnpm exec playwright install chromium firefox webkit`. On Linux CI, add
`--with-deps` to install the system dependencies as well.
Run `pnpm pack:check` to produce and inspect a temporary tarball from
`dist/ngx-blocknote`, install it in the clean Angular fixture, and verify
basic editing in all three browsers and hydration in Chromium.

Publishing belongs to `REL-001`. Before dispatching the release, replace
`(unreleased)` in the changelog heading with the planned publication date.
Run the **Publish prerelease** workflow from `main`. It builds and checks the
tarball, publishes it publicly with provenance and the `next` dist-tag, and
waits for that version to appear in the registry before running
`pnpm test:consumer --registry`.

For the first publish, set the repository's `NPM_TOKEN` Actions secret with a
granular token from an npm account authorized to publish in the `@r-zubkov`
scope.
The token needs package write access and **Bypass 2FA** for CI. After the package
exists, npm trusted publishing can authorize `prerelease.yml` directly, at
which point the token can be removed. If publication succeeds and the registry
check fails, retry the registry check separately to avoid republishing the
same version.
