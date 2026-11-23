# ADR-001: Initial support matrix

Status: accepted; revised on 2026-11-23 to use the latest stable Angular line

Date: 2026-11-23

## Context

The adapter is a new package and does not need to preserve compatibility with
an older Angular release. The repository therefore develops, builds, and tests
against the latest stable Angular line. Angular's official compatibility table
is the source of truth for compatible Node.js, TypeScript, and RxJS versions:
<https://angular.dev/reference/versions>.

## Decision

The first release targets Angular 22 with its default zoneless change
detection. Zone-based Angular and Angular versions below 22 are outside the
support matrix. Do not add Zone.js or Angular compatibility paths for them.

The first release supports the following matrix:

| Dependency | Supported range | Development baseline | Boundary verification |
| --- | --- | --- | --- |
| Angular | `>=22.3.0 <23.0.0` | exact `22.3.0` | `22.3.0` and the latest published `22.x` |
| Node.js | `^22.22.3 || ^24.15.0 || >=26.0.0` | `24.20.0` | `22.22.3` and the development Node version |
| TypeScript | Angular-controlled | exact `6.0.3` | latest Angular-compatible `6.0.x` |
| RxJS | `^7.4.0` | exact `7.8.2` | `7.4.x` and latest `7.x` |
| `@blocknote/core` | `>=0.57.0 <0.58.0` | exact `0.57.0` | `0.57.0` and latest published `0.57.x` |

TypeScript is not a runtime peer dependency of `ngx-blocknote`; its version is
controlled by Angular's compiler compatibility. RxJS 6 is excluded even though
Angular accepts it because the adapter develops and tests only against RxJS 7.

The root package manifest created by `WS-001` uses these runtime peers and
engines:

```json
{
  "peerDependencies": {
    "@angular/common": ">=22.3.0 <23.0.0",
    "@angular/core": ">=22.3.0 <23.0.0",
    "@blocknote/core": ">=0.57.0 <0.58.0",
    "rxjs": "^7.4.0"
  },
  "engines": {
    "node": "^22.22.3 || ^24.15.0 || >=26.0.0"
  }
}
```

Only Angular packages imported by the adapter belong in peer dependencies.
Consumer-fixture-only Angular packages remain development dependencies. Yjs
packages are not adapter peers until the adapter exposes Yjs-specific behavior.

## CI jobs

`WS-004` will implement these jobs after test fixtures exist:

1. Build and test the library with exact Angular `22.3.0`, TypeScript `6.0.3`,
   RxJS `7.8.2`, Node.js 24, and exact `@blocknote/core@0.57.0`.
2. Compile and run the clean consumer with the latest published Angular `22.x`,
   compatible TypeScript `6.0.x`, latest RxJS 7, an officially supported Node
   version, and latest published `@blocknote/core@0.57.x`.

If Angular publishes a new major, it requires the Angular-major compatibility
workflow before the peer range changes. Patch updates stay within this matrix
only while the official compatibility table and the existing gates pass.

## Verification performed

- Reviewed Angular's official version compatibility table on 2026-11-23.
- Queried npm metadata on 2026-11-23: Angular framework, CLI, build tooling,
  compiler CLI, and ng-packagr all reported `22.3.0` as latest stable.
- Confirmed Angular compiler CLI `22.3.0` requires TypeScript `>=6.0 <6.1` and
  selected the latest matching patch, `6.0.3`.
- Confirmed `@blocknote/core@0.57.0` was the latest published `0.57.x`.
- Confirmed the development host runs Node.js `24.20.0`.

## Consequences

Supporting a new Angular major or BlockNote minor requires the compatibility
workflow in `DEVELOPMENT_PLAN.md`; dependency automation must not widen these
ranges. The package intentionally targets the current Angular major rather than
carrying unverified compatibility with older majors.
