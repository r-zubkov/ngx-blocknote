# Codex entrypoint

Current repository scope: build only the Angular adapter `ngx-blocknote` on top
of `@blocknote/core`.

Target Angular 22 in zoneless mode. Do not add Zone.js, NgZone wrappers,
zone-based support, or compatibility paths for Angular versions below 22.

Before making changes, read:

1. `.codex-context/RULES.md`
2. `.codex-context/DEVELOPMENT_PLAN.md`

Work on one unblocked checklist item at a time. Mark it complete only after its
acceptance criteria pass and completion evidence is recorded.

`.codex-context/FUTURE_PACKAGES.md` is non-binding background only. Do not
scaffold or implement Taiga UI, Angular Material, or another UI package unless
the user explicitly starts that separate project.

Keep `AGENTS.md` and every Markdown file under `.codex-context/` in English,
including task descriptions, status updates, and completion evidence.
