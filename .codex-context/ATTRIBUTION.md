# Licensing and attribution rules

## Project license

`ngx-blocknote` is distributed under the Mozilla Public License 2.0. The full
license text is in the repository-root `LICENSE` file. The release tarball must
include both `LICENSE` and `NOTICE`.

## Upstream reference

The adapter depends on public APIs from `@blocknote/core` and uses BlockNote
`0.57.0`, commit `75595c3702959a80e1d8e421411b96132ca29957`, as its initial
behavioral and API reference. BlockNote core is licensed under MPL-2.0. The
root `NOTICE` records this relationship.

The adapter must not copy or port `@blocknote/react`, React DOM integrations,
or other concrete UI packages. Reading those packages to understand upstream
behavior does not make an independently implemented Angular file an adapted
file.

## File-level rules

1. New files written specifically for this repository rely on the root
   `LICENSE`; they do not need repetitive license headers.
2. A file containing copied or substantially adapted upstream source must keep
   every existing copyright and license notice. Add this header near its top,
   using the exact source path and revision:

   ```text
   Portions adapted from <upstream path> at <tag or commit>.
   Copyright the original contributors.
   SPDX-License-Identifier: MPL-2.0
   ```

3. Record every substantially adapted file and its upstream source in the root
   `NOTICE`. Do not describe a file as original when its structure or
   implementation was substantially copied.
4. A compatibility shim based on upstream internals must also follow the
   isolation, version pinning, and regression-test requirements in `RULES.md`.
5. Third-party assets or source under a license other than MPL-2.0 must retain
   their original notices and be listed in `NOTICE` before inclusion. Do not
   copy code whose license is incompatible or unclear.
6. Importing or depending on an npm package without copying its source does not
   require a file-level attribution header. Its license metadata remains part
   of dependency and release review.

## Review checklist

- Confirm that `LICENSE` is the unmodified MPL-2.0 text.
- Review new source for copied or substantially adapted upstream material.
- Check every adapted-file header against its exact upstream path and revision.
- Update `NOTICE` when an adapted file or bundled third-party asset is added.
- Verify `LICENSE` and `NOTICE` in the packed artifact during `WS-005`.
