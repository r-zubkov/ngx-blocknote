# Publishing to npm

Set the version in the root `package.json` and record changes under the matching
heading in `CHANGELOG.md`. The Angular production build copies the version and
changelog into the package.

The **Publish to npm** workflow selects the dist-tag from the version.
A stable version such as `0.1.0` uses `latest`. A prerelease such as
`0.1.0-next.1` uses `next`. Increment the numeric suffix for each candidate on
the same release line. Consumers opt in with
`pnpm add @r-zubkov/ngx-blocknote@next`.

Install the Playwright browsers with
`pnpm exec playwright install chromium firefox webkit`. On Linux CI, add
`--with-deps` to install the system dependencies as well.
Run `pnpm pack:check` to produce and inspect a temporary tarball from
`dist/ngx-blocknote`, install it in the clean Angular fixture, and verify
basic editing in all three browsers and hydration in Chromium.

Set up [Trusted Publishing](https://docs.npmjs.com/trusted-publishers/#for-github-actions)
in the npm settings for `@r-zubkov/ngx-blocknote`. Select GitHub Actions and set
the user to `r-zubkov`, the repository to `ngx-blocknote`, and the workflow
filename to `release.yml`. Leave the environment field empty and enable
**Allow npm publish**. The workflow authenticates with OIDC, and npm generates
provenance for this public package and repository.

Before dispatching a release, replace `(unreleased)` in the changelog heading
with the publication date and push the version commit to `main`. Run
**Publish to npm** from `main`. It publishes the tested tarball, waits until
the selected dist-tag resolves to that exact version, and runs
`pnpm test:consumer --registry` against the published version. If publication
succeeds and verification fails, retry that command from the release commit.
