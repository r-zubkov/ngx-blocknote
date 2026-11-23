# Future package ideas — not active

The following names are possibilities only:

- `@username/ngx-blocknote-taiga`
- `@username/ngx-blocknote-material`

They are not part of the current repository scope, workspace, CI, Definition of
Done, or release plan. It is not yet decided whether either package is needed or
whether it would live here or in a separate repository.

Do not create source directories, manifests, dependencies, tests, or release
automation for them until the user explicitly starts that project.

If a future UI package is activated, first decide:

1. Its repository and ownership.
2. Its npm scope/name and Angular/UI-library support matrix.
3. Which public `ngx-blocknote` primitives it actually needs.
4. Whether missing reusable behavior belongs in the adapter or locally in the
   UI package.
5. Its own tasks, CI, accessibility requirements, versioning, and release gates.

The only architectural expectation is that a future UI package consumes the
published `ngx-blocknote` public API and never introduces its UI-library
dependencies into the base adapter.
