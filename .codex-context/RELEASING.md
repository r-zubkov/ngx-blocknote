# Package versioning and prereleases

Set the version in the root `package.json` and record changes under the matching
heading in `CHANGELOG.md`. The Angular production build copies the version and
changelog into the package.

Use SemVer prerelease versions such as `0.1.0-next.0` and increment the numeric
suffix for each candidate on that release line. The npm dist-tag for prereleases
is `next`. Consumers opt in with `pnpm add ngx-blocknote@next`. The stable
release uses the `latest` dist-tag.

Install the Playwright browsers with
`pnpm exec playwright install chromium firefox webkit`. On Linux CI, add
`--with-deps` to install the system dependencies as well.
Run `pnpm pack:check` to produce and inspect a temporary tarball from
`dist/ngx-blocknote`, install it in the clean Angular fixture, and verify
basic editing in all three browsers and hydration in Chromium.

Publishing belongs to `REL-001`. At that point, remove the development
`private` flag, rerun the release checks, and publish the validated Angular
artifact with the explicit `next` dist-tag. Record the release date in the
changelog and verify the registry tag and installation.
